import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { pickupFor, pickupLocations } from '../data/availability'
import Modal from './Modal'
import AppIcon from './AppIcon'
import ChoiceRadio from './ChoiceRadio'

export default function AddressModal(){
  const{ad,m,setAd,setM,toast}=useStore()
  const initialLocal=pickupLocations.find(local=>local[1]===(m?.local||ad?.local))||pickupLocations[0]
  const[ty,setTy]=useState(m?.type||ad?.type||'delivery'),[tx,setTx]=useState(ad?.type==='delivery'?ad.text:''),[lc,setLc]=useState(initialLocal[0]),[er,setEr]=useState('')
  const close=()=>setM(m?.returnTo?{t:m.returnTo}:null)
  const save=()=>{
    if(ty==='delivery'){
      if(tx.trim().length<8||!/\d/.test(tx))return setEr('Ingresa una calle y un número. Ejemplo: Calle de prueba 100, Miraflores.')
      setAd({type:'delivery',text:tx.trim()})
    }else setAd(pickupFor(lc))
    toast(ty==='retiro'?'✔ Local de retiro actualizado':'✔ Dirección guardada');close()
  }
  return <Modal t="Elige tu dirección" x={close}>
    <form onSubmit={e=>{e.preventDefault();save()}}>
    <div className="flex flex-wrap gap-2 my-2" role="radiogroup" aria-label="Tipo de despacho">
      <ChoiceRadio name="dispatch-type" checked={ty==='delivery'} onChange={()=>setTy('delivery')} chip><AppIcon name="Bike" size={16}/>Delivery</ChoiceRadio>
      <ChoiceRadio name="dispatch-type" checked={ty==='retiro'} onChange={()=>setTy('retiro')} chip><AppIcon name="Store" size={16}/>Retiro en tienda</ChoiceRadio>
    </div>
    {ty==='delivery'
      ?<><label htmlFor="ad" className="font-bold text-sm">Dirección</label><input id="ad" autoComplete="off" className="field" value={tx} onChange={e=>setTx(e.target.value)} aria-invalid={!!er} aria-describedby="ader"/></>
      :<><label htmlFor="lc" className="font-bold text-sm">Local</label><select id="lc" className="field" value={lc} onChange={e=>setLc(e.target.value)}>{pickupLocations.map(l=><option key={l[0]} value={l[0]}>{l[1]}</option>)}</select><p className="text-sm text-muted mt-2">La disponibilidad de productos depende del local elegido.</p></>}
    <p id="ader" className="err my-2" role="alert">{er&&'⚠ '+er}</p>
    <button className="btn" type="submit">Guardar</button>
    </form>
  </Modal>
}
