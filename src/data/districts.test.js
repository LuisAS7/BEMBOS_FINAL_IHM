import assert from 'node:assert/strict'
import test from 'node:test'
import { DISTRICTS, deliveryText, districtByName, districtFromText } from './districts.js'

test('cambiar de distrito no concatena distritos en la dirección', () => {
  const address = 'Calle de prueba 100'
  const texts = ['miraflores', 'la molina', 'los olivos', 'miraflores'].map(name => deliveryText(address, name))
  assert.deepEqual(texts, [
    'Calle de prueba 100, Miraflores',
    'Calle de prueba 100, La Molina',
    'Calle de prueba 100, Los Olivos',
    'Calle de prueba 100, Miraflores',
  ])
  assert.equal(deliveryText('Av. Larco 300, Miraflores', 'miraflores'), 'Av. Larco 300, Miraflores')
  assert.equal(deliveryText('', 'barranco'), 'Barranco')
  assert.equal(deliveryText('Calle 1', ''), 'Calle 1')
})

test('los distritos tienen coordenadas de Lima y se detectan en textos antiguos', () => {
  for (const district of DISTRICTS) {
    assert.ok(district.lat < -11.9 && district.lat > -12.2, district.label)
    assert.ok(district.lon < -76.9 && district.lon > -77.1, district.label)
  }
  assert.equal(districtFromText('Calle de prueba 100, Jesus Maria').name, 'jesus maria')
  assert.equal(districtFromText('Sin distrito'), null)
  assert.equal(districtByName('surco').label, 'Santiago de Surco')
})
