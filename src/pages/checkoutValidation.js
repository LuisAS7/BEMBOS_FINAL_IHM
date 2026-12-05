export function isValidEmail(value){
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export function isValidCardNumber(value){
  const digits=value.replace(/\D/g,'')
  if(digits.length<13||digits.length>19)return false
  let sum=0,doubleDigit=false
  for(let i=digits.length-1;i>=0;i--){
    let digit=Number(digits[i])
    if(doubleDigit){digit*=2;if(digit>9)digit-=9}
    sum+=digit;doubleDigit=!doubleDigit
  }
  return sum%10===0
}

export function isValidExpiry(value,now=new Date()){
  const match=/^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value.trim())
  if(!match)return false
  const month=Number(match[1]),year=2000+Number(match[2])
  return year>now.getFullYear()||(year===now.getFullYear()&&month>=now.getMonth()+1)
}

export function isValidSecurityCode(value){
  return /^\d{3,4}$/.test(value.trim())
}

export function formatCardNumber(value){
  return value.replace(/\D/g,'').slice(0,19).replace(/(.{4})/g,'$1 ').trim()
}

export const toCents=value=>Math.round(Number(value)*100)

const centsLabel=cents=>'S/ '+(cents/100).toFixed(2)

export function parseMoneyToCents(value){
  const clean=String(value??'').trim().replace(/^S\/\s*/i,'').replace(',','.')
  if(!/^\d+(\.\d{1,2})?$/.test(clean))return null
  const[whole,decimals='']=clean.split('.')
  return Number(whole)*100+Number(decimals.padEnd(2,'0'))
}

export function cashPayment(value,total){
  const totalCents=toCents(total)
  if(!String(value??'').trim())return {valid:false,error:'Ingresa el monto con el que pagarás.'}
  const cents=parseMoneyToCents(value)
  if(cents===null)return {valid:false,error:'Ingresa un monto válido, por ejemplo 50 o 34.20.'}
  if(cents<totalCents)return {valid:false,error:`El monto debe ser igual o mayor a ${centsLabel(totalCents)}.`}
  return {valid:true,cents,changeCents:cents-totalCents}
}

export function cashSuggestions(total){
  const totalCents=toCents(total)
  const options=[totalCents,...[100,1000,5000,10000].map(step=>Math.ceil(totalCents/step)*step),5000,10000,20000]
  return [...new Set(options)].filter(cents=>cents>=totalCents).sort((a,b)=>a-b).slice(0,4)
}
