import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { money } from '../data/products'
import AppIcon from './AppIcon'
import { productHasLimitedOptions, productUnavailable } from '../data/availability'

export default function ProductCard({p}){
  const{favs,fav,openProduct,ad}=useStore()
  const soldOut=productUnavailable(ad,p.id)
  const limited=productHasLimitedOptions(ad,p.id)
  const[imageError,setImageError]=useState(false)
  const f=favs.includes(p.id),d=p.o?Math.round((1-p.p/p.o)*100):0
  const category=p.c==='black'?'Black Week':p.c==='promos'?(p.t==='2'?'Promos para 2':'Promo exclusiva'):p.c==='epica'?'Épica Extrema':p.c==='comp'?'Complemento':p.c==='pollo'?'Pollo':p.c==='lonch'?'Loncherita':'Bembos'
  const configure=()=>openProduct(p)
  return <article className="card group relative overflow-hidden">
    <div className="product-art relative rounded-xl bg-gradient-to-br from-[#fff2bf] via-[#f5b758] to-[#e8462c] grid place-items-center overflow-hidden">
      {!imageError?<img className="product-art__photo" src={p.image} alt={'Foto referencial: '+p.n} loading="lazy" onError={()=>setImageError(true)}/>:<div className="product-art__fallback" role="img" aria-label={'Imagen no disponible: '+p.n}><AppIcon name="Sandwich" size={58}/></div>}
      <span className="product-art__shade" aria-hidden="true"/>
      <span className="absolute left-2 top-2 bg-white/95 text-brand text-[.68rem] font-extrabold px-2.5 py-1 rounded-full shadow">{category}</span>
      <span className="absolute bottom-2 left-2 bg-brand text-white text-[.65rem] font-black tracking-[.15em] px-2 py-1 rounded">BEMBOS</span>
      {d>0&&<span className="absolute top-2 right-2 bg-alert text-onalert text-xs font-extrabold px-2 py-1 rounded-full border border-line">-{d}%</span>}
    </div>
    <div className="product-card__head">
      <div className="min-w-0">
        <h3 className="product-card__title"><button className="link" onClick={configure}>{p.n}</button></h3>
        <p className="product-card__desc">{p.d}</p>
      </div>
      <button className={'favorite-button '+(f?'is-favorite':'')} aria-pressed={f} aria-label={(f?'Quitar de favoritos: ':'Agregar a favoritos: ')+p.n} onClick={()=>fav(p.id)}><AppIcon name="Heart" size={20} fill={f?'currentColor':'none'}/></button>
    </div>
    <p id={'product-card-hint-'+p.id} className={soldOut||limited?'stock-note':'sr-only'}>
      {soldOut?'Agotado en este local':limited?'Algunas opciones no están disponibles en este local':'Personaliza las opciones antes de agregar'}
    </p>
    <div className="product-card__buy">
      <div className="product-card__price">
        {p.o>0&&<p className="text-xs text-muted"><span className="sr-only">Precio regular </span><s>{money(p.o)}</s></p>}
        <p className="product-card__amount"><span className="sr-only">Precio </span>{money(p.p)}</p>
      </div>
      <button type="button" className="product-card__add" aria-label={'Agregar '+p.n} aria-describedby={'product-card-hint-'+p.id} onClick={configure}><AppIcon name="Plus" size={18} strokeWidth={2.5}/><span>Agregar</span></button>
    </div>
  </article>
}
