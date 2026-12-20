// Panorama de mercado que se ve junto al buscador de los analistas: mayores subidas y
// bajadas de un universo fijo de valores (o de ETF por categoría, en Fondos).
// Datos: Yahoo spark (cierres diarios de 1 año, máx. 20 símbolos por petición).

const num = value => value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value)

export const MOVER_PERIODS = [
  ['ret1d', 'Última sesión'],
  ['ret1w', '1 semana'],
  ['ret1m', '1 mes'],
  ['retYtd', 'En el año'],
  ['ret1y', '1 año'],
]

export const FUND_PERIODS = [...MOVER_PERIODS, ['ret3y', '3 años'], ['ret5y', '5 años']]

// Índices de referencia que se ven arriba del panorama de acciones.
export const STOCK_INDICES = [
  { symbol: '^IBEX', name: 'IBEX 35' },
  { symbol: '^STOXX50E', name: 'Euro Stoxx 50' },
  { symbol: '^GDAXI', name: 'DAX' },
  { symbol: '^FCHI', name: 'CAC 40' },
  { symbol: '^GSPC', name: 'S&P 500' },
  { symbol: '^NDX', name: 'Nasdaq 100' },
  { symbol: '^N225', name: 'Nikkei 225' },
]

const list = text => text.trim().split('\n').map(line => { const [symbol, name] = line.split('|').map(part => part.trim()); return { symbol, name } })

// Composición de referencia (diciembre de 2026). No se actualiza sola: si cambia el índice,
// se edita aquí. Por eso la interfaz dice "valores del índice" y no presume de ser oficial.
export const STOCK_MARKETS = [
  { id: 'es', label: 'España', universe: 'IBEX 35', currency: 'EUR', symbols: list(`
    ACS.MC|ACS
    ACX.MC|Acerinox
    AENA.MC|Aena
    AMS.MC|Amadeus
    ANA.MC|Acciona
    ANE.MC|Acciona Energía
    BBVA.MC|BBVA
    BKT.MC|Bankinter
    CABK.MC|CaixaBank
    CLNX.MC|Cellnex
    COL.MC|Colonial
    ELE.MC|Endesa
    ENG.MC|Enagás
    FDR.MC|Fluidra
    FER.MC|Ferrovial
    GRF.MC|Grifols
    IAG.MC|IAG
    IBE.MC|Iberdrola
    IDR.MC|Indra
    ITX.MC|Inditex
    LOG.MC|Logista
    MAP.MC|Mapfre
    MRL.MC|Merlin Properties
    MTS.MC|ArcelorMittal
    NTGY.MC|Naturgy
    PUIG.MC|Puig
    RED.MC|Redeia
    REP.MC|Repsol
    ROVI.MC|Rovi
    SAB.MC|Banco Sabadell
    SAN.MC|Banco Santander
    SCYR.MC|Sacyr
    SLR.MC|Solaria
    TEF.MC|Telefónica
    UNI.MC|Unicaja`) },
  { id: 'eu', label: 'Zona euro', universe: 'Euro Stoxx 50', currency: 'EUR', symbols: list(`
    ADS.DE|Adidas
    ADYEN.AS|Adyen
    AD.AS|Ahold Delhaize
    AI.PA|Air Liquide
    AIR.PA|Airbus
    ALV.DE|Allianz
    ABI.BR|AB InBev
    ASML.AS|ASML
    CS.PA|AXA
    BAS.DE|BASF
    BAYN.DE|Bayer
    BBVA.MC|BBVA
    SAN.MC|Banco Santander
    BMW.DE|BMW
    BNP.PA|BNP Paribas
    BN.PA|Danone
    DB1.DE|Deutsche Börse
    DHL.DE|DHL Group
    DTE.DE|Deutsche Telekom
    ENEL.MI|Enel
    ENI.MI|Eni
    EL.PA|EssilorLuxottica
    RACE.MI|Ferrari
    RMS.PA|Hermès
    IBE.MC|Iberdrola
    ITX.MC|Inditex
    IFX.DE|Infineon
    INGA.AS|ING
    ISP.MI|Intesa Sanpaolo
    KER.PA|Kering
    OR.PA|L'Oréal
    MC.PA|LVMH
    MBG.DE|Mercedes-Benz
    MUV2.DE|Munich Re
    NOKIA.HE|Nokia
    NDA-FI.HE|Nordea
    RI.PA|Pernod Ricard
    PRX.AS|Prosus
    RHM.DE|Rheinmetall
    SAF.PA|Safran
    SAN.PA|Sanofi
    SAP.DE|SAP
    SU.PA|Schneider Electric
    SIE.DE|Siemens
    ENR.DE|Siemens Energy
    SGO.PA|Saint-Gobain
    STLAM.MI|Stellantis
    TTE.PA|TotalEnergies
    UCG.MI|UniCredit
    DG.PA|Vinci
    WKL.AS|Wolters Kluwer`) },
  { id: 'us', label: 'EE. UU.', universe: '50 mayores empresas del S&P 500', currency: 'USD', symbols: list(`
    AAPL|Apple
    MSFT|Microsoft
    NVDA|Nvidia
    AMZN|Amazon
    GOOGL|Alphabet
    META|Meta Platforms
    AVGO|Broadcom
    TSLA|Tesla
    BRK-B|Berkshire Hathaway
    LLY|Eli Lilly
    JPM|JPMorgan Chase
    V|Visa
    WMT|Walmart
    ORCL|Oracle
    MA|Mastercard
    XOM|Exxon Mobil
    NFLX|Netflix
    COST|Costco
    JNJ|Johnson & Johnson
    HD|Home Depot
    PG|Procter & Gamble
    ABBV|AbbVie
    BAC|Bank of America
    PLTR|Palantir
    KO|Coca-Cola
    UNH|UnitedHealth
    AMD|AMD
    CVX|Chevron
    CSCO|Cisco
    PM|Philip Morris
    WFC|Wells Fargo
    MS|Morgan Stanley
    IBM|IBM
    GS|Goldman Sachs
    CRM|Salesforce
    ABT|Abbott
    MCD|McDonald's
    LIN|Linde
    DIS|Disney
    PEP|PepsiCo
    INTC|Intel
    MU|Micron
    CAT|Caterpillar
    T|AT&T
    VZ|Verizon
    AXP|American Express
    PFE|Pfizer
    NKE|Nike
    BA|Boeing
    ADBE|Adobe`) },
]
export const stockMarketById = id => STOCK_MARKETS.find(market => market.id === id) || null

// Fondos: cada categoría se sigue con un ETF UCITS en euros (Xetra, salvo el IBEX).
// Solo llevan ISIN los que ya usa el analista como índice de referencia (comprobados).
export const FUND_CATEGORIES = [
  { group: 'Renta variable por zonas', symbol: 'EUNL.DE', name: 'Mundo desarrollado', vehicle: 'iShares Core MSCI World', isin: 'IE00B4L5Y983' },
  { group: 'Renta variable por zonas', symbol: 'SPYI.DE', name: 'Mundo con emergentes', vehicle: 'SPDR MSCI ACWI IMI', isin: 'IE00B3YLTY66' },
  { group: 'Renta variable por zonas', symbol: 'SXR8.DE', name: 'EE. UU. (S&P 500)', vehicle: 'iShares Core S&P 500', isin: 'IE00B5BMR087' },
  { group: 'Renta variable por zonas', symbol: 'SXRV.DE', name: 'Tecnológicas EE. UU. (Nasdaq 100)', vehicle: 'iShares Nasdaq 100', isin: 'IE00B53SZB19' },
  { group: 'Renta variable por zonas', symbol: 'EXSA.DE', name: 'Europa (STOXX 600)', vehicle: 'iShares STOXX Europe 600', isin: 'DE0002635307' },
  { group: 'Renta variable por zonas', symbol: 'EXW1.DE', name: 'Zona euro (Euro Stoxx 50)', vehicle: 'iShares Core Euro Stoxx 50' },
  { group: 'Renta variable por zonas', symbol: 'LYXIB.MC', name: 'España (IBEX 35)', vehicle: 'Amundi IBEX 35' },
  { group: 'Renta variable por zonas', symbol: 'EUNN.DE', name: 'Japón', vehicle: 'iShares Core MSCI Japan IMI' },
  { group: 'Renta variable por zonas', symbol: 'IS3N.DE', name: 'Emergentes', vehicle: 'iShares Core MSCI EM IMI', isin: 'IE00BKM4GZ66' },
  { group: 'Renta variable por zonas', symbol: 'ICGA.DE', name: 'China', vehicle: 'iShares MSCI China' },
  { group: 'Renta variable por zonas', symbol: 'QDV5.DE', name: 'India', vehicle: 'iShares MSCI India' },
  { group: 'Renta variable por zonas', symbol: 'IUSN.DE', name: 'Pequeñas empresas del mundo', vehicle: 'iShares MSCI World Small Cap' },
  { group: 'Sectores y estilos', symbol: 'XDWT.DE', name: 'Tecnología mundial', vehicle: 'Xtrackers MSCI World IT' },
  { group: 'Sectores y estilos', symbol: 'XDWH.DE', name: 'Salud mundial', vehicle: 'Xtrackers MSCI World Health Care' },
  { group: 'Sectores y estilos', symbol: 'XDWF.DE', name: 'Financieras mundiales', vehicle: 'Xtrackers MSCI World Financials' },
  { group: 'Sectores y estilos', symbol: 'XDW0.DE', name: 'Energía mundial', vehicle: 'Xtrackers MSCI World Energy' },
  { group: 'Sectores y estilos', symbol: 'EXV1.DE', name: 'Bancos europeos', vehicle: 'iShares STOXX Europe 600 Banks' },
  { group: 'Sectores y estilos', symbol: 'IQQH.DE', name: 'Energías limpias', vehicle: 'iShares Global Clean Energy' },
  { group: 'Sectores y estilos', symbol: 'IQQ6.DE', name: 'Inmobiliario cotizado', vehicle: 'iShares Developed Markets Property Yield' },
  { group: 'Sectores y estilos', symbol: 'IS3Q.DE', name: 'Calidad (Quality)', vehicle: 'iShares Edge MSCI World Quality Factor' },
  { group: 'Sectores y estilos', symbol: 'IQQ0.DE', name: 'Baja volatilidad', vehicle: 'iShares Edge MSCI World Minimum Volatility' },
  { group: 'Sectores y estilos', symbol: 'IS0E.DE', name: 'Mineras de oro', vehicle: 'iShares Gold Producers' },
  { group: 'Renta fija y liquidez', symbol: 'XEON.DE', name: 'Monetario en euros', vehicle: 'Xtrackers II EUR Overnight Rate Swap' },
  { group: 'Renta fija y liquidez', symbol: 'EUNH.DE', name: 'Deuda pública zona euro', vehicle: 'iShares Core Euro Government Bond', isin: 'IE00B4WXJJ64' },
  { group: 'Renta fija y liquidez', symbol: 'EUN5.DE', name: 'Bonos corporativos en euros', vehicle: 'iShares Core Euro Corporate Bond' },
  { group: 'Renta fija y liquidez', symbol: 'EUNW.DE', name: 'High yield en euros', vehicle: 'iShares Euro High Yield Corporate Bond' },
  { group: 'Renta fija y liquidez', symbol: 'IBCI.DE', name: 'Bonos ligados a la inflación', vehicle: 'iShares Euro Inflation Linked Government Bond' },
  { group: 'Renta fija y liquidez', symbol: 'EUNA.DE', name: 'Renta fija global (cubierta)', vehicle: 'iShares Core Global Aggregate Bond EUR Hedged', isin: 'IE00BDBRDM35' },
  { group: 'Renta fija y liquidez', symbol: 'IUSU.DE', name: 'Letras del Tesoro EE. UU. 1-3 años', vehicle: 'iShares $ Treasury Bond 1-3yr' },
  { group: 'Renta fija y liquidez', symbol: '4GLD.DE', name: 'Oro físico', vehicle: 'Xetra-Gold (ETC)' },
]
export const FUND_GROUPS = [...new Set(FUND_CATEGORIES.map(row => row.group))]

const dayKey = seconds => new Date(seconds * 1000).toISOString().slice(0, 10)

// Una fila del panorama a partir de la respuesta spark de Yahoo para un símbolo.
export function moverRow(spec, response) {
  const meta = response?.meta || {}
  const stamps = Array.isArray(response?.timestamp) ? response.timestamp : []
  const closes = response?.indicators?.quote?.[0]?.close || []
  const rows = []
  for (let i = 0; i < stamps.length; i++) {
    const price = num(closes[i])
    if (price !== null && price > 0) rows.push({ date: dayKey(stamps[i]), price })
  }
  const base = { ...spec, currency: meta.currency || null, price: null }
  if (rows.length < 2) return base
  const marketPrice = num(meta.regularMarketPrice)
  const last = { date: meta.regularMarketTime ? dayKey(meta.regularMarketTime) : rows.at(-1).date, price: marketPrice > 0 ? marketPrice : rows.at(-1).price }
  // Si el último cierre es de la misma sesión que el precio actual, no cuenta como "anterior".
  const history = rows.at(-1).date === last.date ? rows.slice(0, -1) : rows
  if (!history.length) return base
  const time = Date.parse(last.date)
  const back = days => history.filter(row => Date.parse(row.date) <= time - days * 86400000).at(-1) || null
  const ytdBase = history.filter(row => row.date < `${last.date.slice(0, 4)}-01-01`).at(-1) || null
  const ret = from => from ? last.price / from.price - 1 : null
  const dayPct = num(meta.regularMarketChangePercent)
  const all = [...history, last]
  const step = Math.max(1, Math.floor(all.length / 60))
  return {
    ...base,
    price: last.price,
    date: last.date,
    ret1d: dayPct !== null ? dayPct / 100 : ret(history.at(-1)),
    ret1w: ret(back(7)),
    ret1m: ret(back(30)),
    retYtd: ret(ytdBase),
    ret1y: ret(back(365) || (Date.parse(history[0].date) <= time - 300 * 86400000 ? history[0] : null)),
    vol1y: volatility(all.slice(-253)),
    fromHigh: last.price / Math.max(...all.slice(-253).map(row => row.price)) - 1,
    high52: num(meta.fiftyTwoWeekHigh),
    low52: num(meta.fiftyTwoWeekLow),
    spark: all.filter((_, index) => index % step === 0 || index === all.length - 1).map(row => row.price),
  }
}

// Volatilidad anualizada de cierres diarios.
function volatility(rows = []) {
  if (rows.length < 40) return null
  const rets = []
  for (let i = 1; i < rows.length; i++) rets.push(Math.log(rows[i].price / rows[i - 1].price))
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length
  return Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length - 1)) * Math.sqrt(252)
}

// Rentabilidad anualizada a 3 y 5 años a partir de cierres semanales (spark de 5 años).
export function longReturns(response) {
  const stamps = Array.isArray(response?.timestamp) ? response.timestamp : []
  const closes = response?.indicators?.quote?.[0]?.close || []
  const rows = stamps.map((stamp, index) => ({ time: stamp * 1000, price: num(closes[index]) })).filter(row => row.price > 0)
  if (rows.length < 20) return { ret3y: null, ret5y: null }
  const last = rows.at(-1)
  const annual = years => {
    const target = last.time - years * 365.25 * 86400000
    const base = rows.filter(row => row.time <= target + 10 * 86400000).at(-1)
    if (!base || rows[0].time > target + 21 * 86400000) return null
    return (last.price / base.price) ** (365.25 * 86400000 / (last.time - base.time)) - 1
  }
  return { ret3y: annual(3), ret5y: annual(5) }
}

// Lectura rápida del panorama de fondos: mejor y peor categoría, bolsa frente a bonos y refugios.
export function fundHighlights(rows = [], period = 'ret1m') {
  const valid = rows.filter(row => num(row?.[period]) !== null)
  if (!valid.length) return null
  const sorted = [...valid].sort((a, b) => b[period] - a[period])
  const pick = symbol => valid.find(row => row.symbol === symbol) || null
  const equity = pick('EUNL.DE'), bonds = pick('EUNA.DE') || pick('EUNH.DE'), gold = pick('4GLD.DE'), cash = pick('XEON.DE')
  const groupAvg = group => { const list = valid.filter(row => row.group === group); return list.length ? list.reduce((s, row) => s + row[period], 0) / list.length : null }
  return {
    best: sorted[0], worst: sorted.at(-1),
    equity, bonds, gold, cash,
    spread: equity && bonds ? equity[period] - bonds[period] : null,
    groups: [...new Set(valid.map(row => row.group))].map(group => ({ group, avg: groupAvg(group), count: valid.filter(row => row.group === group).length })),
    beatCash: cash ? valid.filter(row => row !== cash && row[period] > cash[period]).length : null,
    total: valid.length,
  }
}

// Mayores subidas y bajadas de un periodo, y amplitud (cuántos suben y bajan).
export function movers(rows = [], period = 'ret1d', count = 5) {
  const valid = rows.filter(row => num(row?.[period]) !== null).sort((a, b) => b[period] - a[period])
  const up = valid.filter(row => row[period] > 0)
  const down = valid.filter(row => row[period] < 0)
  const values = valid.map(row => row[period]).sort((a, b) => a - b)
  const mid = values.length ? (values.length % 2 ? values[(values.length - 1) / 2] : (values[values.length / 2 - 1] + values[values.length / 2]) / 2) : null
  return {
    gainers: up.slice(0, count),
    losers: down.slice(-count).reverse(),
    advancing: up.length,
    declining: down.length,
    unchanged: valid.length - up.length - down.length,
    median: mid,
    total: valid.length,
    ranked: valid,
  }
}

// La sesión más reciente entre las filas (la que más se repite, por si alguna va atrasada).
export function latestSession(rows = []) {
  const counts = new Map()
  for (const row of rows) if (row?.date) counts.set(row.date, (counts.get(row.date) || 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]?.[0] || null
}

// --- Mapa de calor (treemap) -------------------------------------------------------------
// Cajas con área proporcional a la capitalización bursátil, agrupadas por sector y
// coloreadas según la variación del periodo (verde sube, rojo baja), como los mapas
// de mercado habituales.

export const SECTOR_ES = {
  'Technology': 'Tecnología',
  'Financial Services': 'Financiero',
  'Healthcare': 'Salud',
  'Consumer Cyclical': 'Consumo cíclico',
  'Consumer Defensive': 'Consumo básico',
  'Industrials': 'Industria',
  'Energy': 'Energía',
  'Utilities': 'Eléctricas y gas',
  'Basic Materials': 'Materiales',
  'Real Estate': 'Inmobiliario',
  'Communication Services': 'Telecomunicaciones y medios',
}
export const sectorEs = sector => SECTOR_ES[sector] || (sector ? String(sector) : 'Otros')

// Algoritmo "squarified" (Bruls, Huizing y van Wijk): rectángulos lo más cuadrados posible.
// items: [{ value > 0, ... }] → mismos objetos con x, y, w, h.
export function squarify(items = [], x = 0, y = 0, w = 1, h = 1) {
  const list = items.filter(item => Number(item?.value) > 0).sort((a, b) => b.value - a.value)
  const total = list.reduce((sum, item) => sum + item.value, 0)
  if (!list.length || w <= 0 || h <= 0) return []
  const scale = (w * h) / total
  const nodes = list.map(item => ({ item, area: item.value * scale }))
  const out = []
  let rect = { x, y, w, h }
  const worst = (row, side) => {
    const sum = row.reduce((s, node) => s + node.area, 0)
    const max = Math.max(...row.map(node => node.area)), min = Math.min(...row.map(node => node.area))
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min))
  }
  const layoutRow = row => {
    const sum = row.reduce((s, node) => s + node.area, 0)
    if (rect.w >= rect.h) {
      const width = sum / rect.h
      let cy = rect.y
      for (const node of row) { const hh = node.area / width; out.push({ ...node.item, x: rect.x, y: cy, w: width, h: hh }); cy += hh }
      rect = { x: rect.x + width, y: rect.y, w: rect.w - width, h: rect.h }
    } else {
      const height = sum / rect.w
      let cx = rect.x
      for (const node of row) { const ww = node.area / height; out.push({ ...node.item, x: cx, y: rect.y, w: ww, h: height }); cx += ww }
      rect = { x: rect.x, y: rect.y + height, w: rect.w, h: rect.h - height }
    }
  }
  let row = []
  for (const node of nodes) {
    const side = Math.min(rect.w, rect.h)
    if (!row.length || worst([...row, node], side) <= worst(row, side)) row.push(node)
    else { layoutRow(row); row = [node] }
  }
  if (row.length) layoutRow(row)
  return out
}

// Agrupa por sector y reparte el espacio: primero sectores, luego valores dentro de cada uno.
// Sin capitalización para ningún valor, todas las cajas miden lo mismo.
export function heatmapLayout(rows = [], width = 1000, height = 560, { header = 18, gap = 2, groupBy = null } = {}) {
  const valid = rows.filter(row => row?.price !== null && row?.price !== undefined)
  const sized = valid.some(row => Number(row.marketCap) > 0)
  const items = valid.map(row => ({ row, value: sized ? Number(row.marketCap) || 0 : 1 })).filter(item => item.value > 0)
  const groups = new Map()
  for (const item of items) {
    const key = groupBy ? groupBy(item.row) : sized ? sectorEs(item.row.sector) : 'Todos'
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  const sectors = squarify([...groups].map(([name, list]) => ({ name, list, value: list.reduce((s, item) => s + item.value, 0) })), 0, 0, width, height)
  const tiles = []
  for (const sector of sectors) {
    const showHeader = groups.size > 1 && sector.h > header * 2.2 && sector.w > 60
    const top = showHeader ? header : 0
    const inner = squarify(sector.list, sector.x + gap / 2, sector.y + top + gap / 2, sector.w - gap, sector.h - top - gap)
    for (const tile of inner) tiles.push({ row: tile.row, sector: sector.name, x: tile.x, y: tile.y, w: tile.w, h: tile.h })
    sector.showHeader = showHeader
  }
  return { sized, sectors: sectors.map(({ name, x, y, w, h, showHeader, value }) => ({ name, x, y, w, h, showHeader, value })), tiles }
}

// Escala de color: hasta ±3 % en una sesión, ±6 % en una semana, ±10 % en un mes, ±30 % en el año.
export const HEAT_SCALE = { ret1d: 0.03, ret1w: 0.06, ret1m: 0.1, retYtd: 0.3, ret1y: 0.3, ret3y: 0.15, ret5y: 0.15, fromHigh: 0.25 }
const mix = (a, b, t) => a.map((value, index) => Math.round(value + (b[index] - value) * t))
export function heatColor(value, period = 'ret1d') {
  const neutral = [65, 72, 82]
  if (value === null || value === undefined || !Number.isFinite(value)) return 'rgb(150, 156, 165)'
  const t = Math.max(-1, Math.min(1, value / (HEAT_SCALE[period] || 0.03)))
  const strength = Math.sqrt(Math.abs(t))
  const target = t >= 0 ? [22, 150, 82] : [214, 48, 49]
  const [r, g, b] = mix(neutral, target, strength)
  return `rgb(${r}, ${g}, ${b})`
}

// Fondo suave para celdas de tabla: verde o rojo con intensidad según la variación.
export function heatWash(value, key = 'ret1m') {
  if (value === null || value === undefined || !Number.isFinite(value) || value === 0) return 'transparent'
  const t = Math.min(1, Math.abs(value) / (HEAT_SCALE[key] || 0.1))
  const alpha = (0.08 + 0.34 * Math.sqrt(t)).toFixed(3)
  return value > 0 ? `rgba(22, 150, 82, ${alpha})` : `rgba(214, 48, 49, ${alpha})`
}
