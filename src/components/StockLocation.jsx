import { useStore } from '../context/StoreContext'
import { availabilityLocation, pickupFor, pickupLocations } from '../data/availability'

export default function StockLocation({value,onChange}){
  const {ad:current,setAd,toast,busy}=useStore()
  const ad=onChange?value:current
  const code=ad?.type==='retiro'?(availabilityLocation(ad)?.[0]||''):''
  return <div className="stock-location">
    <label>
      <span className="font-bold">Local de retiro</span>
      <select className="field" value={code} disabled={busy} onChange={event=>{
        const next=pickupFor(event.target.value)
        if(!next)return
        if(onChange){onChange(next);return}
        setAd(next)
        toast('Local de retiro: '+next.local+'. Disponibilidad del carrito actualizada.')
      }}>
        <option value="" disabled>Elegir un local</option>
        {pickupLocations.map(([id,name])=><option key={id} value={id}>{name}</option>)}
      </select>
    </label>
    <p className="text-sm text-muted">{onChange?'El cambio de local se aplicará al guardar.':'Al elegir un local, la modalidad cambia a retiro.'}</p>
  </div>
}
