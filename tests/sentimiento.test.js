import test from 'node:test'
import assert from 'node:assert/strict'
import { buildSentiment, normalizeCnn, normalizeCrypto } from '../scripts/sentimiento.mjs'

const cnn = {
  fear_and_greed: { score: 62.4571, rating: 'greed', timestamp: '2026-12-19T21:00:00+00:00', previous_close: 58.2, previous_1_week: 45, previous_1_month: 30.1, previous_1_year: 70 },
  fear_and_greed_historical: { data: [{ x: Date.parse('2026-12-18T12:00:00Z'), y: 55 }, { x: Date.parse('2026-12-18T21:00:00Z'), y: 56 }, { x: Date.parse('2026-12-19T21:00:00Z'), y: 62.45 }] },
  market_volatility_vix: { score: 80, rating: 'extreme greed' },
  put_call_options: { score: 20.12, rating: 'Extreme Fear' },
}

test('normaliza el Fear & Greed de CNN', () => {
  const value = normalizeCnn(cnn)
  assert.equal(value.score, 62.5)
  assert.equal(value.rating, 'greed')
  assert.equal(value.previous.week, 45)
  assert.deepEqual(value.history, [['2026-12-18', 56], ['2026-12-19', 62.5]])
  assert.deepEqual(value.components.map(row => [row.id, row.rating]), [['put_call_options', 'extreme_fear'], ['market_volatility_vix', 'extreme_greed']])
  assert.equal(normalizeCnn({ fear_and_greed: { score: 140 } }), null)
})

test('normaliza el Fear & Greed de cripto', () => {
  const data = Array.from({ length: 40 }, (_, index) => ({ value: String(50 - index), value_classification: 'Neutral', timestamp: String(1766188800 - index * 86400) }))
  const value = normalizeCrypto({ data })
  assert.equal(value.score, 50)
  assert.equal(value.previous.week, 43)
  assert.equal(value.history.at(-1)[1], 50)
  assert.equal(value.history.length, 40)
})

test('si las fuentes fallan, conserva el último dato', async () => {
  const previous = { stocks: { score: 40 }, crypto: { score: 70 } }
  const result = await buildSentiment(previous, { fetchJson: async () => { throw new Error('caída') } })
  assert.equal(result.stocks.score, 40)
  assert.equal(result.stocks.stale, true)
  assert.equal(result.crypto.score, 70)
  assert.ok(result.avisos.length >= 2)
})
