// Composición de cada índice, leída de las tablas de Wikipedia en inglés.
// Si la tabla cambia de forma o da un número de valores raro, se usa la última
// composición buena (o la lista fija de la app, para IBEX 35 y Euro Stoxx 50).

// hours: minutos UTC en que la bolsa puede estar abierta (con margen y cubriendo el cambio de hora).
// Europa 6:45-16:45, EE. UU. 13:15-21:15, Tokio 0:00-6:45.
export const INDICES = [
  { id: 'es', hours: [405, 1005], label: 'España', universe: 'IBEX 35', currency: 'EUR', page: 'IBEX_35', min: 33, max: 37, suffix: '.MC' },
  { id: 'eu', hours: [405, 1005], label: 'Zona euro', universe: 'Euro Stoxx 50', currency: 'EUR', page: 'EURO_STOXX_50', min: 48, max: 52 },
  { id: 'de', hours: [405, 1005], label: 'Alemania', universe: 'DAX 40', currency: 'EUR', page: 'DAX', min: 38, max: 42, suffix: '.DE' },
  { id: 'fr', hours: [405, 1005], label: 'Francia', universe: 'CAC 40', currency: 'EUR', page: 'CAC_40', min: 38, max: 42, suffix: '.PA' },
  { id: 'uk', hours: [405, 1005], label: 'Reino Unido', universe: 'FTSE 100', currency: 'GBp', page: 'FTSE_100_Index', min: 97, max: 103, suffix: '.L' },
  { id: 'us', hours: [795, 1275], label: 'EE. UU.', universe: 'S&P 500', currency: 'USD', page: 'List_of_S&P_500_companies', min: 495, max: 510, suffix: '' },
  { id: 'ndx', hours: [795, 1275], label: 'Nasdaq 100', universe: 'Nasdaq 100', currency: 'USD', page: 'List_of_NASDAQ-100_companies', pages: ['List_of_NASDAQ-100_companies', 'List_of_Nasdaq-100_companies', 'Nasdaq-100'], min: 98, max: 104, suffix: '' },
  { id: 'jp', hours: [0, 405], label: 'Japón', universe: 'Nikkei 225', currency: 'JPY', page: 'Nikkei_225', min: 220, max: 230, suffix: '.T', nikkei: true },
]

const UA = 'InvAssistDatos/1.0 (https://github.com/JoanArnauBadia/invassist-datos-mercado)'

export async function wikiHtml(page, fetcher = fetch) {
  const url = `https://en.wikipedia.org/w/api.php?action=parse&format=json&formatversion=2&prop=text&redirects=1&page=${encodeURIComponent(page)}`
  const response = await fetcher(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw new Error(`Wikipedia ${page}: HTTP ${response.status}`)
  const payload = await response.json()
  const html = payload?.parse?.text
  if (typeof html !== 'string' || !html) throw new Error(`Wikipedia ${page}: sin texto`)
  return html
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—' }
export function cleanText(html = '') {
  return String(html)
    .replace(/<sup[\s\S]*?<\/sup>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

// Tablas HTML → [{ headers: [...], rows: [[...]] }]. Sin dependencias; vale para wikitable.
export function parseTables(html = '') {
  const out = []
  for (const match of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/g)) {
    const rows = []
    for (const tr of match[1].split(/<tr\b[^>]*>/).slice(1)) {
      const cells = [...tr.matchAll(/<(t[hd])\b[^>]*>([\s\S]*?)(?=<t[hd]\b|<\/tr>|$)/g)].map(cell => ({ head: cell[1] === 'th', text: cleanText(cell[2]) }))
      if (cells.length) rows.push(cells)
    }
    if (!rows.length) continue
    const headerIndex = rows.findIndex(row => row.every(cell => cell.head))
    if (headerIndex < 0) continue
    out.push({ headers: rows[headerIndex].map(cell => cell.text), rows: rows.slice(headerIndex + 1).map(row => row.map(cell => cell.text)) })
  }
  return out
}

const EXCHANGE_SUFFIX = [
  [/xetra|frankfurt|deutsche b/i, '.DE'], [/paris/i, '.PA'], [/amsterdam/i, '.AS'], [/brussels|bruxelles/i, '.BR'],
  [/milan|italian|borsa/i, '.MI'], [/madrid|bme|spanish/i, '.MC'], [/helsinki/i, '.HE'], [/dublin/i, '.IR'], [/lisbon/i, '.LS'],
]
const KNOWN_SUFFIX = /\.(DE|PA|AS|BR|MI|MC|HE|IR|LS|L|T|F|SW|CO|ST|OL|VI)$/i

// Símbolo de la tabla → símbolo de Yahoo.
export function yahooSymbol(raw, index, exchange = '') {
  let symbol = String(raw || '').replace(/^(?:NYSE|NASDAQ|Nasdaq|LSE|TYO|TSE|BME|FWB|Euronext)\s*:\s*/i, '').split(/[\s,]/)[0].trim().toUpperCase()
  if (!symbol) return null
  if (index.id === 'us' || index.id === 'ndx') return /^[A-Z][A-Z.]{0,6}$/.test(symbol) ? symbol.replace(/\./g, '-') : null
  if (KNOWN_SUFFIX.test(symbol)) return symbol
  if (index.id === 'uk') return /^[A-Z0-9.]{1,6}$/.test(symbol) ? `${symbol.replace(/\.$/, '').replace(/\./g, '-')}.L` : null
  if (index.id === 'jp') return /^\d{4}[A-Z]?$/.test(symbol) ? `${symbol}.T` : null
  const suffix = index.suffix ?? EXCHANGE_SUFFIX.find(([pattern]) => pattern.test(exchange))?.[1]
  if (!suffix || !/^[A-Z0-9-]{1,8}$/.test(symbol)) return null
  return `${symbol}${suffix}`
}

const pick = (headers, pattern) => headers.findIndex(header => pattern.test(header))

// Tabla de componentes: la que tiene columna de símbolo y de nombre y un número de filas razonable.
export function constituentsFromTables(html, index) {
  for (const table of parseTables(html)) {
    const headers = table.headers
    const symbolCol = pick(headers, /^(symbol|ticker|ticker symbol|epic|code)$/i)
    const nameCol = pick(headers, /^(security|company|name|constituent|company name)$/i)
    if (symbolCol < 0 || nameCol < 0) continue
    const sectorCol = pick(headers, /sector|industry/i)
    const exchangeCol = pick(headers, /exchange|listing|market/i)
    const list = []
    const seen = new Set()
    for (const row of table.rows) {
      const symbol = yahooSymbol(row[symbolCol], index, exchangeCol >= 0 ? row[exchangeCol] : '')
      const name = row[nameCol]
      if (!symbol || !name || seen.has(symbol)) continue
      seen.add(symbol)
      list.push({ symbol, name, ...(sectorCol >= 0 && row[sectorCol] ? { wikiSector: row[sectorCol] } : {}) })
    }
    if (list.length >= index.min && list.length <= index.max) return list
  }
  return null
}

// Nikkei 225: Wikipedia lo da como listas por sector: "Empresa (TYO: 7203)".
export function nikkeiFromList(html) {
  const list = []
  const seen = new Set()
  let sector = null
  for (const part of html.split(/(?=<h[2-4]\b)|(?=<li\b)/)) {
    const heading = part.match(/^<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/)
    if (heading) { sector = cleanText(heading[1]); continue }
    if (!part.startsWith('<li')) continue
    const text = cleanText(part.split(/<\/li>/)[0])
    const match = text.match(/^(.+?)\s*\((?:TYO|TSE|JPX)\s*:\s*(\d{4}[A-Z]?)\)/i)
    if (!match) continue
    const symbol = `${match[2].toUpperCase()}.T`
    if (seen.has(symbol)) continue
    seen.add(symbol)
    list.push({ symbol, name: match[1].trim(), ...(sector ? { wikiSector: sector } : {}) })
  }
  return list
}

// Prueba cada página posible (Wikipedia a veces mueve la lista a otra página).
export async function loadConstituents(index, fetcher = fetch) {
  let found = 0
  for (const page of index.pages || [index.page]) {
    try {
      const html = await wikiHtml(page, fetcher)
      const list = index.nikkei ? nikkeiFromList(html) : constituentsFromTables(html, index)
      if (list && list.length >= index.min && list.length <= index.max) return list
      found = Math.max(found, list?.length ?? 0)
    } catch {}
  }
  throw new Error(`${found} valores en Wikipedia (se esperaban ${index.min}-${index.max})`)
}

// Un mercado se actualiza si su bolsa puede estar abierta, o si su último archivo tiene más
// de una hora (así queda el cierre y no se pide a Yahoo cada 15 minutos lo que no cambia).
export function marketDue(index, now = new Date(), lastAsOf = null) {
  const day = now.getUTCDay()
  const minute = now.getUTCHours() * 60 + now.getUTCMinutes()
  const open = day >= 1 && day <= 5 && index.hours && minute >= index.hours[0] && minute <= index.hours[1]
  const age = now - Date.parse(lastAsOf)
  return Boolean(open || !lastAsOf || !Number.isFinite(age) || age >= 55 * 60 * 1000)
}
