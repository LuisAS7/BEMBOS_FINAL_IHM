import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../context/StoreContext'
import { useA11y } from '../context/A11yContext'
import { useVoice } from '../context/VoiceContext'
import AppIcon from './AppIcon'
import AssistantDraft from './AssistantDraft'

const BASE_ACTIONS=[
  ['Inicio','House'],['Menú','UtensilsCrossed'],['Promos','BadgePercent'],
  ['Locales','MapPin'],['Abrir carrito','ShoppingCart'],['Sigue mi pedido','Bike']
]

export default function VoiceAssistant({inDialog=false,dedicated=false,readerTools=true,launcherSlot,slotted=false}){
  const store=useStore(),{a,setA,reading}=useA11y()
  const{vst,fb,history,run,lastTranscript,draft,draftPaused,draftStockIssues,handsFree,setHandsFreeMode,ambiguity,chooseAmbiguousProduct,pauseVoicePlayback,stopVoicePlayback,assistantOpen,setAssistantOpen}=useVoice()
  const[command,setCommand]=useState('')
  const commandField=useRef(null),launcher=useRef(null),focusAfterToggle=useRef(false)
  useEffect(()=>{
    if(!focusAfterToggle.current)return
    focusAfterToggle.current=false
    const outside=[document.getElementById('mobile-accessibility'),document.getElementById('open-accessibility')].find(element=>element?.getClientRects().length)
    const target=assistantOpen?commandField.current:launcher.current||outside
    target?.focus()
  },[assistantOpen])
  const togglePanel=open=>{
    focusAfterToggle.current=true
    setAssistantOpen(open)
  }
  const isCustomizing=store.view==='product'&&store.product
  const actions=store.view==='checkout'
    ?[['Siguiente paso','ChevronRight'],['Paso anterior','ChevronLeft'],['Tarjeta','CreditCard'],['Pagar con Yape','Wallet'],['Pago efectivo','Banknote']]
    :isCustomizing
      ?[['Opciones de hamburguesa','Sandwich'],['Opciones de papas','ShoppingBasket'],['Siguiente paso','ChevronRight'],['Revisar resumen','ReceiptText'],['Agregar al carrito','ShoppingCart']]
      :store.m?.t==='cart'
        ?[['Aplicar cupón BEMBOS10','TicketPercent'],['Ver resumen del carrito','ShoppingCart'],['Ir a pagar','CreditCard']]
        :BASE_ACTIONS
  const submit=event=>{
    event.preventDefault()
    if(!command.trim())return
    run(command);setCommand('')
  }
  const sendDraftCommand=text=>{
    run(text)
    commandField.current?.focus({preventScroll:true})
  }
  const editTranscript=()=>{
    setCommand(lastTranscript)
    commandField.current?.focus()
  }
  const toggleListening=()=>{
    const enabled=!handsFree
    const started=setHandsFreeMode(enabled)
    if(enabled&&started)setA(current=>({...current,hoverRead:true}))
  }
  const chooseRate=event=>setA(current=>({...current,speechRate:Number(event.target.value)}))
  const stateLabel={
    idle:'Listo. Escribe una instrucción o activa la voz.',
    listening:'Escuchando… Puedes hablar o escribir.',
    processing:'Procesando la instrucción…',
    done:'Acción ejecutada.',
    'error:unsupported':'El navegador no admite voz. Usa el campo de texto.',
    'error:insecure':'La voz requiere HTTPS o localhost. Usa el campo de texto.'
  }
  const status=stateLabel[vst]|| (vst.startsWith('error')?'No se pudo completar la acción. Escribe tu instrucción o usa una acción rápida.':stateLabel.idle)
  const liveStatus=handsFree
    ?vst==='processing'?'Conectando con el micrófono…'
      :vst==='listening'?'Te estoy escuchando. Habla cuando quieras.'
        :fb||'Escucha continua activa.'
    :fb||status

  if(!assistantOpen){
    if(!inDialog)return null
    // En los diálogos el acceso es un icono junto al título; en el panel de accesibilidad, un botón con texto.
    if(slotted)return launcherSlot&&createPortal(<button ref={launcher} type="button" className="dialog-assistant-launcher" aria-label="Escribir al asistente" title="Escribir al asistente" onClick={()=>togglePanel(true)}>
      <AppIcon name="MessageSquareText" size={21}/>
    </button>,launcherSlot)
    return <button ref={launcher} type="button" className="ghost a11y-quick__write inline-flex items-center justify-center gap-2" onClick={()=>togglePanel(true)}><AppIcon name="MessageSquareText" size={18}/>Escribir al asistente</button>
  }

  return <div id="voice-assistant" role="group" className={inDialog?'voice-dock voice-dock--embedded':'voice-dock'} aria-label="Asistente de voz Bembos">
    <div className="voice-dock__heading">
      <span className="voice-dock__brand"><AppIcon name="Mic" size={17}/>Asistente</span>
      <span className="voice-dock__status" role={vst.startsWith('error')?'alert':'status'} aria-live={vst.startsWith('error')?'assertive':'polite'}>{liveStatus}</span>
      {!dedicated&&<button type="button" className="voice-dock__close" onClick={()=>togglePanel(false)} aria-label="Minimizar asistente; la escucha continua seguirá activa">
        <AppIcon name="Minus" size={18}/><span className="sr-only">Minimizar</span>
      </button>}
      <button type="button" className="voice-dock__mic" aria-pressed={handsFree} onClick={toggleListening} aria-label={handsFree?'Detener voz (escucha manos libres)':'Activar voz continua (escucha manos libres)'}>
        <AppIcon name={handsFree?'Mic':'MicOff'} size={18}/><span>{handsFree?'Detener voz':'Activar voz continua'}</span>
      </button>
    </div>
    <form className="voice-dock__form" onSubmit={submit}>
      <label htmlFor="voice-command" className="sr-only">Escribe una instrucción para el asistente</label>
      <input ref={commandField} id="voice-command" className="field" value={command} onChange={event=>setCommand(event.target.value)} placeholder={draft?'Escribe tu respuesta o un cambio':isCustomizing?'Ej.: hamburguesa mediana':'Ej.: quiero dos combos A lo pobre'}/>
      <button type="submit" className="btn voice-dock__send">Enviar</button>
    </form>
    {lastTranscript&&<div className="voice-draft__transcript">
      <p>Reconocí: “{lastTranscript}”</p>
      <button type="button" className="voice-dock__tool" onClick={editTranscript}>Corregir transcripción</button>
    </div>}
    {draftPaused&&<section className="voice-draft" aria-label="Borrador en pausa">
      <p>Tu borrador está guardado mientras personalizas este producto.</p>
      <button type="button" className="ghost" onClick={()=>sendDraftCommand('Continuar borrador')}>Continuar borrador</button>
    </section>}
    {draft&&!draftPaused&&<AssistantDraft draft={draft} stockIssues={draftStockIssues} send={sendDraftCommand}/>}
    {(!draft||draftPaused)&&<div className="voice-dock__actions" role="group" aria-label="Acciones rápidas">
      {actions.map(([label,icon])=><button type="button" className="voice-dock__action" key={label} onClick={()=>run(label)}><AppIcon name={icon} size={15}/><span>{label}</span></button>)}
      {isCustomizing&&<button type="button" className="voice-dock__action" onClick={()=>run('Hamburguesa mediana')}><AppIcon name="Check" size={15}/><span>Elegir mediana</span></button>}
    </div>}
    {readerTools&&<><div className="voice-dock__tools">
      <label className="voice-dock__reader">
        <input type="checkbox" checked={a.hoverRead} onChange={()=>setA(current=>({...current,hoverRead:!current.hoverRead}))}/>
        <span>Leer al enfocar</span>
      </label>
      <button type="button" className="voice-dock__tool" onClick={pauseVoicePlayback} aria-label="Pausar o reanudar lectura"><AppIcon name="Pause" size={15}/>Pausar</button>
      <button type="button" className="voice-dock__tool" onClick={stopVoicePlayback} aria-label="Detener lectura"><AppIcon name="Square" size={14}/>Detener</button>
      <label className="voice-dock__rate"><span>Velocidad</span><select aria-label="Velocidad de lectura" value={a.speechRate||1} onChange={chooseRate}><option value="0.75">0.75×</option><option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select></label>
    </div>
    <p className="voice-dock__reading" aria-live={handsFree?'off':'polite'}>{reading}</p></>}
    {!draft&&ambiguity?.items?.length>0&&<section className="voice-dock__ambiguity" aria-labelledby="voice-choices-title">
      <h2 id="voice-choices-title" className="font-extrabold">Encontré estas opciones similares. ¿Cuál deseas abrir?</h2>
      <ol>{ambiguity.items.map((match,index)=><li key={match.item.id}><button type="button" onClick={()=>chooseAmbiguousProduct(match.item.id)}><span>{index+1}.</span> {match.item.n}</button></li>)}</ol>
      <p className="text-xs text-muted">Di “la primera”, “la segunda”, escribe el nombre o selecciona una opción.</p>
    </section>}
    {history.length>0&&<details className="voice-dock__history">
      <summary>Conversación reciente</summary>
      <ol>{history.slice(-3).map((item,index)=><li key={`${item.command}-${index}`}><b>Tú:</b> {item.command}<br/><b>Asistente:</b> {item.response}</li>)}</ol>
    </details>}
  </div>
}
