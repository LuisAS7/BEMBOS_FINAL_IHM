import { useEffect, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { orderSteps } from '../data/locales'
import { money } from '../data/products'
import Modal from './Modal'
import Empty from './Empty'
import AppIcon from './AppIcon'

export default function TrackingModal(){
  const{orders,step,setM,go}=useStore()
  const o=orders[0],[auto,setAuto]=useState(false)
  useEffect(()=>{if(!auto||!o||o.s>=3)return;const i=setInterval(()=>step(1),3500);return()=>clearInterval(i)},[auto,o&&o.s])
  const steps=orderSteps(o)
  const pickup=o?.delivery?.type==='retiro'
  return <Modal t="Sigue tu pedido" x={()=>setM(null)}>
    {!o?<Empty icon="Bike" t="Aún no tienes pedidos en esta sesión." b="Ir al menú" f={()=>go('menu')}/>:<>
      <div className="tracking-head">
        <div><p className="text-xs font-bold text-muted">Código del pedido</p><p className="tracking-head__code">{o.code}</p></div>
        <div className="text-right"><p className="text-xs font-bold text-muted">Total</p><p className="tracking-head__total">{money(o.total)}</p></div>
      </div>
      <p className="tracking-mode"><AppIcon name={pickup?'Store':'Bike'} size={17}/>{pickup?'Retiro en tienda':'Delivery'}{o.delivery?.text?' · '+o.delivery.text:''}</p>
      <p className="tracking-current" role="status">Estado actual: <b>{steps[o.s][1]}</b></p>
      <ol className="tracking-timeline" aria-label="Etapas del pedido">{steps.map(([icon,label],i)=>{
        const state=i<o.s?'done':i===o.s?'current':'pending'
        return <li key={label} className={'tracking-step is-'+state} aria-current={state==='current'?'step':undefined}>
          <span className="tracking-step__marker" aria-hidden="true"><AppIcon name={state==='done'?'Check':icon} size={18}/></span>
          <span className="tracking-step__text"><b>{label}</b><small>{state==='done'?'Completado':state==='current'?'En curso':'Pendiente'}</small></span>
        </li>
      })}</ol>
      <section className="tracking-sim" aria-labelledby="tracking-sim-title">
        <h3 id="tracking-sim-title"><AppIcon name="GraduationCap" size={17}/>Simulación académica</h3>
        <p className="text-xs text-muted">Los estados no reflejan un pedido real ni tiempos de entrega.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="ghost min-h-12" disabled={o.s<=0} onClick={()=>step(-1)}>Retroceder</button>
          <button className="btn min-h-12" disabled={o.s>=3} onClick={()=>step(1)}>Avanzar etapa</button>
        </div>
        <label className="tracking-sim__auto"><input type="checkbox" checked={auto} onChange={()=>setAuto(!auto)}/>Simular en vivo</label>
      </section>
    </>}
  </Modal>
}
