import { useStore } from '../context/StoreContext'
import AppIcon from './AppIcon'

const ICON={success:'CircleCheck',error:'CircleX',warning:'TriangleAlert',info:'Info'}
const LABEL={success:'Éxito',error:'Error',warning:'Advertencia',info:'Información'}

function Toast({item,onClose}){
  return <div className={'app-toast app-toast--'+item.type}>
    <AppIcon name={ICON[item.type]} size={20}/>
    <p className="app-toast__text"><span className="sr-only">{LABEL[item.type]}: </span>{item.x}</p>
    {item.action&&<button type="button" className="app-toast__action" onClick={()=>{onClose(item.id);item.action.run()}}>{item.action.label}</button>}
    <button type="button" className="app-toast__close" aria-label="Cerrar notificación" onClick={()=>onClose(item.id)}><AppIcon name="X" size={18}/></button>
  </div>
}

/** Notificaciones semánticas: éxito e información se anuncian con cortesía; errores y advertencias, de inmediato. */
export default function Toasts(){
  const{toasts,dismissToast}=useStore()
  const urgent=toasts.filter(item=>item.type==='error'||item.type==='warning')
  const polite=toasts.filter(item=>!urgent.includes(item))
  return <div className="app-toasts">
    <div role="status" aria-live="polite" className="app-toasts__region">{polite.map(item=><Toast key={item.id} item={item} onClose={dismissToast}/>)}</div>
    {urgent.length>0&&<div role="alert" className="app-toasts__region">{urgent.map(item=><Toast key={item.id} item={item} onClose={dismissToast}/>)}</div>}
  </div>
}
