import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../context/StoreContext'
import { useVoice } from '../../context/VoiceContext'
import { openLineDraft } from '../../context/quickEdit'
import { availabilityLocation, configurationAvailability, optionUnavailable, productUnavailable } from '../../data/availability'
import { configurationDetails, configurationSteps } from '../../data/productConfiguration'
import { money, P } from '../../data/products'
import Modal from '../Modal'
import StockLocation from '../StockLocation'
import AppIcon from '../AppIcon'
import QuantityControl from '../QuantityControl'

export const quickEditButtonId=key=>'quick-edit-'+encodeURIComponent(key)

export default function QuickEditSheet({lineKey}){
  const store=useStore()
  const line=store.cart.find(item=>item.k===lineKey)
  const product=P.find(item=>item.id===line?.id)
  if(!product)return <Modal t="Edición rápida" presentation="sheet" assistant={false} x={()=>store.setM({t:'cart'})}>
    <p role="alert">El producto ya no está en el carrito.</p>
    <button type="button" className="btn" onClick={()=>store.setM({t:'cart'})}>Volver al carrito</button>
  </Modal>
  return <LineEditor product={product} original={line}/>
}

function LineEditor({product,original}){
  const store=useStore()
  const {handsFree,setHandsFreeMode}=useVoice()
  const [source]=useState(original)
  const [draft,setDraft]=useState(()=>openLineDraft(product,original))
  const [initial]=useState(()=>openLineDraft(product,original))
  const [proposedLocation,setProposedLocation]=useState(null)
  const [discard,setDiscard]=useState(''),[error,setError]=useState('')
  const discardButton=useRef(null),quantityInput=useRef(null),previousFocus=useRef(null)
  const steps=configurationSteps(product)
  const {options,missing,unitPrice}=configurationDetails(product,steps,draft.selection)
  const location=proposedLocation||store.ad
  const issues=configurationAvailability(location,product,draft.selection)
  const soldOut=productUnavailable(location,product.id)
  const validQuantity=Number.isSafeInteger(draft.quantity)&&draft.quantity>=1
  const changeLocation=next=>setProposedLocation(store.ad?.type==='retiro'&&availabilityLocation(store.ad)?.[0]===next.localCode?null:next)
  const dirty=Boolean(proposedLocation)||draft.quantity!==initial.quantity||JSON.stringify(draft.selection)!==JSON.stringify(initial.selection)
  const returnToCart=()=>store.setM({t:'cart',focusKey:original.k})
  // Ruta convencional (T5): abre la edición completa por pasos con la línea original del carrito.
  const openFullEdit=()=>store.startCartEdit(original,product)
  const leave=target=>target==='full'?openFullEdit():returnToCart()
  const requestLeave=target=>{
    if(dirty){
      if(!discard)previousFocus.current=document.activeElement
      setDiscard(target)
    }
    else leave(target)
  }
  const requestClose=()=>requestLeave('cart')
  useEffect(()=>{
    if(discard)discardButton.current?.focus()
    else if(previousFocus.current){
      const target=previousFocus.current
      previousFocus.current=null
      if(target.isConnected&&!target.disabled&&target.getClientRects().length)target.focus()
      else quantityInput.current?.focus()
    }
  },[discard])
  const change=(step,id,checked)=>{
    setError('')
    if(!step.multiple){setDraft(current=>({...current,selection:{...current.selection,[step.key]:id}}));return}
    const selected=draft.selection[step.key]
    if(checked&&selected.length>=step.max){setError('Elige hasta '+step.max+' en '+step.title.toLowerCase()+'.');return}
    setDraft(current=>({...current,selection:{
      ...current.selection,[step.key]:checked?[...selected,id]:selected.filter(value=>value!==id),
    }}))
  }
  const save=event=>{
    event.preventDefault()
    if(!dirty||!validQuantity||issues.length||missing.length)return
    const outcome=store.saveQuickEdit(source,product,draft.selection,draft.quantity,proposedLocation)
    if(!outcome.ok)setError(outcome.error)
  }
  const total=validQuantity?Math.round(unitPrice*100)*draft.quantity/100:null
  const previousTotal=original.u*original.q
  const difference=total===null?0:Math.round((total-previousTotal)*100)/100
  const actions=discard?<div className="quick-edit__discard">
    <p role="status">Tienes cambios sin guardar.</p>
    <button type="button" ref={discardButton} className="ghost" onClick={()=>setDiscard('')}>Seguir editando</button>
    <button type="button" className="btn" onClick={()=>{store.toast('Cambios descartados.');leave(discard)}}>{discard==='full'?'Descartar y abrir edición completa':'Descartar cambios'}</button>
  </div>:<>
    <div role="status" aria-label="Resumen de precios"><dl className="quick-edit__prices">
      <div><dt>Precio por unidad</dt><dd>{money(unitPrice)}</dd></div>
      <div className="quick-edit__previous"><dt>Total anterior</dt><dd>{money(previousTotal)}</dd></div>
      <div className="quick-edit__new"><dt>Nuevo total</dt><dd>{total===null?'—':money(total)}</dd></div>
      {difference!==0&&<div className="quick-edit__difference"><dt>Diferencia</dt><dd>{difference>0?'+':'−'}{money(Math.abs(difference))}</dd></div>}
    </dl></div>
    <div className="quick-edit__buttons">
      <button type="button" className="ghost" onClick={requestClose}>Cancelar</button>
      <button type="submit" form="quick-edit-form" className="btn btn-sun"
        disabled={!dirty||!validQuantity||Boolean(issues.length||missing.length)}>Guardar cambios</button>
    </div>
  </>
  return <Modal t="Edición rápida" presentation="sheet" assistant={false} x={requestClose} actions={actions}>
    <div className="quick-edit__product">
      <img src={product.image} alt="" />
      <div><h3>{product.n}</h3><p className="text-sm text-muted">Precio base {money(product.p)}</p></div>
    </div>
    <button type="button" className="link quick-edit__full" onClick={()=>requestLeave('full')}>
      <AppIcon name="ReceiptText" size={16}/>Abrir edición completa por pasos
    </button>
    {handsFree&&<button type="button" className="ghost" onClick={()=>setHandsFreeMode(false)}>Detener voz</button>}
    {issues.length>0&&<div className="stock-alert" role="status">
      <p><b>Opción no disponible en este local</b></p>
      {issues.map(issue=><p key={issue.label}>{issue.label}{issue.alternatives.length>0&&': elige una alternativa disponible abajo.'}</p>)}
    </div>}
    <StockLocation value={location} onChange={changeLocation}/>
    <form id="quick-edit-form" className="quick-edit__form" onSubmit={save}>
      <div className="quick-edit__quantity"><span aria-hidden="true">Cantidad</span>
        <QuantityControl input inputRef={quantityInput} value={draft.quantity} invalid={!validQuantity}
          onChange={next=>{setError('');setDraft(current=>({...current,quantity:next}))}}/>
      </div>
      {steps.map(step=>{
        const selected=draft.selection[step.key]
        const chosen=step.options.filter(option=>step.multiple?selected.includes(option.id):selected===option.id)
        return <details key={step.key} className="quick-edit__group">
          <summary><span>{step.title}</span><small>{chosen.map(option=>option.label).join(', ')||(step.required?'Por elegir':'Ninguna')}</small></summary>
          <fieldset>
            <legend className="sr-only">{step.title}</legend>
            {step.options.map(option=>{
              const checked=chosen.some(item=>item.id===option.id)
              const blocked=soldOut||optionUnavailable(location,product.id,step.key,option.id)
              return <label key={option.id} className="quick-edit__choice">
                <input type={step.multiple?'checkbox':'radio'} name={step.key} checked={checked}
                  disabled={blocked&&!(step.multiple&&checked)} onChange={event=>change(step,option.id,event.target.checked)}/>
                <span>{option.label} <small>{blocked?'Agotado en este local':option.price?'+'+money(option.price):'Incluido'}</small></span>
              </label>
            })}
          </fieldset>
        </details>
      })}
      <p className="quick-edit__summary">{options.length?options.map(option=>option.label).join(' · '):'Aún no hay opciones seleccionadas.'}</p>
      {error&&<p className="err" role="alert">{error}</p>}
    </form>
  </Modal>
}
