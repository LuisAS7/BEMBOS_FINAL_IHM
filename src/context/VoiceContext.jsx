import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useStore } from './StoreContext'
import { useA11y, speak, stopSpeaking } from './A11yContext'
import { CATS, COUP, norm, P, money } from '../data/products'
import { LOC, orderSteps } from '../data/locales'
import { matchVoiceIntent, normalizeVoiceText, rankProducts, resolveOrdinalChoice } from '../data/intents'
import { advanceConversation } from '../assistant/conversation'
import { categoryFor } from '../assistant/entities'
import { configurationSteps } from '../data/productConfiguration'
import { configurationAvailability, optionUnavailable, productUnavailable } from '../data/availability'

const Ctx=createContext()
export const useVoice=()=>useContext(Ctx)

export function VoiceProvider({children}){
  const S=useStore(),A=useA11y()
  const[vst,setVst]=useState('idle'),[fb,setFb]=useState(''),[lastTranscript,setLastTranscript]=useState(''),[history,setHistory]=useState([])
  const[handsFree,setHandsFree]=useState(false),[recommendation,setRecommendation]=useState(null)
  const[ambiguity,setAmbiguityState]=useState(null)
  const[assistantOpen,setAssistantOpen]=useState(false)
  const[draft,setDraft]=useState(null)
  const draftRef=useRef(null)
  const draftProductContext=useRef(null)
  const productContext=S.view==='product'?S.product?.id:null
  const draftPaused=Boolean(draft&&productContext&&draftProductContext.current!==productContext)
  const rec=useRef(),runR=useRef(),productVoiceHandler=useRef(null),startRecognitionRef=useRef()
  const ambiguityRef=useRef(null),languageFallbackAttempted=useRef(false)
  const handsFreeRef=useRef(false),replyPending=useRef(false),processingUtterance=useRef(false),greetingPending=useRef(false),restartTimer=useRef(),startTimer=useRef()
  const registerProductVoiceHandler=useCallback(handler=>{
    productVoiceHandler.current=handler
    return ()=>{if(productVoiceHandler.current===handler)productVoiceHandler.current=null}
  },[])
  const registerViewVoiceHandler=registerProductVoiceHandler
  const record=(command,response)=>setHistory(h=>[...h.slice(-5),{command,response}])
  const updateDraft=value=>{
    if(!draftRef.current||!value)draftProductContext.current=value?productContext:null
    draftRef.current=value
    setDraft(value)
  }
  useEffect(()=>{
    if(S.view!=='checkout'||!draftRef.current)return
    updateDraft(null)
    setVst('idle')
    setFb('Borrador cancelado al empezar el checkout.')
  },[S.view])
  const draftStock=order=>{
    if(!order?.product||order.phase==='product'||order.phase==='recommendation')return []
    const selection=Object.fromEntries(configurationSteps(order.product).map(step=>[
      step.key,order.selection?.[step.preference||step.key],
    ]))
    if(order.pendingDrink){
      const drink=configurationSteps(order.product).find(step=>(step.preference||step.key)==='drink')
      if(drink)selection[drink.key]=order.pendingDrink
    }
    return configurationAvailability(S.ad,order.product,selection)
  }
  const setAmbiguity=value=>{
    ambiguityRef.current=value
    setAmbiguityState(value)
  }
  const productStartPrompt=product=>{
    const hasComboSteps=['black','epica','combos','promos','menus'].includes(product.c)
    return hasComboSteps
      ?'Empezamos por la hamburguesa. Di “regular”, “mediana” o “grande”; luego te guiaré por papas, bebidas, salsas y extras.'
      :'Dime qué opción deseas, o di “opciones” para escuchar las alternativas.'
  }
  const chooseAmbiguousProduct=id=>{
    const match=ambiguityRef.current?.items.find(candidate=>candidate.item.id===id)
    if(!match)return false
    setAmbiguity(null);S.setM(null);S.openProduct(match.item)
    const response=`Abriendo ${match.item.n}. ${productStartPrompt(match.item)}`
    setFb('✔ '+response);setVst('done');record(match.item.n,response);announce(response)
    return true
  }
  const scheduleRestart=()=>{
    clearTimeout(restartTimer.current)
    restartTimer.current=setTimeout(()=>{
      if(handsFreeRef.current&&!replyPending.current&&!startRecognitionRef.current?.(true))disableHandsFree(false)
    },650)
  }
  const resumeHandsFree=()=>{
    if(!handsFreeRef.current)return
    replyPending.current=false
    processingUtterance.current=false
    scheduleRestart()
  }
  const pauseHandsFree=()=>{
    if(!handsFreeRef.current||replyPending.current)return
    replyPending.current=true
    clearTimeout(restartTimer.current)
    if(rec.current){
      try{rec.current.stop()}catch(error){setFb('No se pudo pausar el micrófono: '+error.message)}
    }
  }
  const announce=text=>{
    if(handsFreeRef.current){
      pauseHandsFree()
      const started=speak(text,resumeHandsFree)
      if(!started)resumeHandsFree()
      return started
    }
    return speak(text)
  }
  const stopVoicePlayback=()=>{
    stopSpeaking()
    resumeHandsFree()
  }
  const pauseVoicePlayback=()=>{
    const wasPaused=typeof window!=='undefined'&&window.speechSynthesis?.paused
    const changed=A.pauseSpeaking()
    if(handsFreeRef.current&&changed){
      if(wasPaused)resumeHandsFree()
      else if(window.speechSynthesis?.paused)pauseHandsFree()
    }
    return changed
  }
  const ok=(command,text,announceResult=true)=>{
    setFb('✔ '+text);setVst('done');record(command,text)
    if(announceResult)announce(text)
    return text
  }
  const fail=(command,text,announceResult=true)=>{
    setFb(text);setVst('error:command');record(command,text)
    if(announceResult)announce(text)
    return text
  }
  const visibleButtons=()=>{
    const scope=document.querySelector('[role="dialog"][aria-modal="true"]')||document.getElementById('main')
    return [...(scope?.querySelectorAll('button:not(:disabled)')||[])]
      .filter(node=>node.getClientRects().length&&!node.closest('#voice-assistant,[inert]'))
  }
  const visibleChoices=()=>{
    const controls=visibleButtons()
      .map(node=>(node.getAttribute('aria-label')||node.innerText||'').trim().replace(/\s+/g,' '))
      .filter(Boolean)
    return [...new Set(controls)].slice(0,12)
  }
  const findCartMatch=phrase=>{
    const candidates=S.cart.map(line=>({n:line.o?`${line.n} ${line.o}`:line.n,line}))
    const matches=rankProducts(phrase,candidates),match=matches[0]
    return {match,ambiguous:!!match&&matches[1]?.score===match.score}
  }
  const activateVisibleChoice=phrase=>{
    const wanted=norm(phrase).replace(/[.!?]+$/,'').trim()
    const controls=visibleButtons()
    const matches=controls.filter(node=>norm(node.getAttribute('aria-label')||node.innerText||'').replace(/[.!?]+$/,'').trim()===wanted)
    if(matches.length===1){matches[0].click();return 'activated'}
    if(matches.length>1)return 'ambiguous'
    return 'missing'
  }
  const run=raw=>{
    const command=String(raw||'').trim(),s=norm(command),a=A.a
    const intent=matchVoiceIntent(command,{view:S.view})
    setFb('');setVst('processing')
    if(!s)return fail(command,'Escribe una instrucción o elige una acción rápida.')
    const wantsToStop=/^(?:detener|desactivar|apagar)\s+(?:la\s+)?(?:escucha|asistente)(?:\s+de voz)?(?:\s+manos libres)?$/.test(s)
    if(wantsToStop){disableHandsFree();return ok(command,'Escucha manos libres desactivada.',false)}
    if(S.m?.t==='quick-edit')return fail(command,'Guarda o cancela la edición rápida antes de dar otra instrucción.')
    if(S.busy)return fail(command,'Espera a que termine el procesamiento del pedido.')
    if(draftRef.current&&['navigation.home','navigation.menu'].includes(intent?.id))updateDraft(null)
    const paused=Boolean(draftRef.current&&productContext&&draftProductContext.current!==productContext)
    if(paused&&s==='continuar borrador'){
      draftProductContext.current=productContext
      updateDraft({...draftRef.current})
      return ok(command,'Borrador retomado. Revisa las opciones antes de confirmar.')
    }
    const legacyShortcut=/^(?:(?:quiero|ver|abrir|ir a)\s+)*(?:mis\s+|mi\s+)?(?:favoritos|lealtad|puntos)$/.test(s)
      ||/^(?:sigue|seguir|ver|abrir|ir a)?\s*(?:mi\s+)?(?:pedido|seguimiento)(?:\s+del pedido)?$/.test(s)
      ||/^(?:buscar|busca|ver|encuentra|selecciona|elige)\s+(?:el\s+)?local(?:es)?\b/.test(s)
      ||/^(?:parar|detener) lectura$|^opciones visibles$/.test(s)
      ||(!/recomiend/.test(s)&&/\b(?:promos|promociones) para (?:2|dos)\b/.test(s))
      ||Boolean(categoryFor(s))
    const turn=legacyShortcut||(paused&&!/^(?:cancela(?:r)? (?:el )?borrador)$/.test(s))
      ?null:advanceConversation(draftRef.current,command,{view:S.view,intent})
    if(turn){
      const audible=handsFreeRef.current
      const stock=turn.add?configurationAvailability(S.ad,turn.add.product,turn.add.options.selection):draftStock(turn.draft)
      const warning=stock.length?'No disponible en este local: '+stock.map(issue=>issue.label).join(', ')+'. Elige otra opción o cambia de local.':''
      if(turn.add&&warning)return fail(command,warning,audible)
      if(turn.add&&(S.isEditingCartItem||S.view==='checkout'||S.busy)){
        return fail(command,'Termina la edición o sal del checkout antes de confirmar el borrador.',audible)
      }
      setAmbiguity(null)
      const previous=draftRef.current
      updateDraft(turn.draft)
      if(warning)return fail(command,warning,audible)
      if(turn.add&&!S.addAssistantOrder(turn.add.product,turn.add.options)){
        updateDraft(previous)
        return fail(command,'No se pudo incorporar el borrador. Revisa el carrito y vuelve a confirmar.',audible)
      }
      let message=turn.message
      const order=turn.draft
      if(order?.product&&(!turn.error&&(order.phase==='collect'||/^opciones\b|^que opciones\b/.test(s)))){
        const steps=configurationSteps(order.product)
        const mentioned=/papas/.test(s)?'fries':/bebida/.test(s)?'drink':order.question?.key
        const unavailable=steps.filter(step=>!mentioned||(step.preference||step.key)===mentioned)
          .flatMap(step=>step.options.filter(option=>optionUnavailable(S.ad,order.product.id,step.key,option.id)).map(option=>option.label))
        if(productUnavailable(S.ad,order.product.id))message+=' Este producto está agotado en el local de retiro.'
        else if(unavailable.length)message+=' Opciones agotadas en este local: '+unavailable.join(', ')+'.'
      }
      return turn.error?fail(command,message,audible):ok(command,message,audible)
    }
    if(ambiguityRef.current&&(!intent||intent.id==='product.open')){
      const index=resolveOrdinalChoice(command,ambiguityRef.current.items.length)
      if(index!==null){
        const {item}=ambiguityRef.current.items[index]
        return chooseAmbiguousProduct(item.id)
          ?`Abriendo ${item.n}.`
          :fail(command,'No pude abrir esa opción. Elige otra de la lista.')
      }
      const candidates=rankProducts(command,ambiguityRef.current.items.map(candidate=>candidate.item),.35)
      const best=candidates[0],next=candidates[1]
      if(best&&best.score>=.7&&(!next||best.score-next.score>=.18)){
        return chooseAmbiguousProduct(best.item.id)?`Abriendo ${best.item.n}.`:fail(command,'No pude abrir el producto.')
      }
      if(intent?.id==='product.open'){
        const options=ambiguityRef.current.items.map((candidate,index)=>`${index+1}: ${candidate.item.n}`).join('; ')
        return fail(command,`No pude distinguir cuál combo quieres. Di el número o el nombre completo: ${options}.`)
      }
    }
    if(ambiguityRef.current)setAmbiguity(null)
    if(/restablec/.test(s)){A.reset();return ok(command,'Accesibilidad restablecida')}
    if(/protanop/.test(s)){A.setA({...a,m:'pro'});return ok(command,'Protanopía activada')}
    if(/deuteranop|daltonis/.test(s)){A.setA({...a,m:'deu'});return ok(command,'Modo daltonismo activado')}
    if(/tritanop/.test(s)){A.setA({...a,m:'tri'});return ok(command,'Tritanopía activada')}
    if(/contraste/.test(s)){A.setA({...a,m:'hc'});return ok(command,'Alto contraste activado')}
    if(/aument\w* texto|texto mas grande/.test(s)){const n=[100,125,150,200].find(z=>z>a.fs)||200;A.setA({...a,fs:n});return ok(command,'Texto al '+n+'%')}
    if(intent?.id==='accessibility.reader.on'){A.setA({...a,hoverRead:true});return ok(command,'Lectura asistida al enfocar activada.')}
    if(intent?.id==='accessibility.reader.off'){A.setA({...a,hoverRead:false});return ok(command,'Lectura asistida al enfocar desactivada.')}
    if(/detener lectura|parar lectura/.test(s)){stopVoicePlayback();return ok(command,'Lectura detenida',false)}
    if(/^(lee|leer)\s+(la\s+)?(pagina|contenido|seccion)/.test(s)){
      const dialog=document.querySelector('[role="dialog"][aria-modal="true"]:not(#voice-assistant)')
      const text=(dialog?.innerText||document.getElementById('main')?.innerText||'').trim().slice(0,5000)
      if(!text)return fail(command,'No encontré contenido para leer.')
      if(!announce(text))return fail(command,'La lectura en voz alta no está disponible en este navegador.')
      return ok(command,'Leyendo el contenido actual',false)
    }
    if(/opciones visibles|que puedo elegir|lista de opciones/.test(s)){
      const choices=visibleChoices()
      return choices.length?ok(command,'Puedes elegir: '+choices.join(', ')):fail(command,'No encontré opciones visibles en esta sección.')
    }
    if(intent?.id==='navigation.home'){setAssistantOpen(false);S.setM(null);S.go('home');return ok(command,'Abriendo el inicio.')}
    if(intent?.id==='navigation.menu'){setAssistantOpen(false);S.setM(null);S.go('menu');return ok(command,'Abriendo el menú.')}
    if(/promociones para 2|promos para 2|promociones para dos|promos para dos/.test(s)){
      setAssistantOpen(false);S.setM(null);S.setVf('2');S.go('promos');return ok(command,'Abriendo promociones para dos.')
    }
    if(intent?.id==='navigation.promotions'){
      setAssistantOpen(false);S.setM(null);S.setVf('all');S.go('promos');return ok(command,'Abriendo promos exclusivas.')
    }
    if(/^(?:buscar|busca|ver)\s+locales?\s+(?:con\s+)?delivery$/.test(s)){
      setAssistantOpen(false);S.setM(null);S.setVoiceLocaleQuery('');S.setVoiceLocaleDispatch('delivery');S.go('locales')
      return ok(command,'Mostrando locales con delivery.')
    }
    if(/^(?:buscar|busca|ver)\s+locales?\s+(?:con\s+)?retiro$/.test(s)){
      setAssistantOpen(false);S.setM(null);S.setVoiceLocaleQuery('');S.setVoiceLocaleDispatch('retiro');S.go('locales')
      return ok(command,'Mostrando locales con retiro en tienda.')
    }
    if(intent?.id==='navigation.locations'||/^(?:locales|ir a locales|ver locales)$/.test(s)){
      setAssistantOpen(false);S.setM(null);S.go('locales');return ok(command,'Abriendo locales.')
    }
    if(intent?.id==='navigation.login'){
      setAssistantOpen(false);S.setM(null);S.go('login');return ok(command,'Abriendo inicio de sesión.')
    }
    if(intent?.id==='accessibility.open'||/^(?:accesibilidad|abrir accesibilidad|ver accesibilidad)$/.test(s)){
      setAssistantOpen(false);S.setM({t:'a11y'});return ok(command,'Abriendo accesibilidad.')
    }
    if(/(?:favorit)/.test(s)&&/^(?:(?:quiero|ir a|ve a|abre|abrir|ver|muestra)\s+)*(?:mis\s+)?favoritos$/.test(s)){
      setAssistantOpen(false);S.setM(null);S.go('favs');return ok(command,'Abriendo tus favoritos.')
    }
    if(/^(?:(?:quiero|ir a|ve a|abre|abrir|ver)\s+)*(?:mi\s+)?(?:lealtad|programa de lealtad|puntos)$/.test(s)){
      setAssistantOpen(false);S.setM(null);S.go('loy');return ok(command,'Abriendo el programa de lealtad.')
    }
    if(/^(?:estado de mi pedido|estado del pedido|seguimiento del pedido)$/.test(s)&&S.orders.length){
      const order=S.orders[0]
      return ok(command,`Pedido ${order.code}: ${orderSteps(order)[order.s]?.[1]||'estado desconocido'}. Total ${money(order.total)}.`)
    }
    if(/^(?:sigue|seguir|ver|abrir|ir a)?\s*(?:mi\s+)?(?:pedido|seguimiento)(?:\s+del pedido)?$/.test(s)){
      setAssistantOpen(false);S.setM({t:'track'});return ok(command,'Abriendo el seguimiento de tu pedido.')
    }
    const categoryQuery=s
      .replace(/^(?:(?:quiero|por favor|puedes)\s+)?(?:(?:ir|ve|llevarme|llevame|entrar|entra|navegar|navega|abrir|abre|ver|muestrame)\s+(?:(?:a|al|la|el|los|las)\s+)?)*/,'')
      .replace(/^(?:categoria|seccion)\s+/,'')
    const category=CATS.find(([,name])=>norm(name)===categoryQuery)
    if(category){setAssistantOpen(false);S.setM(null);S.go('cat',category[0]);return ok(command,'Mostrando '+category[1]+'.')}
    if(intent?.id==='cart.open'){
      S.setM({t:'cart'});return ok(command,'Abriendo el carrito.')
    }
    if(intent?.id==='cart.checkout'){
      if(S.view==='checkout')return fail(command,'Ya estás en el checkout. Di “siguiente paso” para continuar o “confirmar y pagar” al terminar.')
      if(S.stockIssues.length)return fail(command,'Revisa los productos agotados del carrito antes de pagar.')
      if(!S.beginCheckout())return fail(command,'Agrega productos al carrito antes de continuar al pago.')
      setAssistantOpen(false);return ok(command,'Abriendo el checkout de tres pasos.')
    }
    if(/^(?:abrir|ver|mostrar)?\s*(?:mi\s+)?seguimiento(?:\s+del pedido)?$/.test(s)||/^(?:abrir|ver|mostrar)?\s*(?:mi\s+)?pedido$/.test(s)){
      setAssistantOpen(false);S.setM({t:'track'});return ok(command,'Abriendo el seguimiento de tu pedido.')
    }
    if(intent?.id==='cart.edit'){
      if(!S.cart.length)return fail(command,'El carrito está vacío.')
      const requested=Number(s.match(/\d+/)?.[0]||1)-1
      const line=S.cart[requested]
      if(!line)return fail(command,'No encontré ese artículo en el carrito.')
      const product=P.find(item=>item.id===line.id)
      if(!product)return fail(command,'No pude encontrar la ficha del producto para editarlo.')
      setAssistantOpen(false);S.setM(null);S.startCartEdit(line,product);return ok(command,`Abriendo la edición de ${line.n}.`)
    }
    if(intent?.id==='cart.undo'){
      if(!S.undo)return fail(command,'No hay ningún artículo para recuperar.')
      S.restore();return ok(command,'Se restauró '+S.undo.n)
    }
    if(/^(?:aplicar|aplica|usa|usar|poner)\s+cupon\s+([a-z0-9]+)/.test(s)){
      const code=s.match(/(?:aplicar|aplica|usa|usar|poner)\s+cupon\s+([a-z0-9]+)/)[1].toUpperCase(),coupon=COUP[code]
      if(!coupon)return fail(command,'Cupón inválido. Puedes probar BEMBOSPROMO o BEMBOS10.')
      if(coupon.min&&S.sub<coupon.min)return fail(command,'El cupón requiere una compra mínima de '+money(coupon.min)+'.')
      S.setCoupon(code);return ok(command,'Cupón '+code+' aplicado.')
    }
    if(['cart.increase','cart.decrease','cart.remove'].includes(intent?.id)){
      if(!S.cart.length)return fail(command,'El carrito está vacío.')
      const [,spokenTarget]=intent.pattern.exec(normalizeVoiceText(command))
      const target=spokenTarget.replace(/\s+del carrito$/,'')
      const {match,ambiguous}=findCartMatch(target)
      if(ambiguous)return fail(command,'Hay varias configuraciones de ese producto en el carrito. Di el nombre y sus opciones.')
      const removing=intent.id==='cart.remove'
      if(!match||match.score<(removing ? .5 : .48))return fail(command,'No encontré ese artículo en el carrito.')
      const {line}=match.item
      if(removing){
        S.rm(line.k);return ok(command,'Eliminado '+line.n+'. Di deshacer para recuperarlo.')
      }
      const increasing=intent.id==='cart.increase'
      if(!increasing&&line.q<=1)return fail(command,'Ya queda una unidad de '+line.n+'. Di “eliminar” si deseas quitarla.')
      S.qty(line.k,increasing?1:-1)
      return ok(command,(increasing?'Una unidad más de ':'Una unidad menos de ')+line.n)
    }
    if(intent?.id==='cart.summary'){
      const count=S.cart.reduce((total,line)=>total+line.q,0)
      return ok(command,`${count} ${count===1?'producto':'productos'}. Subtotal ${money(S.sub)}, descuento ${money(S.disc)}, envío ${S.ship?money(S.ship):'gratis'} y total ${money(S.total)}.`)
    }
    if(S.view==='product'||S.view==='checkout'){
      const result=productVoiceHandler.current?.(command,intent)
      if(result)return result.error?fail(command,result.message):ok(command,result.message)
    }
    if(/estado (?:de )?(?:mi )?pedido/.test(s)&&S.orders.length){
      const order=S.orders[0]
      return ok(command,`Pedido ${order.code}: ${orderSteps(order)[order.s]?.[1]||'estado desconocido'}. Total ${money(order.total)}.`)
    }
    const localSearch=s.match(/^(?:buscar|busca|encuentra|ver)\s+(?:el\s+)?local(?:es)?\s+(?:(?:en|de)\s+)?(.+)/)
    if(localSearch){
      const query=localSearch[1]
      S.setM(null);S.setVoiceLocaleQuery(query);S.go('locales');return ok(command,'Buscando locales en '+query)
    }
    const localSelection=s.match(/^(?:selecciona|elige)\s+(?:el\s+)?local\s+(.+)/)
    if(localSelection){
      const localName=localSelection[1].replace(/\s+(?:para\s+)?(?:delivery|retiro)$/,'')
      const local=LOC.find(item=>norm(item[1])===localName||norm(item[3]).includes(localName))
      if(!local)return fail(command,'No encontré ese local. Di “buscar local” seguido del nombre o distrito.')
      const delivery=/delivery/.test(s)
      if(delivery&&(local[4]&1)!==1)return fail(command,local[1]+' no ofrece delivery. Puedes elegir retiro en tienda.')
      S.setAd({type:delivery?'delivery':'retiro',text:local[1],local:local[1]})
      return ok(command,'Local '+local[1]+' seleccionado para '+(delivery?'delivery':'retiro en tienda')+'.')
    }
    const address=command.match(/^(?:mi\s+)?direcci[oó]n(?:\s+es)?\s+(.+)/i)
    if(address){
      const spokenAddress=address[1].trim()
      if(spokenAddress.length<8||!/\d/.test(spokenAddress))return fail(command,'Para guardar delivery, di una dirección con calle y número o escríbela en el formulario.')
      S.setAd({type:'delivery',text:spokenAddress})
      return ok(command,'Dirección de delivery guardada: '+spokenAddress)
    }
    if(/delivery|direccion|direcci[oó]n|retiro en tienda|recoger en tienda/.test(s)){
      const type=/retiro|recoger/.test(s)?'retiro':'delivery'
      S.setM({t:'addr',type})
      return ok(command,type==='delivery'?'Abriendo dirección de delivery. Puedes dictarla o escribirla.':'Abriendo selección de retiro en tienda.')
    }
    if(/recomi/.test(s)){
      setRecommendation({p:/\b(2|dos)\b/.test(s)?'2':undefined})
      return ok(command,'Recomendador listo. Elige personas y presupuesto.')
    }
    if(/^(?:ir a |abrir |ver )?(?:promos?(?: exclusivas)?|promociones(?: exclusivas)?)$/.test(s)){S.setM(null);S.setVf('all');S.go('promos');return ok(command,'Promos exclusivas')}
    if(/local/.test(s)){S.setM(null);S.go('locales');return ok(command,'Abriendo locales')}
    if(/sesion|ingresar/.test(s)){S.setM(null);S.go('login');return ok(command,'Abriendo inicio de sesión')}
    if(/favorit/.test(s)){S.setM(null);S.go('favs');return ok(command,'Abriendo favoritos')}
    if(/pedido|segui/.test(s)){S.setM({t:'track'});return ok(command,'Abriendo seguimiento')}
    if(/lealtad|puntos/.test(s)){S.setM(null);S.go('loy');return ok(command,'Abriendo el programa de lealtad')}
    if(/accesibilidad/.test(s)){S.setM({t:'a11y'});return ok(command,'Abriendo accesibilidad')}
    const explicitChoice=s.match(/^(?:elige|selecciona|abre|pulsa|presiona|haz clic en)\s+(.+)/)
    if(explicitChoice){
      const result=activateVisibleChoice(explicitChoice[1])
      if(result==='activated')return ok(command,'He activado '+explicitChoice[1])
      if(result==='ambiguous')return fail(command,'Hay varias opciones con ese nombre. Indica el nombre completo del producto o del local.')
    }
    if(/^(buscar|busca|encuentra)\s+/.test(s)){
      const query=command.replace(/^(buscar|busca|encuentra)\s*/i,'')
      const ranked=rankProducts(query,P,.3).slice(0,4)
      S.setQ(query);S.setSq(true);S.setM(null)
      if(!ranked.length)return fail(command,'No encontré ese producto. Abre el menú completo o prueba otra palabra.')
      return ok(command,ranked.length>1?`Buscando ${query}. Las coincidencias más cercanas son: ${ranked.map(result=>result.item.n).join(', ')}.`:`Buscando ${query}. Encontré ${ranked[0].item.n}.`)
    }
    const productAction=intent?.id==='product.open'
    const productQuery=s.replace(/^(agregar|agrega|anadir|anade|pon|personalizar|configurar|quiero|me gustaria|elige|selecciona|escoge|abre|abrir|muestrame|ver)\s+(?:el\s+)?/,'')
    const ranked=rankProducts(productQuery,P,.3),productMatch=ranked[0]
    if(productMatch&&(productAction||productMatch.score>=.88)){
      const candidates=ranked.filter(result=>result.score>=Math.max(.3,productMatch.score-.14)).slice(0,4)
      if(candidates.length>1&&productMatch.score-candidates[1].score<.14){
        setAmbiguity({query:command,items:candidates})
        return ok(command,`Encontré estas opciones similares: ${candidates.map((result,index)=>`${index+1}, ${result.item.n}`).join('; ')}. ¿Cuál deseas abrir? Puedes decir “la segunda”, escribir el nombre o tocar una opción.`)
      }
      if(productMatch.score>=.55){
        setAmbiguity(null);S.setM(null);S.openProduct(productMatch.item)
        return ok(command,`Abriendo ${productMatch.item.n}. ${productStartPrompt(productMatch.item)}`)
      }
    }
    if(productAction){
      const suggestions=ranked.slice(0,3).map(result=>result.item.n)
      return fail(command,suggestions.length?`No encontré una coincidencia clara. Quizá buscabas ${suggestions.join(', ')}. Elige desde la lista o busca en el menú.`:'No encontré ese producto. Prueba otra frase o abre el menú completo.')
    }
    return fail(command,S.view==='product'
      ?'No entendí ese paso. Puedes decir “opciones de hamburguesa”, “hamburguesa mediana”, “siguiente paso” o “agregar al carrito”.'
      :'No entendí ese comando. Prueba “ir al menú”, “abrir carrito” o “opciones visibles”.')
  }
  runR.current=run
  function disableHandsFree(resetStatus=true){
    handsFreeRef.current=false
    replyPending.current=false
    processingUtterance.current=false
    greetingPending.current=false
    clearTimeout(restartTimer.current)
    clearTimeout(startTimer.current)
    const recognition=rec.current
    rec.current=null
    setHandsFree(false)
    if(recognition){try{recognition.abort()}catch(error){setFb('No se pudo detener el micrófono: '+error.message)}}
    if(resetStatus)setVst('idle')
  }
  function startRecognition(continuous=false){
    if(rec.current)return true
    if(!window.isSecureContext){setVst('error:insecure');setFb('El micrófono requiere HTTPS o localhost.');return false}
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!Recognition){setVst('error:unsupported');setFb('Este navegador no ofrece reconocimiento de voz. Usa el comando escrito o prueba Chrome/Edge.');return false}
    setFb('');setVst('processing')
    const recognition=new Recognition()
    let started=false
    recognition.lang=languageFallbackAttempted.current?'es-ES':'es-PE'
    recognition.continuous=continuous
    recognition.interimResults=false
    recognition.maxAlternatives=1
    recognition.onstart=()=>{
      if(!handsFreeRef.current)return
      started=true
      clearTimeout(startTimer.current)
      setVst('listening');setFb('')
      if(greetingPending.current){
        greetingPending.current=false
        announce('Te estoy escuchando. Di “abre el menú” para navegar o menciona el combo que quieres personalizar.')
      }
    }
    recognition.onresult=event=>{
      if(!handsFreeRef.current||rec.current!==recognition||processingUtterance.current||replyPending.current)return
      const transcript=event.results?.[event.resultIndex]?.[0]?.transcript?.trim()
      if(!transcript){setVst('error:no-speech');setFb('No detecté palabras. Acércate al micrófono, habla después del indicador “Escuchando” o escribe tu comando.');return}
      setLastTranscript(transcript)
      processingUtterance.current=true
      if(handsFreeRef.current)pauseHandsFree()
      runR.current(transcript)
    }
    recognition.onerror=event=>{
      if(!handsFreeRef.current)return
      clearTimeout(startTimer.current)
      const messages={
        'not-allowed':'El permiso del micrófono está bloqueado. Habilítalo en los permisos del sitio.',
        'service-not-allowed':'El servicio de reconocimiento de voz está bloqueado por el navegador.',
        'audio-capture':'No se detectó un micrófono disponible.',
        'network':'No se pudo conectar al servicio de reconocimiento de voz. Revisa la conexión o usa el comando escrito.',
        'no-speech':'No detecté voz. Mantendré la escucha activa.',
        'language-not-supported':languageFallbackAttempted.current
          ?'El navegador no admite reconocimiento en español. Usa el comando escrito.'
          :'El navegador no admite español de Perú. Intentaré reconocimiento en español de España.'
      }
      setVst('error:'+event.error)
      const message=messages[event.error]||'Falló el reconocimiento de voz ('+event.error+'). Puedes escribir el comando.'
      setFb(message)
      if(event.error==='language-not-supported'&&!languageFallbackAttempted.current){
        languageFallbackAttempted.current=true
      }else if(['not-allowed','service-not-allowed','audio-capture','language-not-supported','network'].includes(event.error))disableHandsFree(false)
      if(event.error!=='aborted')announce(message)
    }
    recognition.onend=()=>{
      clearTimeout(startTimer.current)
      if(rec.current===recognition)rec.current=null
      if(handsFreeRef.current&&!replyPending.current)scheduleRestart()
      else if(!handsFreeRef.current)setVst(state=>state==='listening'?'idle':state)
    }
    rec.current=recognition
    try{
      recognition.start()
      if(!started){
        startTimer.current=setTimeout(()=>{
          if(started||rec.current!==recognition)return
          rec.current=null
          handsFreeRef.current=false
          replyPending.current=false
          setHandsFree(false)
          try{recognition.abort()}catch(error){setFb('No se pudo detener el micrófono: '+error.message)}
          const message='El navegador no inició la escucha. Revisa el permiso del micrófono, usa Chrome o Edge, o escribe tu instrucción.'
          setVst('error:timeout')
          setFb(message)
          speak(message)
        },10000)
      }
      return true
    }
    catch(error){
      rec.current=null;greetingPending.current=false;setVst('error:start')
      setFb('No se pudo iniciar el micrófono. Revisa los permisos del navegador y vuelve a intentar.')
      speak('No se pudo iniciar el micrófono. Revisa los permisos del navegador o usa el campo de texto.')
      return false
    }
  }
  startRecognitionRef.current=startRecognition
  const setHandsFreeMode=enabled=>{
    if(!enabled){disableHandsFree();return true}
    handsFreeRef.current=true
    replyPending.current=false
    processingUtterance.current=false
    greetingPending.current=true
    setHandsFree(true)
    const started=startRecognition(true)
    if(!started){handsFreeRef.current=false;setHandsFree(false)}
    return started
  }
  useEffect(()=>()=> {
    handsFreeRef.current=false
    clearTimeout(restartTimer.current)
    clearTimeout(startTimer.current)
    if(rec.current)rec.current.abort()
    rec.current=null
  },[])
  return <Ctx.Provider value={{vst,fb,lastTranscript,history,run,handsFree,setHandsFreeMode,speakResponse:announce,stopVoicePlayback,pauseVoicePlayback,recommendation,ambiguity,chooseAmbiguousProduct,assistantOpen,setAssistantOpen,registerProductVoiceHandler,registerViewVoiceHandler,draft,draftPaused,draftStockIssues:draftStock(draft)}}>
    {children}
  </Ctx.Provider>
}
