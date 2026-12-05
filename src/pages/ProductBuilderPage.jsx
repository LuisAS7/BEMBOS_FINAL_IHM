import { useEffect, useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { useVoice } from '../context/VoiceContext'
import { canNavigateToStep, canOpenProductReview, continueProductStep } from './productFlow'
import { money, norm } from '../data/products'
import {
  configurationDetails, configurationSteps, configuredCartOptions, restoreConfiguration, EXTRAS, SAUCES, usesBundleBuilder,
} from '../data/productConfiguration'
import { configurationAvailability, optionUnavailable, productUnavailable } from '../data/availability'
import AppIcon from '../components/AppIcon'
import ReferenceImage from '../components/ReferenceImage'
import StockLocation from '../components/StockLocation'
import QuantityControl from '../components/QuantityControl'

function voiceStepFor(steps,command,activeStep){
  const s=norm(command)
  let key
  if(/extra/.test(s)&&/queso|tocino|bacon|huevo|papas?/.test(s))key='extras'
  else if(/hamburguesa|burger/.test(s))key='burger'
  else if(/papas?|fritas/.test(s))key='fries'
  else if(/bebida|gaseosa|inca|kola|agua/.test(s))key='drink'
  else if(/salsa|mayonesa|mayo|ketchup|aji|tartara/.test(s))key='sauces'
  else if(/queso|tocino|bacon|huevo/.test(s))key='extras'
  return steps.find(step=>step.key===key)||(/regular|normal|mediana|mediano|grande/.test(s)?steps[activeStep]:null)
}

function voiceOptionFor(step,command){
  const s=norm(command),byId=id=>step.options.find(option=>option.id===id)
  if(step.key==='burger'||step.key==='fries'||step.key==='simple'){
    if(/grande|grandes/.test(s))return byId('large')
    if(/mediana|mediano|medianas|medianos/.test(s))return byId('medium')
    if(/regular|regulares|normal|normales|pequena|pequeno/.test(s))return byId('regular')
  }
  if(step.key==='drink'){
    if(/agua/.test(s))return byId('water')
    if(/inca|kola/.test(s))return byId('zero')
    if(/gaseosa|regular|normal/.test(s))return byId('regular')
  }
  if(step.key==='sauces'){
    if(/mayonesa|mayo/.test(s))return byId('mayo')
    if(/ketchup|catsup/.test(s))return byId('ketchup')
    if(/aji/.test(s))return byId('aji')
    if(/tartara/.test(s))return byId('tartara')
  }
  if(step.key==='extras'){
    if(/queso/.test(s))return byId('cheese')
    if(/tocino|bacon/.test(s))return byId('bacon')
    if(/huevo/.test(s))return byId('egg')
    if(/papas?/.test(s))return byId('fries')
  }
  return step.options.find(option=>s.includes(norm(option.label)))||null
}

function FavoriteToggle({p}){
  const{fav,favs}=useStore()
  const selected=favs.includes(p.id)
  return <button type="button" className={'favorite-button '+(selected?'is-favorite':'')} aria-pressed={selected} aria-label={`${selected?'Quitar de':'Agregar a'} favoritos: ${p.n}`} onClick={()=>fav(p.id)}>
    <AppIcon name="Heart" size={19} fill={selected?'currentColor':'none'}/>
  </button>
}

function ProductHeading({p}){
  return <div className="product-builder__title">
    <h1 id="product-page-title" tabIndex={-1} className="text-2xl font-extrabold outline-none focus-visible:outline">{p.n}</h1>
    <FavoriteToggle p={p}/>
  </div>
}

function ProductStock({issues}){
  return <section className="product-stock" aria-label="Disponibilidad del producto">
    <StockLocation/>
    {issues.length>0&&<p className="stock-alert" role="status">
      Agotado en este local: {issues.map(issue=>issue.label).join(', ')}. Cambia de local o elige una alternativa.
    </p>}
  </section>
}

function ProductBuilder({p}){
  const{add,setM,backFromProduct,cartEditItem,isEditingCartItem,ad}=useStore()
  const{registerProductVoiceHandler}=useVoice()
  const steps=configurationSteps(p)
  const[selection,setSelection]=useState(()=>restoreConfiguration(steps,cartEditItem?.id===p.id?cartEditItem:null)),[activeStep,setActiveStep]=useState(0)
  const[quantity,setQuantity]=useState(cartEditItem?.q||1),[error,setError]=useState(''),[review,setReview]=useState(false),[added,setAdded]=useState(false)
  const[focusSignal,setFocusSignal]=useState(0)
  const focusMode=useRef('panel'),panelRef=useRef(null),inputRefs=useRef({})
  const voiceHandlerRef=useRef(null)
  const editingLine=cartEditItem?.id===p.id?cartEditItem:null
  const dispatchMode=editingLine?.mode!==undefined?editingLine.mode:ad?.type
  const current=steps[activeStep]
  const stock=configurationAvailability(ad,p,selection)
  const soldOut=productUnavailable(ad,p.id)
  const unavailable=(step,option)=>soldOut||optionUnavailable(ad,p.id,step.key,option.id)
  const selectedFor=step=>step.multiple?selection[step.key]:selection[step.key]?[selection[step.key]]:[]
  const optionFor=(step,id)=>step.options.find(option=>option.id===id)
  const countFor=step=>selectedFor(step).length
  const summaryFor=step=>{
    const selected=selectedFor(step).map(id=>optionFor(step,id)).filter(Boolean)
    if(!selected.length)return 'Por elegir'
    return selected.map(option=>`${option.label} (${option.price?`+${money(option.price)}`:'Incluido'})`).join(', ')
  }
  const {unitPrice,options:selectedOptions}=configurationDetails(p,steps,selection)
  const chosen=key=>{const step=steps.find(item=>item.key===key);return optionFor(step,selection[key])}
  const previewBurger=chosen('burger'),previewFries=chosen('fries'),previewDrink=chosen('drink')
  const previewMain=previewBurger||{image:p.image,label:p.n}
  const details=selectedOptions.map(option=>option.label)

  useEffect(()=>{
    setSelection(restoreConfiguration(steps,editingLine))
    setActiveStep(0);setQuantity(editingLine?.q||1);setError('');setReview(false);setAdded(false)
  },[p.id,editingLine?.k])

  useEffect(()=>{
    if(!focusSignal)return
    if(focusMode.current==='choice')inputRefs.current[steps[activeStep].key]?.focus()
    else panelRef.current?.focus()
  },[activeStep,focusSignal])

  useEffect(()=>registerProductVoiceHandler((command,intent)=>voiceHandlerRef.current?.(command,intent)),[registerProductVoiceHandler])

  const focusPanel=()=>{
    focusMode.current='panel'
    setFocusSignal(value=>value+1)
  }
  const focusChoice=()=>{
    focusMode.current='choice'
    setFocusSignal(value=>value+1)
  }
  const goToStep=index=>{
    setReview(false);setError('')
    if(!canNavigateToStep(activeStep,index)){
      setError(`Completa primero el Paso ${activeStep+1}: ${steps[activeStep].title}.`)
      if(steps[activeStep].required&&!countFor(steps[activeStep]))focusChoice()
      else focusPanel()
      return
    }
    setActiveStep(index);focusPanel()
  }
  const continueStep=()=>{
    if(stock.some(issue=>!issue.step||issue.step===current.key)){
      setError('Elige una opción disponible o cambia el local de retiro.');return
    }
    const result=continueProductStep(activeStep,steps.length,current.required,countFor(current))
    if(result.type==='invalid'){
      setError(`Selecciona una opción obligatoria en ${current.title.toLowerCase()} para continuar.`)
      focusChoice()
      return
    }
    setError('')
    if(result.type==='review'){setReview(true);focusPanel();return}
    setActiveStep(result.nextStep);focusPanel()
  }
  const previousStep=()=>{
    if(review){setReview(false);setAdded(false);focusPanel();return}
    if(activeStep>0){setActiveStep(index=>index-1);setError('');focusPanel()}
  }
  const choose=(step,option,checked)=>{
    setError('');setAdded(false)
    if(!step.multiple){setSelection(value=>({...value,[step.key]:option.id}));return}
    const currentSelection=selection[step.key]
    if(currentSelection.includes(option.id)){
      setSelection(value=>({...value,[step.key]:value[step.key].filter(id=>id!==option.id)}))
      return
    }
    if(currentSelection.length>=step.max){
      setError(`Puedes elegir hasta ${step.max} opciones en ${step.title.toLowerCase()}.`)
      return
    }
    setSelection(value=>({...value,[step.key]:[...value[step.key],option.id]}))
  }
  const addProduct=({voice=false}={})=>{
    if(stock.length){setError('Resuelve las opciones agotadas antes de guardar.');return false}
    const missing=steps.find(step=>step.required&&!countFor(step))
    if(missing){
      setReview(false);setActiveStep(steps.indexOf(missing))
      setError(`Selecciona una opción obligatoria en ${missing.title.toLowerCase()}.`)
      focusChoice()
      return false
    }
    const configured=configuredCartOptions(p,steps,selection,quantity)
    if(!configured){setError('Revisa las opciones y la cantidad.');return false}
    const saved=add(p,{
      ...configured,
      mode:dispatchMode??null,
      address:editingLine?.address!==undefined?editingLine.address:ad
    },{notify:false})
    if(!saved){
      setError('No se pudo guardar la configuración. El producto puede haber sido quitado del carrito; vuelve al carrito e inténtalo otra vez.')
      return false
    }
    setAdded(true)
    if(!isEditingCartItem&&!voice)setM({t:'added',item:{name:p.n,image:p.image,details,quantity,total:unitPrice*quantity}})
    return true
  }
  voiceHandlerRef.current=(command,intent)=>{
    const s=norm(command),success=message=>({message}),error=message=>({message,error:true})
    const missing=steps.find(step=>step.required&&!countFor(step))
    const goToMissing=step=>{
      const target=steps.indexOf(step)
      setReview(false);setActiveStep(target)
      setError(`Elige una opción obligatoria en ${step.title.toLowerCase()} para continuar.`)
      focusChoice()
    }

    if(/^(siguiente|paso siguiente|continuar|avanzar)/.test(s)){
      if(stock.some(issue=>!issue.step||issue.step===current.key))return error('Elige una opción disponible o cambia el local.')
      const result=continueProductStep(activeStep,steps.length,current.required,countFor(current))
      if(result.type==='invalid'){
        setError(`Selecciona una opción obligatoria en ${current.title.toLowerCase()}.`)
        focusChoice()
        return error(`Primero elige una opción para ${current.title.toLowerCase()}. Di “opciones de ${current.title.toLowerCase()}” para escucharlas.`)
      }
      if(result.type==='review'){
        setReview(true);setError('');focusPanel()
        return success('Llegaste al resumen final. Revisa tus selecciones y di “confirmar agregar al carrito” para continuar.')
      }
      setActiveStep(result.nextStep);setError('');focusPanel()
      return success(`Paso ${result.nextStep+1}: ${steps[result.nextStep].title}. Di “opciones de ${steps[result.nextStep].title.toLowerCase()}” para escuchar las opciones.`)
    }

    if(/^(anterior|paso anterior|volver un paso)/.test(s)){
      if(review){setReview(false);setAdded(false);focusPanel();return success('Volviste a editar tu combo.')}
      if(activeStep===0)return error('Ya estás en el primer paso: hamburguesa.')
      setActiveStep(activeStep-1);setError('');focusPanel()
      return success(`Paso ${activeStep}: ${steps[activeStep-1].title}.`)
    }

    if(/resumen|revisar|finalizar|terminar/.test(s)&&!/agregar/.test(s)){
      if(!canOpenProductReview(activeStep,steps.length)){
        return error(`Avancemos en orden. Completa o confirma el Paso ${activeStep+1}: ${current.title}. Después di “siguiente paso”.`)
      }
      if(missing){goToMissing(missing);return error(`Antes del resumen, elige una opción obligatoria en ${missing.title.toLowerCase()}.`)}
      setReview(true);setError('');focusPanel()
      return success(`Resumen listo. ${steps.map(step=>`${step.title}: ${summaryFor(step)}`).join('. ')}. Total por unidad: ${money(unitPrice)}. Di “confirmar agregar al carrito” para agregarlo.`)
    }

    if(intent?.id==='customization.add'){
      if(missing){goToMissing(missing);return error(`Para agregarlo, primero elige una opción obligatoria en ${missing.title.toLowerCase()}.`)}
      if(!review){
        if(!canOpenProductReview(activeStep,steps.length)){
          return error(`Para confirmar, completa primero los pasos en orden. Continúa con el Paso ${activeStep+1}: ${current.title}.`)
        }
        setReview(true);setError('');focusPanel()
        return success(`Tu combo está listo. El total por ${quantity===1?'unidad':'las '+quantity+' unidades'} es ${money(unitPrice*quantity)}. Revisa el resumen y di “confirmar agregar al carrito”.`)
      }
      if(added)return success('Este producto ya está en el carrito.')
      return addProduct({voice:true})
        ?success(`${p.n} agregado al carrito por ${money(unitPrice*quantity)}.`)
        :error('No se pudo agregar el producto. Revisa las opciones obligatorias.')
    }

    const askingOptions=/opciones|repite|que puedo elegir|lista/.test(s)
    const targetStep=voiceStepFor(steps,command,activeStep)||(askingOptions?current:null)
    if(askingOptions&&targetStep){
      const options=targetStep.options.map(option=>option.label+', '+(unavailable(targetStep,option)
        ?'agotada en este local':option.price?'adicional '+money(option.price):'incluida')).join('; ')
      return success(`Opciones de ${targetStep.title}: ${options}.`)
    }
    if(!targetStep)return null

    const option=voiceOptionFor(targetStep,command)
    if(!option){
      if(/hamburguesa|burger|papa|papas|bebida|gaseosa|salsa|mayonesa|ketchup|aji|tartara|extra|queso|tocino|huevo/.test(s)){
        return error(`No identifiqué esa opción de ${targetStep.title.toLowerCase()}. Di “opciones de ${targetStep.title.toLowerCase()}” para escucharlas.`)
      }
      return null
    }

    if(unavailable(targetStep,option)&&intent?.id!=='customization.remove')return error(option.label+' está agotada en este local.')
    const targetIndex=steps.indexOf(targetStep)
    if(!canNavigateToStep(activeStep,targetIndex)){
      return error(`Completemos primero el Paso ${activeStep+1}: ${current.title}. Di “siguiente paso” cuando estés listo.`)
    }
    const missingEarlier=steps.slice(0,targetIndex).find(step=>step.required&&!countFor(step))
    if(missingEarlier){
      goToMissing(missingEarlier)
      return error(`Completemos primero ${missingEarlier.title.toLowerCase()}. Di “opciones de ${missingEarlier.title.toLowerCase()}” para escucharlas.`)
    }

    const selected=selectedFor(targetStep)
    const remove=intent?.id==='customization.remove'
    if(targetStep.multiple&&remove){
      if(!selected.includes(option.id))return success(`${option.label} no estaba seleccionado.`)
      choose(targetStep,option,true);setActiveStep(targetIndex);setReview(false);focusPanel()
      return success(`${option.label} quitado. Puedes elegir hasta ${targetStep.max} opciones en ${targetStep.title.toLowerCase()}.`)
    }
    if(targetStep.multiple&&selected.includes(option.id))return success(`${option.label} ya está seleccionado.`)
    if(targetStep.multiple&&selected.length>=targetStep.max){
      const message=`Puedes elegir hasta ${targetStep.max} opciones en ${targetStep.title.toLowerCase()}.`
      setError(message);setActiveStep(targetIndex);focusPanel()
      return error(message)
    }

    choose(targetStep,option,true);setReview(false);setError('')
    const nextStep=targetStep.multiple?null:steps[targetIndex+1]
    if(nextStep){setActiveStep(targetIndex+1);focusPanel()}
    else{setActiveStep(targetIndex);focusPanel()}
    const price=option.price?`con un adicional de ${money(option.price)}`:'incluida'
    const nextHint=nextStep
      ?` Ahora puedes personalizar ${nextStep.title.toLowerCase()}; di “opciones de ${nextStep.title.toLowerCase()}”.`
      :targetStep.multiple
        ?` Puedes elegir otra opción o decir “revisar resumen”.`
        :` Di “revisar resumen” cuando termines.`
    return success(`${option.label} ${price}. La vista previa y el subtotal se actualizaron.${nextHint}`)
  }
  const back=()=>backFromProduct()

  return <div className="max-w-7xl mx-auto p-4" onKeyDown={event=>{if(event.key==='Escape'&&isEditingCartItem){event.preventDefault();back()}}}>
    <nav aria-label="Migas de pan" className="mb-3 flex flex-wrap items-center gap-2 text-sm">
      <button type="button" className="link inline-flex items-center gap-1" onClick={back}><AppIcon name="ChevronLeft" size={16}/>{isEditingCartItem?'Cancelar edición':'Volver'}</button>
      <span aria-hidden="true">›</span><span>Menú</span><span aria-hidden="true">›</span><span aria-current="page">{p.n}</span>
    </nav>
    <ProductHeading p={p}/>
    <ProductStock issues={stock}/>
    <div className="combo-builder">
      <aside className="combo-builder__visual" aria-label="Vista previa del combo">
        <div className="combo-preview" role="group" aria-label={`Vista previa actualizada: ${details.join(', ')||p.n}`} data-speech-read={`Vista previa de ${p.n}. ${details.join(', ')||'Aún no has personalizado el combo'}. Precio ${money(unitPrice)} por unidad.`}>
          <ReferenceImage src={previewMain.image} alt={`Vista referencial de ${previewMain.label}`} label={previewMain.label} className="combo-preview__main"/>
          <ReferenceImage src={previewFries?.image||'/products/fries.jpg'} alt={`Vista referencial de ${previewFries?.label||'papas regulares'}`} label={previewFries?.label||'Papas'} className="combo-preview__side"/>
          <ReferenceImage src={previewDrink?.image||'/products/drink-regular.jpg'} alt={previewDrink?.imageAlt||`Fotografía referencial de ${previewDrink?.label||'una bebida'}`} label={previewDrink?.label||'Bebida'} className="combo-preview__side"/>
          {selectedOptions.filter(option=>SAUCES.some(sauce=>sauce.id===option.id)||EXTRAS.some(extra=>extra.id===option.id)).length>0&&
            <div className="combo-preview__extras" role="group" aria-label="Salsas y extras seleccionados">
              {selectedOptions.filter(option=>SAUCES.some(sauce=>sauce.id===option.id)||EXTRAS.some(extra=>extra.id===option.id)).map(option=><ReferenceImage key={option.id} src={option.image} alt={`Seleccionado: ${option.label}`} label={option.label}/>)}
            </div>}
        </div>
        <div className="rounded-xl border border-line bg-card p-3">
          <p className="font-extrabold">{p.n}</p>
          <p className="text-sm text-muted">{p.d}</p>
          <p className="mt-2 text-2xl font-black text-brand" aria-live="polite" data-speech-read={`Precio actual ${money(unitPrice)} por unidad.`}>{money(unitPrice)} <span className="text-sm font-bold text-muted">por unidad</span></p>
        </div>
        <section className="combo-summary" aria-labelledby="combo-summary-title">
          <h2 id="combo-summary-title" className="font-extrabold">Tu combo hasta ahora</h2>
          <ul className="combo-summary__list">
            {steps.map((step,index)=>{
              const label=step.key==='drink'?'Bebida':step.title
              const value=summaryFor(step)
              return <li key={step.key}>
                <button type="button" className="combo-summary__item" disabled={index>activeStep} onClick={()=>goToStep(index)} data-speech-read={`${label}: ${value}. ${index>activeStep?'Completa primero los pasos anteriores.':'Ir a editar '+step.title+'.'}`}>
                  <span className="combo-summary__category">{label}</span>
                  <span className="combo-summary__value">{value}</span>
                  <AppIcon name="ChevronRight" size={15}/>
                </button>
              </li>
            })}
          </ul>
          <p className="combo-summary__subtotal" aria-live="polite" data-speech-read={`Subtotal actualizado: ${money(unitPrice)} por unidad.`}>
            <span>Subtotal del combo</span><strong>{money(unitPrice)} <span className="text-xs font-semibold text-muted">por unidad</span></strong>
          </p>
        </section>
      </aside>

      <div className="min-w-0">
          <nav className="stepper" aria-label="Pasos para personalizar el producto">
            {steps.map((step,index)=>{
              const count=countFor(step),summary=selectedFor(step).map(id=>optionFor(step,id)?.label).filter(Boolean).join(', ')
              const complete=review||index<activeStep
              const active=!review&&index===activeStep
              const status=active?'Paso actual':complete?'Completado':'Pendiente'
              return <div key={step.key} className={'stepper__item '+(complete?'is-complete ':'')+(active?'is-active':'')}>
                <button type="button" className="stepper__button" disabled={index>activeStep} aria-current={active?'step':undefined} onClick={()=>goToStep(index)} data-speech-read={`Paso ${index+1}: ${step.title}. ${step.required?'Obligatorio':'Opcional'}. ${status}. Selección ${count} de ${step.max}.${summary?' Seleccionado: '+summary:''}`}>
                  <span className="stepper__node">{complete?<AppIcon name="Check" size={15}/>:index+1}</span>
                  <span className="stepper__title">{step.title}</span>
                  {complete&&<span className="sr-only">Completado</span>}
                </button>
                {index<steps.length-1&&<span className={'stepper__connector '+(complete?'is-complete':'')} aria-hidden="true"/>}
              </div>
            })}
          </nav>
          <p className="border-b border-line py-2 text-sm text-muted" role="status" aria-live="polite" data-speech-read={`Paso ${activeStep+1} de ${steps.length}. ${current.title}. ${current.required?'Obligatorio':'Opcional'}. Precio actual ${money(unitPrice)} por unidad.`}>Paso {activeStep+1} de {steps.length}</p>

          {!review?<section ref={panelRef} tabIndex={-1} aria-labelledby="product-step-title" className="outline-none py-3">
            <div className="product-step__heading">
              <div>
                <h2 id="product-step-title" className="text-xl font-extrabold">{activeStep+1}. {current.title}</h2>
                <p className="product-step__instruction"><span className={current.required?'required-badge':'product-step__optional'}>{current.required?'Obligatorio':'Opcional'}</span>{current.required?'Elige una opción para continuar.':'Puedes elegir hasta '+current.max+' opciones o continuar sin agregar.'}</p>
              </div>
              <p id={`step-count-${current.key}`} className="product-step__count" role="status" aria-live="polite" data-speech-read={`Selección ${countFor(current)} de ${current.max}. ${current.required?'Obligatorio':'Opcional'}.`}>
                Selección {countFor(current)}/{current.max}
              </p>
            </div>
            <fieldset className="mt-3" aria-describedby={`step-help-${current.key} step-count-${current.key}`}>
              <legend className="sr-only">{current.title} · {current.required?'Obligatorio':'Opcional'}</legend>
              <p id={`step-help-${current.key}`} className="sr-only">{current.multiple?`Puedes marcar hasta ${current.max} opciones.`:'Selecciona una opción.'}</p>
              <div className="grid gap-2">
                {current.options.map((option,index)=>{
                  const checked=current.multiple?selection[current.key].includes(option.id):selection[current.key]===option.id
                  const blocked=unavailable(current,option)
                  const inputType=current.multiple?'checkbox':'radio',inputId=`choice-${p.id}-${current.key}-${option.id}`
                  return <div key={option.id} className={'choice-card '+(checked?'is-selected':'')} data-speech-read={`${option.label}. ${option.price?`Adicional ${money(option.price)}.`:'Incluido.'} ${checked?'Seleccionado.':'No seleccionado.'}`}>
                    <input id={inputId} ref={index===0?element=>{inputRefs.current[current.key]=element}:undefined} type={inputType} name={`choice-${p.id}-${current.key}`} value={option.id} checked={checked} disabled={blocked&&!(current.multiple&&checked)} required={!current.multiple&&current.required&&index===0} aria-describedby={index===0?`step-help-${current.key} step-count-${current.key}`:undefined} onChange={event=>choose(current,option,event.target.checked)}/>
                    <label htmlFor={inputId} className="choice-card__option">
                      <ReferenceImage src={option.image} alt={option.imageAlt||`Fotografía referencial de ${option.label}`} label={option.label}/>
                      <span className="min-w-0"><span className="block font-bold">{option.label}</span><span className="text-sm text-muted">{option.price?`+${money(option.price)}`:'Incluido'}</span></span>
                    </label>
                    <span className="choice-card__state">
                      {blocked?'Agotado en este local':checked?<><AppIcon name="CircleCheck" size={18}/><span>Seleccionado</span></>:'Seleccionar'}
                    </span>
                  </div>
                })}
              </div>
            </fieldset>
            {error&&<p className="err mt-2" role="alert" aria-live="assertive">{error}</p>}
            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <button type="button" className="ghost inline-flex items-center gap-1" onClick={previousStep} disabled={activeStep===0}><AppIcon name="ChevronLeft" size={16}/>Anterior</button>
              <button type="button" className="btn btn-sun inline-flex items-center gap-1" onClick={continueStep}>{activeStep===steps.length-1?'Revisar resumen':'Siguiente paso'}<AppIcon name="ChevronRight" size={16}/></button>
            </div>
          </section>:<section ref={panelRef} tabIndex={-1} aria-labelledby="product-review-title" className="outline-none py-3">
            <h2 id="product-review-title" className="text-xl font-extrabold">Confirma tu personalización antes de agregar</h2>
            <p className="text-sm text-muted">Revisa las cinco etapas completadas y el precio. Usa el stepper o los botones «Editar» para cambiar una selección.</p>
            {isEditingCartItem&&<p className="text-sm font-bold text-brand mt-2">Estás editando un artículo existente; al guardar se actualizará en el carrito.</p>}
            {dispatchMode&&<p className="text-sm text-muted mt-1">Modalidad guardada: {dispatchMode==='delivery'?'Delivery':'Retiro en tienda'}</p>}
            <ul className="review-list mt-3" aria-label="Resumen de personalización">
              {steps.map(step=>{
                const value=selectedFor(step).map(id=>optionFor(step,id)?.label).filter(Boolean).join(', ')||'Sin selección'
                return <li key={step.key}><span><b>{step.title}</b><br/><span className="text-sm text-muted">{value}</span></span><button type="button" className="link text-brand" onClick={()=>goToStep(steps.indexOf(step))}>Editar</button></li>
              })}
            </ul>
            <div className="my-3 flex flex-wrap items-center gap-3">
              <span className="font-bold" aria-hidden="true">Cantidad</span>
              <QuantityControl value={quantity} onChange={next=>{setQuantity(next);setAdded(false)}}/>
            </div>
            <p className="font-extrabold">Total: {money(unitPrice*quantity)}</p>
            {error&&<p className="err mt-2" role="alert" aria-live="assertive">{error}</p>}
            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <button type="button" className="ghost" onClick={()=>{setReview(false);setAdded(false);focusPanel()}}>Volver a editar pasos</button>
              <button type="button" className="btn btn-sun" onClick={()=>addProduct()} disabled={added||stock.length>0}>{added?(isEditingCartItem?'Cambios guardados':'Agregado al carrito'):(isEditingCartItem?'Guardar cambios · ':'Agregar ')+money(unitPrice*quantity)}</button>
            </div>
            {added&&!isEditingCartItem&&<div className="mt-3 flex flex-wrap items-center justify-end gap-2">
              <button type="button" className="ghost" onClick={back}>Seguir comprando</button>
              <button type="button" className="btn" onClick={()=>setM({t:'cart'})}>Ver carrito</button>
            </div>}
          </section>}
      </div>
    </div>
  </div>
}

function SimpleProductPage({p}){
  const{add,backFromProduct,cartEditItem,isEditingCartItem,ad,setM}=useStore()
  const{registerProductVoiceHandler}=useVoice()
  const steps=configurationSteps(p),options=steps[0].options
  const voiceStep={key:p.id==='x1'?'fries':p.id==='x2'?'drink':p.c==='hamb'?'burger':'simple',options}
  const editingLine=cartEditItem?.id===p.id?cartEditItem:null
  const[selected,setSelected]=useState(()=>restoreConfiguration(steps,editingLine).simple),[quantity,setQuantity]=useState(editingLine?.q||1),[error,setError]=useState(''),[added,setAdded]=useState(false)
  const firstOption=useRef(null),voiceHandlerRef=useRef(null)
  const active=options.find(option=>option.id===selected)
  const {unitPrice:total}=configurationDetails(p,steps,{simple:selected})
  const stock=configurationAvailability(ad,p,{simple:selected})
  const unavailable=option=>productUnavailable(ad,p.id)||optionUnavailable(ad,p.id,'simple',option.id)
  const dispatchMode=editingLine?.mode!==undefined?editingLine.mode:ad?.type
  useEffect(()=>{
    setSelected(restoreConfiguration(steps,editingLine).simple);setQuantity(editingLine?.q||1);setError('');setAdded(false)
  },[p.id,editingLine?.k])
  const addProduct=({voice=false}={})=>{
    if(!active){setError('Selecciona una opción obligatoria antes de agregar.');firstOption.current?.focus();return false}
    if(stock.length){setError('Cambia de local o elige una opción disponible.');return false}
    const configured=configuredCartOptions(p,steps,{simple:selected},quantity)
    if(!configured){setError('Revisa la cantidad.');return false}
    const saved=add(p,{
      ...configured,
      mode:dispatchMode??null,
      address:editingLine?.address!==undefined?editingLine.address:ad
    },{notify:voice?false:{action:{label:'Ver carrito',run:()=>setM({t:'cart'})}}})
    if(!saved){setError('No se pudo guardar la configuración. El producto puede haber sido quitado del carrito; vuelve al carrito e inténtalo otra vez.');return false}
    setAdded(true);setError('')
    return true
  }
  useEffect(()=>registerProductVoiceHandler((command,intent)=>voiceHandlerRef.current?.(command,intent)),[registerProductVoiceHandler])
  voiceHandlerRef.current=(command,intent)=>{
    const s=norm(command),success=message=>({message}),error=message=>({message,error:true})
    if(/opciones|repite|que puedo elegir|lista/.test(s)){
      const labels=options.map(option=>option.label+', '+(unavailable(option)
        ?'agotada en este local':option.price?'adicional '+money(option.price):'incluida'))
      return success('Opciones de '+p.n+': '+labels.join('; ')+'.')
    }
    if(intent?.id==='customization.add'){
      if(added)return success('Este producto ya está en el carrito.')
      return addProduct({voice:true})
        ?success(`${p.n} ${isEditingCartItem?'actualizado en':'agregado al'} carrito por ${money(total*quantity)}.`)
        :error('Selecciona una opción obligatoria antes de agregar. Di “opciones” para escucharlas.')
    }
    const option=voiceOptionFor(voiceStep,command)
    if(!option)return null
    if(unavailable(option))return error(option.label+' está agotada en este local.')
    setSelected(option.id);setError('');setAdded(false)
    return success(`${option.label} seleccionada ${option.price?`con un adicional de ${money(option.price)}`:'incluida'}. La vista previa y el precio se actualizaron. Di “agregar al carrito” para continuar.`)
  }
  return <div className="max-w-7xl mx-auto p-4" onKeyDown={event=>{if(event.key==='Escape'&&isEditingCartItem){event.preventDefault();backFromProduct()}}}>
    <nav aria-label="Migas de pan" className="mb-3 flex items-center gap-2 text-sm">
      <button type="button" className="link inline-flex items-center gap-1" onClick={backFromProduct}><AppIcon name="ChevronLeft" size={16}/>{isEditingCartItem?'Cancelar edición':'Volver'}</button>
      <span aria-hidden="true">›</span><span>Menú</span><span aria-hidden="true">›</span><span aria-current="page">{p.n}</span>
    </nav>
    <ProductHeading p={p}/>
    <ProductStock issues={stock}/>
    <div className="simple-product">
      <section aria-label={`Imagen referencial de ${p.n}`} className="rounded-2xl border border-line bg-card p-3">
        <ReferenceImage src={active?.image||p.image} alt={`Imagen referencial de ${active?.label||p.n}`} label={active?.label||p.n} className="simple-product__image"/>
        <h2 className="mt-3 text-xl font-extrabold">{p.n}</h2>
        <p className="text-sm text-muted">{p.d}</p>
        <p className="mt-2 text-2xl font-black text-brand" aria-live="polite">{money(total)}</p>
      </section>
      <section aria-labelledby="simple-options-title" className="rounded-2xl border border-line bg-card p-4">
        <h2 id="simple-options-title" className="text-xl font-extrabold">Elige una opción <span className="required-badge">Obligatorio</span></h2>
        <p className="text-sm text-muted mt-1">Cada opción incluye una imagen referencial y su precio adicional.</p>
        <fieldset className="mt-3" aria-describedby="simple-choice-status">
          <legend className="sr-only">Opciones de {p.n}</legend>
          <div className="grid gap-2">
            {options.map((option,index)=><label key={option.id} className={'choice-option '+(selected===option.id?'is-selected':'')}>
              <input ref={index===0?firstOption:null} type="radio" name={`simple-${p.id}`} required checked={selected===option.id} disabled={unavailable(option)} onChange={()=>{setSelected(option.id);setError('');setAdded(false)}}/>
              <ReferenceImage src={option.image} alt={option.imageAlt||`Fotografía referencial de ${option.label}`} label={option.label} className="simple-product__option-image"/>
              <span className="flex-1"><span className="block font-bold">{option.label}</span><span className="text-sm text-muted">{option.price?`+${money(option.price)}`:'Incluido'}</span></span>
              {unavailable(option)?<span>Agotado en este local</span>:selected===option.id?<span className="inline-flex items-center gap-1 font-bold"><AppIcon name="CircleCheck" size={17}/>Seleccionado</span>:<span>Seleccionar</span>}
            </label>)}
          </div>
          <p id="simple-choice-status" className="mt-2 text-sm" role={error?'alert':'status'} aria-live={error?'assertive':'polite'}>
            {error|| (active?`Opción seleccionada: ${active.label}.`:'Selecciona 1 opción obligatoria.')}
          </p>
        </fieldset>
        <div className="my-4 flex flex-wrap items-center gap-3">
          <span className="font-bold" aria-hidden="true">Cantidad</span>
          <QuantityControl value={quantity} onChange={next=>{setQuantity(next);setAdded(false)}}/>
        </div>
        {dispatchMode&&<p className="text-sm text-muted">Modalidad guardada: {dispatchMode==='delivery'?'Delivery':'Retiro en tienda'}</p>}
        <button type="button" className="btn btn-sun mt-4 w-full" onClick={()=>addProduct()} disabled={added||stock.length>0}>{added?(isEditingCartItem?'Cambios guardados':'Agregado al carrito'):(isEditingCartItem?'Guardar cambios · ':'Agregar al carrito · ')+money(total*quantity)}</button>
        {added&&!isEditingCartItem&&<button type="button" className="ghost mt-3 w-full" onClick={backFromProduct}>Seguir comprando</button>}
        {isEditingCartItem&&<button type="button" className="ghost mt-3 w-full" onClick={backFromProduct}>Cancelar edición</button>}
      </section>
    </div>
  </div>
}

export default function ProductBuilderPage(){
  const{product,go,cartEditItem}=useStore()
  if(!product)return <div className="mx-auto max-w-4xl p-4" role="alert"><p>No hay un producto seleccionado.</p><button className="btn mt-2" onClick={()=>go('menu')}>Volver al menú</button></div>
  const builder=usesBundleBuilder(product)
  const key=product.id+':'+(cartEditItem?.k||'new')
  return builder?<ProductBuilder key={key} p={product}/>:<SimpleProductPage key={key} p={product}/>
}
