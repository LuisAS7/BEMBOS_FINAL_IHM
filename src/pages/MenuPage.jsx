import { useEffect, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { CATS, byCat } from '../data/products'
import Section from '../components/Section'
import AppIcon from '../components/AppIcon'

export default function MenuPage(){
  const{view,cat,setCat}=useStore()
  const[focusCat,setFocusCat]=useState(cat)
  useEffect(()=>setFocusCat(cat),[cat])
  const moveCategory=e=>{
    const index=CATS.findIndex(c=>c[0]===e.target.closest('button')?.dataset.cat)
    if(index<0)return
    let next=index
    if(e.key==='ArrowRight')next=(index+1)%CATS.length
    else if(e.key==='ArrowLeft')next=(index-1+CATS.length)%CATS.length
    else if(e.key==='Home')next=0
    else if(e.key==='End')next=CATS.length-1
    else return
    e.preventDefault()
    const key=CATS[next][0]
    setFocusCat(key)
    e.currentTarget.querySelector(`[data-cat="${key}"]`)?.focus()
  }
  if(view==='menu')return <div className="max-w-6xl mx-auto p-4"><h1 className="text-3xl font-extrabold my-3">Menú</h1>{CATS.map(c=><Section key={c[0]} title={c[1]} list={byCat(c[0])}/>)}</div>
  const current=CATS.find(c=>c[0]===cat)
  return <div className="max-w-6xl mx-auto p-4">
    <h1 className="category-page__title">{current[1]}</h1>
    <div className="category-filter" role="toolbar" aria-orientation="horizontal" aria-label="Filtrar por categoría" aria-describedby="category-keyboard-help" onKeyDown={moveCategory}><span id="category-keyboard-help" className="sr-only">Usa las flechas izquierda y derecha para recorrer categorías, Inicio y Fin para ir al extremo, y Enter o Espacio para seleccionar.</span>{CATS.map(c=><button key={c[0]} data-cat={c[0]} tabIndex={focusCat===c[0]?0:-1} className={'chip flex-none inline-flex items-center gap-2 '+(cat===c[0]?'!bg-brand !text-white':'')} aria-pressed={cat===c[0]} onFocus={()=>setFocusCat(c[0])} onClick={()=>{setCat(c[0]);setFocusCat(c[0])}}><AppIcon name={c[2]} size={17}/>{c[1]}{cat===c[0]&&<span className="sr-only">, seleccionada</span>}</button>)}</div>
    <Section title="Productos disponibles" list={byCat(cat)}/>
  </div>
}
