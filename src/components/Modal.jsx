import { useLayoutEffect, useRef, useState } from 'react'
import VoiceAssistant from './VoiceAssistant'

let dialogOpener=null

/** Diálogo accesible: role=dialog, foco atrapado, Escape cierra y el foco vuelve al origen */
export default function Modal({t,x,drawer,presentation,assistant=true,initialFocusId,actions,children}){
  const r=useRef(),close=useRef(x),overlay=useRef()
  const[launcherSlot,setLauncherSlot]=useState(null)
  close.current=x
  useLayoutEffect(()=>{
    if(!dialogOpener)dialogOpener=document.activeElement
    const trigger=initialFocusId&&document.getElementById(initialFocusId)
    if(trigger?.getClientRects().length&&r.current.contains(trigger))trigger.focus()
    else r.current.focus({preventScroll:true})
    const k=e=>{
      if(e.key==='Escape'){e.preventDefault();close.current()}
      if(e.key==='Tab'){
        const f=[...r.current.querySelectorAll('button:not(:disabled),input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex]:not([tabindex="-1"])')]
          .filter(n=>n.getClientRects().length&&!n.closest('[aria-hidden="true"],[inert]')&&getComputedStyle(n).visibility!=='hidden')
        const cur=document.activeElement
        if(!f.length){e.preventDefault();r.current.focus();return}
        const a=f[0],z=f[f.length-1]
        if(!r.current.contains(cur)||cur===r.current){e.preventDefault();(e.shiftKey?z:a).focus()}
        else if(e.shiftKey&&cur===a){e.preventDefault();z.focus()}
        else if(!e.shiftKey&&cur===z){e.preventDefault();a.focus()}
      }
    }
    document.addEventListener('keydown',k)
    return()=>{
      document.removeEventListener('keydown',k)
      requestAnimationFrame(()=>{
        if(document.querySelector('[role="dialog"][aria-modal="true"]'))return
        const prev=dialogOpener
        dialogOpener=null
        if(document.activeElement!==document.body)return
        if(prev?.isConnected&&prev!==document.body&&!prev.disabled&&prev.getClientRects().length)prev.focus()
        else document.getElementById('main')?.focus()
      })
    }
  },[])
  useLayoutEffect(()=>{
    const viewport=window.visualViewport
    if(!viewport||(!presentation&&!drawer))return
    const element=overlay.current
    const resize=()=>{
      element.style.setProperty('--dialog-height',viewport.height+'px')
      element.style.setProperty('--dialog-top',viewport.offsetTop+'px')
    }
    resize()
    viewport.addEventListener('resize',resize)
    viewport.addEventListener('scroll',resize)
    return ()=>{viewport.removeEventListener('resize',resize);viewport.removeEventListener('scroll',resize)}
  },[presentation,drawer])
  const overlayClass=presentation?' dialog-overlay--'+presentation:drawer?' dialog-overlay--drawer':''
  return <div ref={overlay} className={'dialog-overlay fixed inset-0 bg-black/60 z-50 flex items-center p-4 '+(drawer?'justify-end !p-0':'justify-center')+overlayClass} onClick={e=>e.target===e.currentTarget&&x()}>
    <div ref={r} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="modal-title" className={'dialog-panel bg-surface text-ink border-[3px] border-line w-full max-w-xl overflow-auto p-4 outline-none '+(drawer?'h-full rounded-l-2xl':'rounded-2xl max-h-[92vh]')}>
      <div className="dialog-heading flex justify-between items-center mb-2"><h2 id="modal-title" className="text-xl font-extrabold">{t}</h2>
        <div className="dialog-heading__tools">
          {assistant&&<span ref={setLauncherSlot} className="dialog-heading__slot"/>}
          <button type="button" className="dialog-close" onClick={x} aria-label="Cerrar">✕</button>
        </div>
      </div>
      <div className="dialog-content">
        {assistant&&<VoiceAssistant inDialog slotted launcherSlot={launcherSlot} dedicated={presentation==='assistant'}/>}
        {children}
      </div>
      {actions&&<div className="dialog-actions">{actions}</div>}
    </div>
  </div>
}
