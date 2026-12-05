import { useStore } from '../context/StoreContext'

const FH=[['Sobre este prototipo','about'],['Comprobante electrónico','comp'],['Términos y condiciones','terms'],['Términos de promociones','promo'],['Datos personales','priv'],['Derechos ARCO','arco'],['Política de cookies','cookies'],['Declaración de accesibilidad','acc']]
export default function Footer(){
  const{go,setVf,setM}=useStore()
  const FT=[['Promos Exclusivas',()=>{setVf('all');go('promos')}],['Combos',()=>go('cat','combos')],['Hamburguesas',()=>go('cat','hamb')],['Bembos Menú',()=>go('menu')],['Complementos',()=>go('cat','comp')],['Pollo',()=>go('cat','pollo')],['Loncheritas',()=>go('cat','lonch')]]
  return <footer className="site-footer bg-soft mt-8 p-6"><div className="max-w-6xl mx-auto grid gap-6 grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] [overflow-wrap:anywhere]">
    <div><b className="text-2xl italic text-brand">BEMBOS</b><p className="text-xs text-muted mt-2">Prototipo académico no oficial · 2026.</p></div>
    <nav aria-label="Productos"><b>Nuestros productos</b><ul className="grid gap-1 mt-2">{FT.map(([l,f])=><li key={l}><button className="link text-sm font-semibold" onClick={f}>{l}</button></li>)}</ul></nav>
    <nav aria-label="Ayuda"><b>Ayuda</b><ul className="grid gap-1 mt-2">{FH.map(([l,k])=><li key={k}><button className="link text-sm font-semibold" onClick={()=>setM({t:'info',k})}>{l}</button></li>)}</ul></nav>
    <div><b>Libro de Reclamaciones</b><div className="mt-2"><button className="ghost" onClick={()=>setM({t:'info',k:'reclamos'})}>📖 Abrir libro</button></div></div>
  </div></footer>
}
