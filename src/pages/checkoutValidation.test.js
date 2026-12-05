import assert from 'node:assert/strict'
import test from 'node:test'
import { cashPayment, cashSuggestions, formatCardNumber, isValidCardNumber, isValidEmail, isValidExpiry, isValidSecurityCode, toCents } from './checkoutValidation.js'

test('checkout validates email and card digits without accepting malformed values',()=>{
  assert.equal(isValidEmail('cliente@example.com'),true)
  assert.equal(isValidEmail('cliente@'),false)
  assert.equal(isValidCardNumber('4111 1111 1111 1111'),true)
  assert.equal(isValidCardNumber('4111 1111 1111 1112'),false)
  assert.equal(formatCardNumber('4111111111111111'),'4111 1111 1111 1111')
})

test('checkout expiry and security code must be valid at payment time',()=>{
  const now=new Date(2026,10,29)
  assert.equal(isValidExpiry('11/26',now),true)
  assert.equal(isValidExpiry('10/26',now),false)
  assert.equal(isValidExpiry('13/30',now),false)
  assert.equal(isValidSecurityCode('123'),true)
  assert.equal(isValidSecurityCode('12'),false)
})

test('cash amount accepts any two-decimal amount equal to or above the total, using cents',()=>{
  const total=34.16
  assert.deepEqual(cashPayment('34.15',total),{valid:false,error:'El monto debe ser igual o mayor a S/ 34.16.'})
  assert.deepEqual(cashPayment('34.16',total),{valid:true,cents:3416,changeCents:0})
  assert.deepEqual(cashPayment('34.20',total),{valid:true,cents:3420,changeCents:4})
  assert.deepEqual(cashPayment('35',total),{valid:true,cents:3500,changeCents:84})
  assert.deepEqual(cashPayment('40',total),{valid:true,cents:4000,changeCents:584})
  assert.deepEqual(cashPayment('34,20',total),{valid:true,cents:3420,changeCents:4})
  assert.deepEqual(cashPayment('S/ 50.5',total),{valid:true,cents:5050,changeCents:1634})
  for(const bad of ['','  ','-40','abc','34.161','1e3','34..2'])assert.equal(cashPayment(bad,total).valid,false,bad)
  assert.equal(toCents(0.1+0.2),30)
})

test('cash suggestions start at the total and round up to useful bills',()=>{
  assert.deepEqual(cashSuggestions(34.16),[3416,3500,4000,5000])
  assert.deepEqual(cashSuggestions(40),[4000,5000,10000,20000])
})
