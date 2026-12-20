import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanText, constituentsFromTables, nikkeiFromList, parseTables, yahooSymbol, INDICES } from '../scripts/composicion.mjs'

const byId = id => INDICES.find(index => index.id === id)

test('limpia el texto de las celdas', () => {
  assert.equal(cleanText('<a href="x">AT&amp;T</a><sup>[1]</sup> Inc.&#160;'), 'AT&T Inc.')
})

test('símbolos de Yahoo por mercado', () => {
  assert.equal(yahooSymbol('BRK.B', byId('us')), 'BRK-B')
  assert.equal(yahooSymbol('NYSE: MMM', byId('us')), 'MMM')
  assert.equal(yahooSymbol('BT.A', byId('uk')), 'BT-A.L')
  assert.equal(yahooSymbol('AZN', byId('uk')), 'AZN.L')
  assert.equal(yahooSymbol('ADS', byId('de')), 'ADS.DE')
  assert.equal(yahooSymbol('ADS.DE', byId('de')), 'ADS.DE')
  assert.equal(yahooSymbol('AI', byId('fr')), 'AI.PA')
  assert.equal(yahooSymbol('ASML', byId('eu'), 'Euronext Amsterdam'), 'ASML.AS')
  assert.equal(yahooSymbol('ASML', byId('eu'), ''), null)
  assert.equal(yahooSymbol('7203', byId('jp')), '7203.T')
})

test('lee la tabla de componentes con un número de filas razonable', () => {
  const rows = Array.from({ length: 40 }, (_, i) => `<tr><td>Empresa ${i}</td><td>T${i}</td><td>Industria</td></tr>`).join('')
  const html = `<table class="wikitable"><tr><th>Year</th><th>Value</th></tr><tr><td>2020</td><td>1</td></tr></table>
    <table class="wikitable" id="constituents"><tbody><tr><th>Company</th><th>Ticker</th><th>Prime Standard Sector</th></tr>${rows}</tbody></table>`
  assert.equal(parseTables(html).length, 2)
  const list = constituentsFromTables(html, byId('de'))
  assert.equal(list.length, 40)
  assert.deepEqual(list[0], { symbol: 'T0.DE', name: 'Empresa 0', wikiSector: 'Industria' })
  assert.equal(constituentsFromTables(html, byId('us')), null)
})

test('lee las listas del Nikkei 225 por sector', () => {
  const html = '<h3 id="x">Technology</h3><ul><li><a>Sony Group</a> (<a>TYO</a>: <a>6758</a>)</li><li>Advantest (TYO: 6857)</li></ul><h3>Automobiles</h3><ul><li>Toyota Motor (TSE: 7203)</li><li>Sin código</li></ul>'
  assert.deepEqual(nikkeiFromList(html), [
    { symbol: '6758.T', name: 'Sony Group', wikiSector: 'Technology' },
    { symbol: '6857.T', name: 'Advantest', wikiSector: 'Technology' },
    { symbol: '7203.T', name: 'Toyota Motor', wikiSector: 'Automobiles' },
  ])
})

test('solo se actualizan los mercados abiertos o con datos de hace más de una hora', async () => {
  const { marketDue } = await import('../scripts/composicion.mjs')
  const at = iso => new Date(iso)
  const recent = '2026-12-21T09:52:00Z'
  assert.equal(marketDue(byId('es'), at('2026-12-21T10:07:00Z'), recent), true) // lunes, Madrid abierta
  assert.equal(marketDue(byId('us'), at('2026-12-21T10:07:00Z'), recent), false) // Nueva York cerrada, archivo reciente
  assert.equal(marketDue(byId('us'), at('2026-12-21T10:07:00Z'), '2026-12-21T08:52:00Z'), true) // archivo de hace más de una hora
  assert.equal(marketDue(byId('us'), at('2026-12-21T15:07:00Z'), '2026-12-21T14:52:00Z'), true)
  assert.equal(marketDue(byId('jp'), at('2026-12-21T03:07:00Z'), '2026-12-21T02:52:00Z'), true)
  assert.equal(marketDue(byId('jp'), at('2026-12-21T12:07:00Z'), '2026-12-21T11:52:00Z'), false)
  assert.equal(marketDue(byId('es'), at('2026-12-19T10:07:00Z'), '2026-12-19T09:52:00Z'), false) // sábado
  assert.equal(marketDue(byId('es'), at('2026-12-21T10:07:00Z'), null), true)
})
