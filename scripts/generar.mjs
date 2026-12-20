// Genera los archivos de datos de mercado que lee InvAssist desde el navegador.
// Uso: node scripts/generar.mjs <carpeta-anterior> <carpeta-salida>
// La carpeta anterior es la última publicación (rama `datos`): de ahí salen la composición
// y la capitalización buenas si hoy fallan Wikipedia o Yahoo.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { STOCK_INDICES, STOCK_MARKETS, latestSession, moverRow } from '../lib/market-overview.js'
import { INDICES, loadConstituents, marketDue } from './composicion.mjs'

const [prevDir = 'prev', outDir = 'out'] = process.argv.slice(2)
const HOURS = 3600 * 1000
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const log = (...args) => console.log(new Date().toISOString().slice(11, 19), ...args)
const readJson = async (file, fallback) => { try { return JSON.parse(await readFile(file, 'utf8')) } catch { return fallback } }

const GICS_TO_YAHOO = {
  'Information Technology': 'Technology', 'Health Care': 'Healthcare', 'Financials': 'Financial Services',
  'Consumer Discretionary': 'Consumer Cyclical', 'Consumer Staples': 'Consumer Defensive', 'Materials': 'Basic Materials',
  'Communication Services': 'Communication Services', 'Real Estate': 'Real Estate', 'Utilities': 'Utilities',
  'Energy': 'Energy', 'Industrials': 'Industrials',
}

// --- Yahoo -------------------------------------------------------------------------------
const SHORT_UA = 'Mozilla/5.0'
const FULL_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
const stats = { sparkCalls: 0, sparkRetries: 0, sparkFailed: 0, quoteCalls: 0 }

async function sparkChunk(specs, host, agent) {
  stats.sparkCalls++
  const url = `https://${host}.finance.yahoo.com/v7/finance/spark?symbols=${specs.map(spec => encodeURIComponent(spec.symbol)).join(',')}&range=1y&interval=1d`
  const response = await fetch(url, { headers: { 'User-Agent': agent, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`spark HTTP ${response.status}`)
  const payload = await response.json()
  const bySymbol = new Map((payload?.spark?.result || []).map(item => [item?.symbol, item?.response?.[0]]))
  return specs.map(spec => moverRow(spec, bySymbol.get(spec.symbol)))
}

// En serie y con pausa: en ráfaga Yahoo responde 429. Cada bloque tiene dos reintentos.
async function sparkRows(specs) {
  const out = []
  for (let i = 0; i < specs.length; i += 20) {
    const chunk = specs.slice(i, i + 20)
    let rows = null
    for (const [attempt, host, agent] of [[0, 'query2', SHORT_UA], [1, 'query1', SHORT_UA], [2, 'query1', FULL_UA]]) {
      try { if (attempt) { stats.sparkRetries++; await wait(2500 * attempt) } rows = await sparkChunk(chunk, host, agent); break }
      catch (error) { log(`spark bloque ${i / 20 + 1}: ${error.message}`) }
    }
    if (!rows) { stats.sparkFailed++; rows = chunk.map(spec => ({ ...spec, price: null })) }
    out.push(...rows)
    await wait(250)
  }
  return out
}

async function crumbSession(agent) {
  const first = await fetch('https://fc.yahoo.com/', { headers: { 'User-Agent': agent }, redirect: 'manual', signal: AbortSignal.timeout(10000) })
  const cookie = first.headers.getSetCookie().map(part => part.split(';')[0].trim()).filter(Boolean).join('; ')
  const response = await fetch('https://query2.finance.yahoo.com/v1/test/getcrumb', { headers: { 'User-Agent': agent, Cookie: cookie }, signal: AbortSignal.timeout(10000) })
  const crumb = (await response.text()).trim()
  if (!response.ok || !crumb || crumb.length > 40 || /[<\s{]/.test(crumb)) throw new Error(`getcrumb HTTP ${response.status}`)
  return { agent, cookie, crumb }
}

// Capitalización, acciones en circulación y sector (v7/quote, 50 símbolos por petición).
async function quoteDetails(symbols) {
  let session = null
  for (const agent of [SHORT_UA, FULL_UA]) {
    try { session = await crumbSession(agent); break } catch (error) { log(`crumb (${agent.length > 20 ? 'UA completo' : 'UA corto'}): ${error.message}`) }
  }
  if (!session) return new Map()
  const out = new Map()
  for (let i = 0; i < symbols.length; i += 50) {
    const chunk = symbols.slice(i, i + 50)
    const url = `https://query2.finance.yahoo.com/v7/finance/quote?symbols=${chunk.map(encodeURIComponent).join(',')}&fields=marketCap,sharesOutstanding,sector,regularMarketPrice,shortName&crumb=${encodeURIComponent(session.crumb)}`
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        stats.quoteCalls++
        const response = await fetch(url, { headers: { 'User-Agent': session.agent, Cookie: session.cookie, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) })
        if (!response.ok) throw new Error(`quote HTTP ${response.status}`)
        for (const quote of (await response.json())?.quoteResponse?.result || []) {
          const cap = Number(quote?.marketCap), shares = Number(quote?.sharesOutstanding), price = Number(quote?.regularMarketPrice)
          out.set(quote.symbol, {
            marketCap: cap > 0 ? cap : null,
            shares: shares > 0 ? shares : cap > 0 && price > 0 ? cap / price : null,
            sector: quote?.sector || null,
          })
        }
        break
      } catch (error) { log(`quote bloque ${i / 50 + 1}: ${error.message}`); await wait(2500) }
    }
    await wait(250)
  }
  return out
}

// Nombres más cortos: sin "Inc.", "Corporation", "Co., Ltd.", "plc"... (Wikipedia los da completos).
const LEGAL = /(?:,?\s+(?:Inc\.?|Incorporated|Corporation|Corp\.?|Co\.,?\s*Ltd\.?|Company,?\s*Limited|Co\.?|Ltd\.?|Limited|plc|PLC|S\.A\.|SA|SE|N\.V\.|NV|AG|KGaA|& Co\.? KGaA|S\.p\.A\.|Group plc|The))+$/
export const cleanName = name => String(name || '').replace(/\s*\(The\)$/, '').replace(LEGAL, '').replace(/,$/, '').trim() || String(name || '')
// Para cajas pequeñas del mapa: el símbolo vale en EE. UU. o Londres, pero en Tokio es un número.
const shortName = (name, market) => market === 'jp' ? (name.length <= 12 ? name : name.split(/[\s-]/)[0]) : null

// --- Redondeo para que los archivos pesen poco ------------------------------------------------
const sig = (value, digits) => value === null || value === undefined || !Number.isFinite(value) ? null : Number(value.toPrecision(digits))
const fix = (value, digits) => value === null || value === undefined || !Number.isFinite(value) ? null : Number(value.toFixed(digits))
// Unos 32 puntos bastan para la minigráfica (siempre con el último).
const thin = list => list.length <= 34 ? list : list.filter((_, index) => index % 2 === (list.length - 1) % 2)
function compact(row) {
  const out = { symbol: row.symbol, name: row.name, currency: row.currency, price: sig(row.price, 6) }
  if (row.price === null || row.price === undefined) return { ...out, price: null }
  Object.assign(out, {
    date: row.date,
    ret1d: fix(row.ret1d, 5), ret1w: fix(row.ret1w, 5), ret1m: fix(row.ret1m, 5), retYtd: fix(row.retYtd, 5), ret1y: fix(row.ret1y, 5),
    vol1y: fix(row.vol1y, 4), fromHigh: fix(row.fromHigh, 5), high52: sig(row.high52, 6), low52: sig(row.low52, 6),
    spark: thin(row.spark || []).map(value => sig(value, 4)),
  })
  if (row.marketCap) out.marketCap = Math.round(row.marketCap)
  if (row.sector) out.sector = row.sector
  return out
}

// --- Programa ----------------------------------------------------------------------------
const now = new Date()
const prevComposition = await readJson(join(prevDir, 'composicion.json'), {})
const prevDetails = await readJson(join(prevDir, 'detalles.json'), { at: null, symbols: {} })
const status = { generado: now.toISOString(), mercados: {}, avisos: [] }

// 1. Composición (como mucho una vez al día).
const composition = {}
for (const index of INDICES) {
  const prev = prevComposition[index.id]
  if (prev?.symbols?.length && prev.at && now - Date.parse(prev.at) < 20 * HOURS) { composition[index.id] = prev; continue }
  try {
    const symbols = await loadConstituents(index)
    composition[index.id] = { at: now.toISOString(), source: 'wikipedia', symbols }
    log(`${index.universe}: ${symbols.length} valores (Wikipedia)`)
  } catch (error) {
    const fixed = STOCK_MARKETS.find(row => row.id === index.id && row.symbols?.length)
    if (prev?.symbols?.length) composition[index.id] = { ...prev, stale: true }
    else if (fixed) composition[index.id] = { at: now.toISOString(), source: 'lista fija de la app', universe: fixed.universe, symbols: fixed.symbols }
    status.avisos.push(`${index.universe}: ${error.message}${prev?.symbols?.length ? '; se usa la composición anterior' : fixed ? '; se usa la lista fija' : ''}`)
    log(`${index.universe}: ${error.message}`)
  }
  await wait(400)
}

// Precios: cada símbolo se pide una sola vez aunque esté en varios índices.
// 2. Solo los mercados abiertos (o con datos de hace más de una hora).
const due = new Set()
for (const index of INDICES) {
  const last = await readJson(join(prevDir, 'acciones', `${index.id}.json`), null)
  if (composition[index.id] && marketDue(index, now, last?.asOf)) due.add(index.id)
}
log(`mercados a actualizar: ${[...due].join(', ') || 'ninguno'}`)
const unique = new Map()
for (const [id, entry] of Object.entries(composition)) if (due.has(id)) for (const spec of entry.symbols) if (!unique.has(spec.symbol)) unique.set(spec.symbol, { symbol: spec.symbol, name: spec.name })
const started = Date.now()
const priced = new Map((await sparkRows([...unique.values()])).map(row => [row.symbol, row]))
const indices = (await sparkRows(STOCK_INDICES)).filter(row => row.price !== null).map(compact)
log(`precios: ${[...priced.values()].filter(row => row.price !== null).length}/${unique.size} en ${Math.round((Date.now() - started) / 1000)} s`)

// 3. Capitalización y sector (una vez al día; entre medias se escala por el precio).
let details = prevDetails
const missingDetails = [...unique.keys()].filter(symbol => !prevDetails.symbols?.[symbol])
if (unique.size && (!prevDetails.at || now - Date.parse(prevDetails.at) > 20 * HOURS || missingDetails.length > 20)) {
  const fresh = await quoteDetails([...unique.keys()])
  log(`capitalización: ${fresh.size}/${unique.size}`)
  if (fresh.size > unique.size * 0.5) {
    const symbols = { ...prevDetails.symbols }
    for (const [symbol, info] of fresh) symbols[symbol] = { shares: info.shares, sector: info.sector || symbols[symbol]?.sector || null }
    details = { at: now.toISOString(), symbols }
  } else status.avisos.push(`Yahoo solo dio la capitalización de ${fresh.size} de ${unique.size} valores; se usa la anterior.`)
}

// 4. Un archivo por mercado.
await mkdir(join(outDir, 'acciones'), { recursive: true })
for (const index of INDICES) {
  const entry = composition[index.id]
  if (!entry) { status.mercados[index.id] = { ok: false }; continue }
  if (!due.has(index.id)) {
    try {
      await copyFile(join(prevDir, 'acciones', `${index.id}.json`), join(outDir, 'acciones', `${index.id}.json`))
      status.mercados[index.id] = { ok: true, sinCambios: 'bolsa cerrada; se mantiene el último archivo' }
    } catch { status.mercados[index.id] = { ok: false } }
    continue
  }
  const rows = entry.symbols.map(spec => {
    const row = priced.get(spec.symbol) || { ...spec, price: null }
    const info = details.symbols?.[spec.symbol]
    const marketCap = info?.shares && row.price ? info.shares * row.price : null
    const sector = info?.sector || GICS_TO_YAHOO[spec.wikiSector] || null
    const name = cleanName(spec.name)
    const short = shortName(name, index.id)
    return { ...compact({ ...row, name, marketCap, sector }), ...(short ? { short } : {}) }
  })
  const missing = rows.filter(row => row.price === null)
  const ok = missing.length < rows.length * 0.5
  status.mercados[index.id] = { ok, valores: rows.length, conPrecio: rows.length - missing.length, conCapitalizacion: rows.filter(row => row.marketCap).length, composicion: entry.source, composicionFecha: entry.at }
  if (!ok) {
    status.avisos.push(`${index.universe}: sin precios para ${missing.length} de ${rows.length}; se mantiene el archivo anterior.`)
    try { await copyFile(join(prevDir, 'acciones', `${index.id}.json`), join(outDir, 'acciones', `${index.id}.json`)); status.mercados[index.id].anterior = true } catch {}
    continue
  }
  const payload = {
    asOf: now.toISOString(), session: latestSession(rows), kind: 'stocks', market: index.id, label: index.label,
    universe: entry.universe || index.universe, currency: index.currency, composition: { source: entry.source, at: entry.at },
    indices, rows,
    gaps: missing.length ? [`Sin cotización ahora: ${missing.slice(0, 12).map(row => row.name).join(', ')}${missing.length > 12 ? ` y ${missing.length - 12} más` : ''}.`] : [],
  }
  await writeFile(join(outDir, 'acciones', `${index.id}.json`), JSON.stringify(payload))
}

const markets = INDICES.filter(index => status.mercados[index.id]?.ok || status.mercados[index.id]?.anterior).map(({ id, label, universe, currency }) => ({ id, label, universe: composition[id]?.universe || universe, currency }))
await writeFile(join(outDir, 'acciones', 'mercados.json'), JSON.stringify({ asOf: now.toISOString(), markets }))
await writeFile(join(outDir, 'composicion.json'), JSON.stringify(composition))
await writeFile(join(outDir, 'detalles.json'), JSON.stringify(details))
await writeFile(join(outDir, 'estado.json'), JSON.stringify({ ...status, yahoo: stats, segundos: Math.round((Date.now() - now) / 1000) }, null, 1))
log(JSON.stringify({ ...status.mercados, avisos: status.avisos, yahoo: stats }))
if (!INDICES.some(index => status.mercados[index.id]?.ok)) { console.error('No se ha podido generar ningún mercado.'); process.exit(1) }
