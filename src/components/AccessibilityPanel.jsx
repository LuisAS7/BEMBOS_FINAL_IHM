import { useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { useA11y } from '../context/A11yContext'
import { useVoice } from '../context/VoiceContext'
import Modal from './Modal'
import AppIcon from './AppIcon'
import VoiceAssistant from './VoiceAssistant'
import AuditReport, { reportTitle } from './AuditReport'
import { CATS } from '../data/products'

const MD=[
  {k:'std',name:'Estándar',desc:'Paleta Bembos',swatches:['#1a0fd0','#ffb800','#e5192d']},
  {k:'pro',name:'Protanopía',desc:'Rojo-verde',swatches:['#174ea6','#f3c64e','#157c75']},
  {k:'deu',name:'Deuteranopía',desc:'Rojo-verde',swatches:['#2542a8','#edb949','#b45b32']},
  {k:'tri',name:'Tritanopía',desc:'Azul-amarillo',swatches:['#14776b','#e6a14a','#c74464']},
  {k:'hc',name:'Alto contraste',desc:'Contraste reforzado',swatches:['#000000','#ffeb00','#ffffff']}
]
const TABS=[['view','Visualización','Accessibility'],['reading','Lectura en voz alta','Play']]
const AXE_TAGS=['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']
const VIEW_NAMES={home:'Inicio',menu:'Carta',cat:'Categoría',product:'Personalizador',checkout:'Checkout',login:'Cuenta',promos:'Promociones',locales:'Locales',favs:'Favoritos',loy:'Programa Lealtad'}
const TG=[['sp','Espaciado de lectura ampliado'],['hl','Fuente de alta legibilidad'],['simple','Interfaz simplificada'],['fv','Foco de teclado resaltado']]

export default function AccessibilityPanel(){
  const{setM,toast,view,cat}=useStore(),{a,setA,reset,reading,audit,setAudit}=useA11y()
  const{handsFree,vst,fb,lastTranscript,setHandsFreeMode,stopVoicePlayback,pauseVoicePlayback,assistantOpen,setAssistantOpen}=useVoice()
  const[tab,setTab]=useState('view')
  const tabRefs=useRef({})
  const moveTab=event=>{
    const index=TABS.findIndex(([key])=>key===tab)
    const next=event.key==='ArrowRight'?(index+1)%TABS.length:event.key==='ArrowLeft'?(index-1+TABS.length)%TABS.length:event.key==='Home'?0:event.key==='End'?TABS.length-1:-1
    if(next<0)return
    event.preventDefault()
    setTab(TABS[next][0]);tabRefs.current[TABS[next][0]]?.focus()
  }
  const voiceStatus=fb|| (handsFree
    ?vst==='processing'?'Conectando con el micrófono…'
      :vst==='listening'?'Te estoy escuchando. Habla ahora; no hace falta volver a pulsar.'
        :'Escucha continua activa.'
    :'Escucha apagada. Puedes escribir o pulsar “Hablar con el asistente”.')
  const auditPage=async()=>{
    setAudit({status:'running'})
    setM(null)
    try{
      // Deja que React cierre el diálogo y habilite la página antes de medir.
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const{default:axe}=await import('axe-core')
      if(document.querySelector('[aria-modal="true"], [inert] #main'))throw new Error('Cierra el diálogo activo y vuelve a intentar.')
      const result=await axe.run(document,{runOnly:{type:'tag',values:AXE_TAGS}})
      // Solo se guardan reglas y selectores; nunca el HTML ni los valores de los formularios.
      // failureSummary es el texto de corrección que axe-core deriva de cada resultado real.
      setAudit({status:'complete',violations:result.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,description:v.description,tags:v.tags.filter(tag=>/^wcag/.test(tag)),
          nodes:v.nodes.map(n=>n.target.join(', ')),fix:v.nodes[0]?.failureSummary||''})),
        passes:result.passes.length,incomplete:result.incomplete.length,incompleteRules:result.incomplete.map(rule=>rule.id),
        incompleteDetails:result.incomplete.map(rule=>({id:rule.id,help:rule.help,count:rule.nodes.length})),tags:AXE_TAGS,
        page:view==='cat'?'Categoría: '+(CATS.find(item=>item[0]===cat)?.[1]||cat):VIEW_NAMES[view]||view,date:new Date().toISOString(),engine:result.testEngine?.version||'',error:''})
    }catch(error){
      setAudit({status:'error',error:error instanceof Error?error.message:'No se pudo ejecutar axe-core.'})
    }finally{
      setM(current=>current??{t:'a11y'})
    }
  }
  const downloadReport=()=>{
    const{status,error,...report}=audit
    const data={herramienta:'axe-core '+(audit.engine||''),pagina:report.page,fecha:report.date,etiquetas:AXE_TAGS,
      infracciones:report.violations,reglasAprobadas:report.passes,pendientesRevisionManual:report.incompleteRules,
      nota:'Resultado automático. No equivale a una evaluación completa de conformidad WCAG.'}
    const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url;link.download='auditoria-axe-'+(report.date||'').slice(0,10)+'.json'
    document.body.appendChild(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  // PDF mediante la impresión nativa del navegador: el título del documento propone el nombre del archivo.
  const printReport=()=>{
    const previous=document.title
    document.title=reportTitle(audit.date)
    const restore=()=>{document.title=previous;window.removeEventListener('afterprint',restore)}
    window.addEventListener('afterprint',restore)
    window.print()
    setTimeout(restore,1000)
  }
  const startListening=()=>{
    const destination=window.matchMedia('(max-width:760px)').matches?{t:'assistant'}:null
    if(handsFree){setAssistantOpen(true);setM(destination);return}
    setHandsFreeMode(true)
    setAssistantOpen(true)
    setM(destination)
  }
  return <Modal t="Accesibilidad" assistant={false} x={()=>setM(null)}>
    <section className="a11y-quick" aria-label="Acceso rápido al asistente">
      <div className="a11y-quick__row">
        <button type="button" className="btn inline-flex min-h-12 items-center justify-center gap-2" aria-pressed={handsFree} onClick={startListening}>
          <AppIcon name="Mic" size={18}/>{handsFree?'Abrir asistente · escucha activa':'Hablar con el asistente'}
        </button>
        {handsFree&&<button type="button" className="ghost inline-flex min-h-12 items-center justify-center gap-2" onClick={()=>setHandsFreeMode(false)}>
          <AppIcon name="MicOff" size={18}/>Detener escucha
        </button>}
        <VoiceAssistant inDialog readerTools={false}/>
      </div>
    </section>

    <div className="a11y-tabs" role="tablist" aria-label="Preferencias de accesibilidad" onKeyDown={moveTab}>
      {TABS.map(([key,label,icon])=><button key={key} ref={element=>{tabRefs.current[key]=element}} type="button" role="tab" id={'a11y-tab-'+key} aria-controls={'a11y-panel-'+key} aria-selected={tab===key} tabIndex={tab===key?0:-1} className="a11y-tab" onClick={()=>setTab(key)}>
        <AppIcon name={icon} size={17}/>{label}
      </button>)}
    </div>

    <section role="tabpanel" id="a11y-panel-view" aria-labelledby="a11y-tab-view" tabIndex={0} hidden={tab!=='view'} className="a11y-tabpanel">
      <h3 className="a11y-subtitle">Tamaño de texto</h3>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Escala de texto">{[100,125,150,200].map(n=><button key={n} className="chip min-h-12 min-w-12" aria-pressed={a.fs===n} onClick={()=>setA({...a,fs:n})}>{n}%</button>)}</div>
      <h3 className="a11y-subtitle">Color y contraste</h3>
      <div className="a11y-palette-grid" role="group" aria-label="Paleta de color">
        {MD.map(({k,name,desc,swatches})=><button key={k} className="a11y-palette" aria-pressed={a.m===k} onClick={()=>setA({...a,m:k})}>
          <span className="a11y-swatches" aria-hidden="true">{swatches.map(color=><i key={color} style={{backgroundColor:color}}/>)}</span>
          <span className="flex items-center justify-between gap-2"><b>{name}</b><span aria-hidden="true">{a.m===k?'✓':'○'}</span></span>
          <span className="text-xs text-muted">{desc}</span>
        </button>)}
      </div>
      <h3 className="a11y-subtitle">Ayudas de lectura</h3>
      <div className="a11y-toggles">{TG.map(([k,l])=><label key={k} className="a11y-toggle"><input type="checkbox" className="w-auto" checked={a[k]} onChange={()=>setA({...a,[k]:!a[k]})}/><span>{l}</span></label>)}</div>
    </section>

    <section role="tabpanel" id="a11y-panel-reading" aria-labelledby="a11y-tab-reading" tabIndex={0} hidden={tab!=='reading'} className="a11y-tabpanel">
      <p className="text-sm text-muted">El navegador lee en voz alta el contenido de la página.</p>
      <label className="a11y-toggle mt-3"><input type="checkbox" className="w-auto" checked={a.hoverRead} onChange={()=>setA({...a,hoverRead:!a.hoverRead})}/><span>Leer al enfocar o señalar</span></label>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="a11y-rate"><span>Velocidad</span><select className="field" value={a.speechRate||1} onChange={event=>setA({...a,speechRate:Number(event.target.value)})}><option value="0.75">0.75×</option><option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select></label>
        <button type="button" className="ghost inline-flex min-h-12 items-center gap-2" onClick={pauseVoicePlayback} aria-label="Pausar o reanudar lectura"><AppIcon name="Pause" size={16}/>Pausar</button>
        <button type="button" className="ghost inline-flex min-h-12 items-center gap-2" onClick={stopVoicePlayback} aria-label="Detener lectura"><AppIcon name="Square" size={15}/>Detener</button>
      </div>
      <p className="a11y-reader-status mt-3" role="status" aria-live="polite">{reading}</p>
      <details className="a11y-help"><summary>Más información sobre la lectura</summary><p>La lectura al enfocar se pausa mientras el asistente escucha, para no interrumpir sus respuestas.</p></details>
      <section className="a11y-assistant-help" aria-labelledby="a11y-assistant-title">
        <h3 id="a11y-assistant-title" className="a11y-subtitle"><AppIcon name="Mic" size={17}/>Asistente de voz y texto</h3>
        {!assistantOpen&&<p className="a11y-reader-status" role={vst.startsWith('error')?'alert':'status'} aria-live={vst.startsWith('error')?'assertive':'polite'}>{voiceStatus}</p>}
        {assistantOpen&&<p className="text-sm">El estado del micrófono aparece en el asistente, arriba.</p>}
        {lastTranscript&&<p className="mt-2 text-sm"><b>Última frase reconocida:</b> “{lastTranscript}”.</p>}
        <details className="a11y-help"><summary>Ayuda y ejemplos del asistente</summary>
          <ul>
            <li>Reconoce instrucciones por voz o texto y confirma antes de agregar al carrito.</li>
            <li>Activa la voz una vez; seguirá escuchando hasta que la detengas.</li>
            <li>El navegador pedirá permiso para usar el micrófono.</li>
            <li>Si la voz no está disponible, usa “Escribir al asistente”.</li>
            <li>Ejemplos: “quiero un combo clásico”, “ir a pagar”, “sigue mi pedido”.</li>
            <li>Para opciones similares, di “la primera” o “la segunda”.</li>
          </ul>
        </details>
      </section>
    </section>

    <section aria-labelledby="audit-title" className="a11y-audit">
      <div className="a11y-audit__head">
        <h3 id="audit-title" className="font-extrabold">Auditoría automática</h3>
        <button type="button" className="ghost min-h-12" onClick={auditPage} disabled={audit.status==='running'} aria-busy={audit.status==='running'} aria-describedby="audit-help">{audit.status==='running'?'Analizando…':'Auditar esta página'}</button>
      </div>
      <p id="audit-help" className="text-xs text-muted">Usa axe-core. El panel se cierra durante el análisis.</p>
      {audit.status==='running'&&<p className="mt-2" role="status" aria-live="polite">Analizando la página actual con axe-core…</p>}
      {audit.status==='error'&&<p className="err mt-2" role="alert">No se pudo completar la auditoría: {audit.error}</p>}
      {audit.status==='complete'&&<div className="mt-2" aria-live="polite">
        <p className={audit.violations.length?'err':'okm'} role="status">{audit.violations.length?`Se encontraron ${audit.violations.length} tipos de problemas.`:'No se encontraron infracciones automáticas.'} Esto no equivale a una evaluación WCAG completa.</p>
        <dl className="a11y-audit__summary">
          <div><dt>Infracciones</dt><dd>{audit.violations.length}</dd></div>
          <div><dt>Reglas aprobadas</dt><dd>{audit.passes}</dd></div>
          <div><dt>Revisión manual</dt><dd>{audit.incomplete}</dd></div>
        </dl>
        <p className="text-xs text-muted">{audit.page?`Página: ${audit.page} · `:''}{audit.date?new Date(audit.date).toLocaleString('es-PE'):''} · Criterios: WCAG 2.0/2.1 A y AA, WCAG 2.2 AA y buenas prácticas.</p>
        <div className="a11y-audit__exports">
          <button type="button" className="btn inline-flex min-h-12 items-center gap-2" onClick={printReport} aria-describedby="audit-pdf-help"><AppIcon name="FileText" size={17}/>Exportar PDF</button>
          <button type="button" className="ghost inline-flex min-h-12 items-center gap-2" onClick={downloadReport}><AppIcon name="Download" size={17}/>Descargar JSON</button>
        </div>
        <p id="audit-pdf-help" className="text-xs text-muted">Exportar PDF abre la impresión del navegador: elige «Guardar como PDF».</p>
        <AuditReport audit={audit}/>
        <details className="a11y-help a11y-audit__details"><summary>Ver detalles</summary>
          {audit.violations.length===0&&<p className="text-sm">Sin infracciones automáticas.</p>}
          {audit.violations.map(v=><div key={v.id} className="border border-line rounded-lg p-2 mt-2">
            <p className="font-bold">{v.help} · impacto {v.impact||'sin clasificar'} · {v.nodes.length} elementos</p>
            <p className="text-xs mt-1">Regla: {v.id}{v.tags?.length?' · '+v.tags.join(', '):''}</p>
            <ul className="list-disc pl-5 text-xs">{v.nodes.slice(0,8).map((target,i)=><li key={i}><code>{target}</code></li>)}</ul>
          </div>)}
          {audit.incompleteDetails?.length>0&&<><p className="mt-2 text-sm font-bold">Pendientes de revisión manual</p>
            <ul className="list-disc pl-5 text-xs">{audit.incompleteDetails.map(rule=><li key={rule.id}>{rule.id}: {rule.help} ({rule.count})</li>)}</ul></>}
        </details>
      </div>}
    </section>
    <button className="ghost mt-3 min-h-12" onClick={()=>{setHandsFreeMode(false);stopVoicePlayback();reset();toast('✔ Accesibilidad restablecida')}}>Restablecer todo</button>
  </Modal>
}
