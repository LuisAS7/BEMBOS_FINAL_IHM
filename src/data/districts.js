import { norm } from './products.js'

/**
 * Distritos de Lima con su centro aproximado (latitud, longitud) tomado de OpenStreetMap.
 * Solo sirven para centrar el mapa; no hay geocodificación de direcciones.
 */
export const DISTRICTS=[
  {name:'miraflores',label:'Miraflores',lat:-12.1211,lon:-77.0297},
  {name:'san isidro',label:'San Isidro',lat:-12.0977,lon:-77.0365},
  {name:'barranco',label:'Barranco',lat:-12.1494,lon:-77.0219},
  {name:'surco',label:'Santiago de Surco',lat:-12.1464,lon:-76.9917},
  {name:'san borja',label:'San Borja',lat:-12.1008,lon:-76.9997},
  {name:'la molina',label:'La Molina',lat:-12.0853,lon:-76.9365},
  {name:'jesus maria',label:'Jesús María',lat:-12.0773,lon:-77.049},
  {name:'lince',label:'Lince',lat:-12.0836,lon:-77.0353},
  {name:'pueblo libre',label:'Pueblo Libre',lat:-12.0742,lon:-77.0628},
  {name:'cercado de lima',label:'Cercado de Lima',lat:-12.0464,lon:-77.0428},
  {name:'los olivos',label:'Los Olivos',lat:-11.976,lon:-77.0708},
]

export const districtByName=name=>DISTRICTS.find(item=>item.name===name)||null

/** Detecta un distrito mencionado en un texto (solo para datos antiguos o instrucciones del asistente). */
export function districtFromText(text){
  const value=norm(String(text||''))
  return DISTRICTS.find(item=>value.includes(item.name)||value.includes(norm(item.label)))||null
}

/** Texto de entrega para el resumen. Nunca se vuelve a escribir en el campo de dirección. */
export function deliveryText(address,districtName){
  const street=String(address||'').trim()
  const district=districtByName(districtName)
  if(!district)return street
  if(!street)return district.label
  return norm(street).includes(norm(district.label))?street:`${street}, ${district.label}`
}
