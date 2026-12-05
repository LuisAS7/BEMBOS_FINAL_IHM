import { useEffect, useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { P, CATS, byCat } from '../data/products'
import Section from '../components/Section'
import AppIcon from '../components/AppIcon'
import ReferenceImage from '../components/ReferenceImage'

const CATEGORY_IMAGES={
  black:'/products/category-burger.png',
  epica:'/products/category-burger.png',
  promos:'/products/category-combo.svg',
  combos:'/products/category-combo.svg',
  hamb:'/products/category-burger.png',
  menus:'/products/category-combo.svg',
  comp:'/products/category-fries.png',
  pollo:'/products/category-chicken.svg',
  lonch:'/products/category-combo.svg'
}

const ROTATION_MS=15000
const prefersReducedMotion=()=>typeof window!=='undefined'&&Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

export default function Home(){
  const{go,openProduct,setVf,cat}=useStore()
  const[i,setI]=useState(0),[ld,setLd]=useState(true),sc=useRef()
  const[playing,setPlaying]=useState(()=>!prefersReducedMotion())
  const[hold,setHold]=useState(false)
  const[announce,setAnnounce]=useState(false)
  useEffect(()=>{const t=setTimeout(()=>setLd(false),700);return()=>clearTimeout(t)},[])
  const S=[
    ['BLACK WEEK','50% DTO. en combos regulares · válido en web, app y call center','Compra aquí',()=>go('cat','black'),'/products/burger-combo.jpg'],
    ['Combo Extrema Black','Hamburguesa + papas + gaseosa por S/ 17.90','Personalizar combo',()=>openProduct(P[0]),'/products/burger-bacon.jpg'],
    ['Promos para 2','Desde S/ 19.90 para compartir','Ver promos',()=>{setVf('2');go('promos')},'/products/burger-classic.jpg']]
  const s=S[i]
  useEffect(()=>{
    if(!playing||hold)return
    const timer=window.setTimeout(()=>{setAnnounce(false);setI(value=>(value+1)%S.length)},ROTATION_MS)
    return()=>window.clearTimeout(timer)
  },[playing,hold,i,S.length])
  const show=index=>{setAnnounce(true);setI((index+S.length)%S.length)}
  // Flechas del teclado entre indicadores: sustituyen a los botones anterior y siguiente.
  const moveDot=event=>{
    const delta={ArrowRight:1,ArrowLeft:-1}[event.key]
    if(!delta)return
    event.preventDefault()
    const next=(i+delta+S.length)%S.length
    show(next)
    event.currentTarget.children[next]?.focus()
  }
  const scrollCategories=direction=>sc.current?.scrollBy({left:direction*sc.current.clientWidth*.8,behavior:prefersReducedMotion()?'auto':'smooth'})
  const more=(v,c)=><button className="link text-sm text-brand" onClick={()=>c?go('cat',c):go(v)}>Ver todo</button>
  return <div className="max-w-6xl mx-auto p-4">
    <h1 className="sr-only">Bembos · Inicio</h1>
    <section aria-label="Promociones destacadas" aria-roledescription="carrusel" className="promo-carousel"
      onMouseEnter={()=>setHold(true)} onMouseLeave={()=>setHold(false)}
      onFocus={()=>setHold(true)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setHold(false)}}>
      <div className="promo-carousel__stage">
      <div className="promo-hero relative rounded-2xl border-2 border-line p-8 min-h-[250px] flex flex-col justify-center gap-3 text-white bg-gradient-to-br from-[#05021f] to-brand"
        role="group" aria-roledescription="diapositiva" aria-label={`${i+1} de ${S.length}: ${s[0]}`} aria-live={announce?'polite':'off'}>
        <img className="promo-hero__photo" src={s[4]} alt="" aria-hidden="true"/>
        <span className="promo-hero__shade" aria-hidden="true"/>
        <h2 className="text-4xl md:text-6xl font-extrabold italic [overflow-wrap:break-word]">{s[0]}</h2><p>{s[1]}</p>
        <button className="self-start bg-alert text-onalert border-2 border-line rounded-lg px-5 py-2 font-extrabold min-h-[48px]" onClick={s[3]}>{s[2]}</button>
      </div>
        <button type="button" className="promo-carousel__play" aria-label={playing?'Pausar rotación':'Reanudar rotación'} title={playing?'Pausar rotación':'Reanudar rotación'} onClick={()=>setPlaying(value=>!value)}>
          <AppIcon name={playing?'Pause':'Play'} size={18}/>
        </button>
      </div>
      <div className="promo-carousel__controls">
        <div className="promo-carousel__dots" role="group" aria-label="Elegir promoción" onKeyDown={moveDot}>
          {S.map((slide,k)=><button type="button" key={k} className="promo-carousel__dot" aria-label={`Promoción ${k+1} de ${S.length}: ${slide[0]}`} aria-current={k===i?'true':undefined} onClick={()=>show(k)}><span aria-hidden="true"/></button>)}
        </div>
      </div>
    </section>
    <div className="category-strip">
      <div ref={sc} role="group" aria-label="Categorías de menú" className="category-strip__list">
        {CATS.map(c=><button key={c[0]} onClick={()=>go('cat',c[0])} aria-pressed={cat===c[0]} className="category-card">
          <span className="category-card__media" aria-hidden="true"><ReferenceImage src={CATEGORY_IMAGES[c[0]]} alt="" label={c[1]} className="category-card__image"/></span>
          <span className="category-card__label">{c[1]}</span>
          {cat===c[0]&&<span className="sr-only">Seleccionada</span>}
        </button>)}
      </div>
      <button type="button" className="category-strip__arrow category-strip__arrow--prev" aria-label="Categorías anteriores" title="Categorías anteriores" tabIndex={-1} onClick={()=>scrollCategories(-1)}><AppIcon name="ChevronLeft" size={20}/></button>
      <button type="button" className="category-strip__arrow category-strip__arrow--next" aria-label="Categorías siguientes" title="Categorías siguientes" tabIndex={-1} onClick={()=>scrollCategories(1)}><AppIcon name="ChevronRight" size={20}/></button>
    </div>
    {ld?<div role="status">
      <span className="sr-only">Cargando productos</span>
      <div className="grid-p" aria-hidden="true">{[1,2,3,4].map(k=><div key={k} className="h-52 rounded-2xl bg-line animate-pulse"/>)}</div>
    </div>:<>
      <Section title="Black Week" list={P.filter(p=>p.c==='black')} right={more('cat','black')}/>
      <Section title="Promos Exclusivas" list={P.filter(p=>p.c==='promos').slice(0,5)} right={more('promos')}/>
      <Section title="Las mejores hamburguesas" list={byCat('hamb')}/>
    </>}
  </div>
}
