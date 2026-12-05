import { useEffect, useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { useVoice } from '../context/VoiceContext'
import { money } from '../data/products'
import AppIcon from './AppIcon'

const NAV=[['menu','Menú','UtensilsCrossed'],['promos','Promos Exclusivas','BadgePercent'],['loy','Programa Lealtad','Heart'],['locales','Locales','MapPin']]
function CompactMenu({items,current,busy,onSelect,onCall}){
  const[open,setOpen]=useState(false)
  const root=useRef(null),toggle=useRef(null)
  useEffect(()=>{
    if(!open)return
    const outside=event=>{if(!root.current?.contains(event.target))setOpen(false)}
    document.addEventListener('pointerdown',outside)
    return()=>document.removeEventListener('pointerdown',outside)
  },[open])
  const close=(focus=true)=>{setOpen(false);if(focus)toggle.current?.focus()}
  const onKeyDown=event=>{
    if(event.key==='Escape'&&open){event.preventDefault();close()}
    if(!open||!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return
    const options=[...root.current.querySelectorAll('.header-compact__panel button')]
    if(!options.length)return
    event.preventDefault()
    const index=options.indexOf(document.activeElement)
    const next=event.key==='Home'?0:event.key==='End'?options.length-1:event.key==='ArrowDown'?(index+1)%options.length:(index-1+options.length)%options.length
    options[next].focus()
  }
  return <nav aria-label="Principal" className="header-compact" ref={root} onKeyDown={onKeyDown} onBlur={event=>{if(open&&!root.current.contains(event.relatedTarget))setOpen(false)}}>
    <button ref={toggle} type="button" className="header-compact__toggle" disabled={busy} aria-expanded={open} aria-controls="header-compact-panel" onClick={()=>setOpen(value=>!value)}>
      <AppIcon name={open?'X':'Menu'} size={20}/>Menú
    </button>
    <ul id="header-compact-panel" className="header-compact__panel" hidden={!open}>
      {items.map(([k,l,icon])=><li key={k}><button type="button" disabled={busy} aria-current={current===k?'page':undefined} onClick={()=>{close(false);onSelect(k)}}><AppIcon name={icon} size={18}/>{l}</button></li>)}
      <li><button type="button" disabled={busy} onClick={()=>{close(false);onCall()}} aria-label="Llámanos 01419-1919. Copiar teléfono"><AppIcon name="Phone" size={18}/>Llámanos 01419-1919</button></li>
    </ul>
  </nav>
}

export default function Header(){
  const{view,go,setVf,sq,setSq,q,setQ,user,cart,sub,ad,favs,setM,toast,busy}=useStore()
  const{setAssistantOpen,handsFree}=useVoice()
  const immersive=view==='product'||view==='checkout'
  const n=cart.reduce((s,l)=>s+l.q,0)
  const copy=()=>{try{navigator.clipboard.writeText('01419-1919')}catch{}toast('✔ Teléfono 01419-1919 copiado')}
  const tb='bg-transparent text-white font-extrabold px-2 py-1 rounded-lg whitespace-nowrap'
  const place=ad?.text||(ad?.type==='delivery'?'dirección por completar':'')
  const delivery=ad?(ad.type==='delivery'?'Delivery: ':'Retiro: ')+place:'Elige entrega o retiro'
  const closeSearch=()=>{
    setQ('')
    setSq(false)
    requestAnimationFrame(()=>[...document.querySelectorAll('header button[aria-label="Buscar"]')].find(button=>button.getClientRects().length)?.focus())
  }
  const toggleSearch=()=>sq?closeSearch():setSq(true)
  return <header className="app-header sticky top-0 z-20">
    <div className="mobile-header">
      <div className={'mobile-header__main'+(immersive?' mobile-header__main--immersive':'')}>
        <button type="button" className="mobile-header__brand" disabled={busy} onClick={()=>go('home')} aria-label="Bembos, ir a inicio">BEMBOS</button>
        <button type="button" aria-label="Buscar" aria-expanded={sq} disabled={busy} onClick={toggleSearch}><AppIcon name="Search" size={21}/></button>
        <button id="mobile-accessibility" type="button" aria-label="Abrir accesibilidad (Alt + A)" disabled={busy} onClick={()=>setM({t:'a11y'})}><AppIcon name="Accessibility" size={22}/></button>
        {immersive&&<>
          <button type="button" aria-label={handsFree?'Abrir asistente, escucha activa':'Abrir asistente'} disabled={busy}
            onClick={()=>{setAssistantOpen(true);setM({t:'assistant'})}}><AppIcon name="Mic" size={21}/></button>
          <button type="button" aria-label={'Carrito, '+n+' '+(n===1?'producto':'productos')+', '+money(sub)} disabled={busy} onClick={()=>setM({t:'cart'})}><AppIcon name="ShoppingCart" size={21}/></button>
        </>}
      </div>
      <button type="button" className="mobile-header__location" disabled={busy} onClick={()=>setM({t:'addr'})}><AppIcon name="MapPin" size={18}/><span>{delivery}</span><AppIcon name="ChevronRight" size={16}/></button>
    </div>
    <div className="desktop-header header-main text-white border-b-2 border-line">
      <button className="text-3xl font-extrabold italic tracking-tighter text-white bg-transparent border-b-4 border-sun" disabled={busy} onClick={()=>{setVf('all');go('home')}} aria-label="Bembos, ir a inicio">BEMBOS</button>
      <nav aria-label="Principal" className="header-nav">
        {NAV.map(([k,l,icon])=><button key={k} disabled={busy} className={tb+' uppercase text-sm '+(view===k?'!text-sun underline':'')} aria-current={view===k?'page':undefined} onClick={()=>{setVf('all');go(k)}}><AppIcon name={icon} size={17}/>{l}</button>)}
      </nav>
      <CompactMenu items={NAV} current={view} busy={busy} onSelect={k=>{setVf('all');go(k)}} onCall={copy}/>
      <button className={tb+' header-search'} disabled={busy} aria-label="Buscar" aria-expanded={sq} onClick={toggleSearch}><AppIcon name="Search" size={18}/></button>
      <button className={tb+' header-call text-sm'} disabled={busy} onClick={copy} aria-label="Llámanos 01419-1919. Copiar teléfono"><AppIcon name="Phone" size={16}/> Llámanos <b className="text-sun">01419-1919</b></button>
      <button className={tb+' header-account text-sm'} disabled={busy} onClick={()=>go('login')}><AppIcon name="UserRound" size={17}/> <span className="header-greeting">Hola, </span><b className="text-sun">{user?user.n:'Iniciar Sesión'}</b></button>
      <button className="header-cart bg-sun text-black font-extrabold rounded-full px-4 py-2" disabled={busy} onClick={()=>setM({t:'cart'})} aria-label={'Carrito, '+n+' productos, '+money(sub)}><AppIcon name="ShoppingCart" size={18}/>{money(sub)}{n>0&&' ('+n+')'}</button>
    </div>
    {sq&&<div role="search" className="app-search flex gap-2 p-2 bg-soft"><input autoFocus className="field" aria-label="Buscar productos" placeholder="Buscar hamburguesa, combo…" value={q} onChange={e=>setQ(e.target.value)}/><button className="ghost" type="button" onClick={closeSearch}>Cerrar búsqueda</button></div>}
    <div className="desktop-header bg-soft flex flex-wrap items-center gap-2 px-4 py-2 text-sm border-b border-line">
      <button className="bg-sun text-black rounded-full px-3 py-1 font-extrabold inline-flex items-center gap-1.5" disabled={busy} onClick={()=>setM({t:'addr'})}><AppIcon name="MapPin" size={16}/>{ad?delivery:'¡Comienza tu pedido! Elige tu dirección'}</button>
      <span className="flex-1"/>
      <button className="link inline-flex items-center gap-1" onClick={()=>go('favs')}><AppIcon name="Heart" size={16}/> Mis Favoritos ({favs.length})</button>
      <button className="link inline-flex items-center gap-1" onClick={()=>setM({t:'track'})}><AppIcon name="MapPin" size={16}/> Sigue tu pedido</button>
    </div>
    {['home','menu','cat','login','promos','locales','favs','loy'].includes(view)&&<nav className="mobile-header__secondary" aria-label="Más opciones">
      <button type="button" onClick={()=>{setVf('all');go('promos')}}><AppIcon name="BadgePercent" size={16}/>Promos</button>
      <button type="button" onClick={()=>go('locales')}><AppIcon name="MapPin" size={16}/>Locales</button>
      <button type="button" onClick={()=>go('favs')}><AppIcon name="Heart" size={16}/>Favoritos</button>
      {view==='login'&&<><button type="button" onClick={()=>go('loy')}>Lealtad</button><button type="button" onClick={()=>setM({t:'track'})}>Mis pedidos</button></>}
    </nav>}
  </header>
}
