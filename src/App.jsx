import { useEffect } from 'react'
import { A11yProvider } from './context/A11yContext'
import { StoreProvider, useStore } from './context/StoreContext'
import { VoiceProvider, useVoice } from './context/VoiceContext'
import Header from './components/Header'
import Footer from './components/Footer'
import Fabs from './components/Fabs'
import ModalHost from './components/ModalHost'
import VoiceAssistant from './components/VoiceAssistant'
import MobileNavigation from './components/mobile/MobileNavigation'
import Toasts from './components/Toasts'
import Home from './pages/Home'
import MenuPage from './pages/MenuPage'
import Promos from './pages/Promos'
import Favs from './pages/Favs'
import Locales from './pages/Locales'
import Login from './pages/Login'
import Lealtad from './pages/Lealtad'
import SearchResults from './pages/SearchResults'
import ProductBuilderPage from './pages/ProductBuilderPage'
import CheckoutPage from './pages/CheckoutPage'
import { stopSpeaking, useA11y } from './context/A11yContext'

const PAGES={home:Home,menu:MenuPage,cat:MenuPage,promos:Promos,favs:Favs,locales:Locales,login:Login,loy:Lealtad,product:ProductBuilderPage,checkout:CheckoutPage}

function Shell(){
  const{view,q,m,setM}=useStore(),{a}=useA11y(),{speakResponse,handsFree}=useVoice()
  useEffect(()=>{const k=e=>{if(e.altKey&&e.key.toLowerCase()==='a'&&m?.t!=='quick-edit'){e.preventDefault();setM({t:'a11y'})}};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)},[m,setM])
  useEffect(()=>{
    if(!a.hoverRead||handsFree)return
    let timer,lastPointerTarget,lastFocusTarget
    const readTarget=e=>{
      if(!(e.target instanceof Element))return
      if(e.target.closest('#voice-assistant,[aria-live="polite"],[aria-live="assertive"],[role="status"],[role="alert"]'))return
      const scope=e.target.closest('[role="dialog"][aria-modal="true"]')||e.target.closest('#main')
      if(!scope)return
      const target=e.target.closest('[data-speech-read]')||e.target.closest('h1,h2,h3,h4,p,a,button,input,label,summary,li,img:not([aria-hidden="true"])')
      if(!target||!scope.contains(target))return
      if(e.type==='pointerover'&&target===lastPointerTarget)return
      if(e.type==='focusin'&&target===lastFocusTarget)return
      const text=(target.dataset.speechRead||target.getAttribute('aria-label')||target.getAttribute('alt')||target.labels?.[0]?.innerText||target.innerText||'').trim()
      if(!text)return
      if(e.type==='pointerover')lastPointerTarget=target
      else lastFocusTarget=target
      window.clearTimeout(timer)
      stopSpeaking(false)
      timer=window.setTimeout(()=>speakResponse(text.slice(0,500)),140)
    }
    document.addEventListener('pointerover',readTarget)
    document.addEventListener('focusin',readTarget)
    return()=>{window.clearTimeout(timer);stopSpeaking(false);document.removeEventListener('pointerover',readTarget);document.removeEventListener('focusin',readTarget)}
  },[a.hoverRead,handsFree,speakResponse])
  const Page=q.trim()?SearchResults:PAGES[view]
  return <>
    <div className={'app-shell'+(view==='product'||view==='checkout'?' app-shell--immersive':'')} inert={m?'':undefined}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-sun focus:text-black focus:p-2 z-50">Saltar al contenido</a>
      <Header/>
      <main id="main" tabIndex={-1} className="outline-none min-h-[60vh]"><Page/></main>
      <Footer/><Fabs/>{!m&&<div className="desktop-assistant"><VoiceAssistant/></div>}
      <MobileNavigation/>
    </div>
    <ModalHost/>
    <Toasts/>
  </>
}
export default function App(){return <A11yProvider><StoreProvider><VoiceProvider><Shell/></VoiceProvider></StoreProvider></A11yProvider>}
