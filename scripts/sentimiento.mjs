// Fear & Greed del mercado para InvAssist: bolsa (CNN, con sus 7 indicadores e histórico de un año)
// y cripto (alternative.me). Escribe <salida>/sentimiento.json. Si una fuente falla, conserva su
// último dato de la publicación anterior. Uso: node scripts/sentimiento.mjs <carpeta-anterior> <carpeta-salida>
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const CNN_URL = 'https://production.dataviz.cnn.io/index/fearandgreed/graphdata'
const CRYPTO_URL = 'https://api.alternative.me/fng/?limit=400&format=json'
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
export const COMPONENTS = [
  ['market_momentum_sp500', 'Impulso del mercado', 'S&P 500 frente a su media de 125 sesiones'],
  ['stock_price_strength', 'Fuerza de los precios', 'Acciones en máximos frente a mínimos de 52 semanas (NYSE)'],
  ['stock_price_breadth', 'Amplitud del mercado', 'Volumen de acciones que suben frente a las que bajan (McClellan)'],
  ['put_call_options', 'Opciones put/call', 'Ratio de opciones de venta frente a compra a 5 días'],
  ['market_volatility_vix', 'Volatilidad (VIX)', 'VIX frente a su media de 50 sesiones'],
  ['safe_haven_demand', 'Demanda de refugio', 'Rentabilidad de la bolsa frente a los bonos en 20 sesiones'],
  ['junk_bond_demand', 'Demanda de bonos basura', 'Diferencial entre bonos basura y bonos con grado de inversión'],
]
const num = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null
const round = value => value === null ? null : Math.round(value * 10) / 10
const ratingKey = value => String(value || '').trim().toLowerCase().replace(/\s+/g, '_') || null

export function normalizeCnn(payload) {
  const main = payload?.fear_and_greed
  const score = num(main?.score)
  if (score === null || score < 0 || score > 100) return null
  const stamp = Date.parse(main.timestamp) || (num(main.timestamp) ? num(main.timestamp) * 1000 : null)
  const byDay = new Map()
  for (const point of payload?.fear_and_greed_historical?.data || []) {
    const x = num(point?.x), y = num(point?.y)
    if (x === null || y === null) continue
    byDay.set(new Date(x).toISOString().slice(0, 10), round(y))
  }
  const history = [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-370)
  const components = COMPONENTS.flatMap(([id, label, detail]) => {
    const value = payload?.[id]
    const componentScore = num(value?.score)
    if (componentScore === null) return []
    return [{ id, label, detail, score: round(componentScore), rating: ratingKey(value.rating) }]
  })
  return {
    score: round(score), rating: ratingKey(main.rating), timestamp: stamp ? new Date(stamp).toISOString() : null,
    previous: { close: round(num(main.previous_close)), week: round(num(main.previous_1_week)), month: round(num(main.previous_1_month)), year: round(num(main.previous_1_year)) },
    history, components, source: 'CNN Fear & Greed Index', sourceUrl: 'https://edition.cnn.com/markets/fear-and-greed',
  }
}

export function normalizeCrypto(payload) {
  const rows = (payload?.data || []).map(row => ({ day: new Date(num(row?.timestamp) * 1000).toISOString().slice(0, 10), score: num(row?.value), rating: ratingKey(row?.value_classification) })).filter(row => row.score !== null)
  if (!rows.length) return null
  const [now] = rows
  const at = days => rows[days]?.score ?? null
  return {
    score: now.score, rating: now.rating, timestamp: `${now.day}T00:00:00.000Z`,
    previous: { close: at(1), week: at(7), month: at(30), year: at(365) },
    history: rows.slice(0, 370).reverse().map(row => [row.day, row.score]),
    source: 'Crypto Fear & Greed Index (alternative.me)', sourceUrl: 'https://alternative.me/crypto/fear-and-greed-index/',
  }
}

async function getJson(url, headers = {}) {
  const response = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...headers }, signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

export async function buildSentiment(previous = null, { now = new Date(), fetchJson = getJson } = {}) {
  const start = new Date(now.getTime() - 400 * 86400000).toISOString().slice(0, 10)
  const avisos = []
  let stocks = null, crypto = null
  try { stocks = normalizeCnn(await fetchJson(`${CNN_URL}/${start}`, { Referer: 'https://edition.cnn.com/', Origin: 'https://edition.cnn.com' })) } catch (error) { avisos.push(`CNN: ${error.message}`) }
  if (!stocks) { try { stocks = normalizeCnn(await fetchJson(CNN_URL, { Referer: 'https://edition.cnn.com/' })) } catch { /* se usa el anterior */ } }
  try { crypto = normalizeCrypto(await fetchJson(CRYPTO_URL)) } catch (error) { avisos.push(`alternative.me: ${error.message}`) }
  if (!stocks && previous?.stocks) { stocks = { ...previous.stocks, stale: true }; avisos.push('Bolsa: se mantiene el último dato publicado.') }
  if (!crypto && previous?.crypto) { crypto = { ...previous.crypto, stale: true }; avisos.push('Cripto: se mantiene el último dato publicado.') }
  return { asOf: now.toISOString(), stocks, crypto, avisos }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [prevDir = 'prev', outDir = 'out'] = process.argv.slice(2)
  let previous = null
  try { previous = JSON.parse(await readFile(join(prevDir, 'sentimiento.json'), 'utf8')) } catch { /* primera publicación */ }
  const result = await buildSentiment(previous)
  await mkdir(outDir, { recursive: true })
  await writeFile(join(outDir, 'sentimiento.json'), JSON.stringify(result))
  console.log(JSON.stringify({ bolsa: result.stocks?.score ?? null, componentes: result.stocks?.components?.length ?? 0, historico: result.stocks?.history?.length ?? 0, cripto: result.crypto?.score ?? null, avisos: result.avisos }))
}
