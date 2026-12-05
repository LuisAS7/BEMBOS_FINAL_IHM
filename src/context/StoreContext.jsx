import { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { useLS } from './useLS'
import { COUP } from '../data/products'
import { cartAvailability, configurationAvailability } from '../data/availability'
import { repairCartKeys, replaceCartItem, restoreCartItem } from './cartItems'
import { editLine } from './quickEdit'
const Ctx=createContext()
export const useStore=()=>useContext(Ctx)
export function StoreProvider({children}){
  // navegación
  const[view,setView]=useState('home'),[cat,setCat]=useState('black'),[vf,setVf]=useState('all'),[q,setQ]=useState(''),[sq,setSq]=useState(false),[m,setM]=useState(null),[product,setProduct]=useState(null),[productReturn,setProductReturn]=useState(null),[cartEditKey,setCartEditKey]=useState(null)
  const[voiceLocaleQuery,setVoiceLocaleQuery]=useState(''),[voiceLocaleDispatch,setVoiceLocaleDispatch]=useState('')
  // datos persistentes
  const[cart,setCart]=useLS('bb_cart',[],repairCartKeys),[favs,setFavs]=useLS('bb_favs',[]),[ad,setAd]=useLS('bb_ad',null),[orders,setOrders]=useLS('bb_orders',[]),[loy,setLoy]=useLS('bb_loy',{e:0,s:0})
  const[user,setUser]=useState(null)
  const[coupon,setCoupon]=useState(''),[undo,setUndo]=useState(null),[busy,setBusy]=useState(false),[toasts,setToasts]=useState([])
  useEffect(()=>{
    try{
      localStorage.removeItem('bb_users')
      localStorage.removeItem('bb_user')
    }catch{
      // La cuenta de prueba también funciona si el navegador bloquea el almacenamiento.
    }
  },[])
  const dismissToast=useCallback(id=>setToasts(t=>t.filter(z=>z.id!==id)),[])
  const toast=useCallback((message,{type,action}={})=>{
    const text=String(message)
    const kind=type||(text.startsWith('✔')?'success':'info')
    const id=Math.random()
    setToasts(t=>[...t.slice(-2),{id,x:text.replace(/^✔\s*/,''),type:kind,action}])
    setTimeout(()=>setToasts(t=>t.filter(z=>z.id!==id)),kind==='error'||kind==='warning'||action?8000:5000)
  },[])
  const go=(v,c)=>{setCartEditKey(null);setProductReturn(null);setView(v);if(c)setCat(c);setM(null);setQ('');setSq(false);window.scrollTo(0,0);setTimeout(()=>document.getElementById('main')?.focus(),50)}
  const openProduct=p=>{setCartEditKey(null);setProduct(p);setProductReturn({view,cat,q,sq});setView('product');setM(null);setQ('');setSq(false);window.scrollTo(0,0);setTimeout(()=>document.getElementById('product-page-title')?.focus(),50)}
  const startCartEdit=(line,p)=>{
    setCartEditKey(line.k);setProduct(p);setProductReturn({view,cat,q,sq,returnToCart:true})
    setView('product');setM(null);setQ('');setSq(false);window.scrollTo(0,0)
    setTimeout(()=>document.getElementById('product-page-title')?.focus(),50)
  }
  const backFromProduct=()=>{
    const target=productReturn||{view:'menu',cat:'black',q:'',sq:false}
    setView(target.view);setCat(target.cat);setQ(target.q);setSq(target.sq)
    setM(cartEditKey||target.returnToCart?{t:'cart'}:null)
    setProductReturn(null);setCartEditKey(null);window.scrollTo(0,0)
    setTimeout(()=>document.getElementById('main')?.focus(),50)
  }
  const add=(p,o,{notify=true}={})=>{
    if(!o){openProduct(p);return}
    if(configurationAvailability(ad,p,o.selection).length){
      if(notify)toast('Revisa las opciones agotadas para este local antes de guardar.',{type:'warning'})
      return false
    }
    const u=o.u??p.p,qn=o.q??1,ot=o.o||'',selection=o.selection??null
    const mode=o.mode!==undefined?o.mode:ad?.type??null
    const address=o.address!==undefined?o.address:ad
    if(cartEditKey){
      const k=p.id+'|'+ot
      const result=replaceCartItem(cart,cartEditKey,{k,id:p.id,n:p.n,u,q:qn,o:ot,selection,mode,address},`${k}|edit-${Date.now()}`)
      if(!result.found){toast('No se pudo actualizar: el producto ya no está en el carrito.',{type:'error'});setCartEditKey(null);return false}
      setCart(result.cart)
      const target=productReturn||{view:'home',cat:'black',q:'',sq:false}
      setView(target.view);setCat(target.cat);setQ(target.q);setSq(target.sq);setM({t:'cart'})
      setProductReturn(null);setCartEditKey(null);window.scrollTo(0,0)
      toast('✔ Cambios guardados: '+p.n)
      return true
    }
    const k=p.id+'|'+ot
    setCart(c=>restoreCartItem(c,{k,id:p.id,n:p.n,u,q:qn,o:ot,selection,mode,address}))
    if(notify)toast('✔ Agregado: '+p.n,typeof notify==='object'?notify:undefined)
    return true
  }
  const addAssistantOrder=(p,options)=>{
    if(busy||cartEditKey)return false
    return add(p,options,{notify:false})
  }
  const saveQuickEdit=(original,p,selection,quantity,nextLocation)=>{
    if(busy)return {ok:false,error:'Espera a que termine el procesamiento.'}
    const result=editLine(cart,original,p,selection,quantity,nextLocation||ad)
    if(result.ok){
      setCart(result.cart)
      if(nextLocation)setAd(nextLocation)
      setM({t:'cart',focusKey:result.key})
      toast('✔ Edición guardada: '+p.n)
    }
    return result
  }
  const qty=(k,d)=>setCart(c=>c.map(l=>l.k===k?{...l,q:Math.max(1,l.q+d)}:l))
  const rm=k=>{setUndo(cart.find(z=>z.k===k));setCart(c=>c.filter(z=>z.k!==k))}
  const restore=()=>{if(undo){setCart(c=>restoreCartItem(c,undo));setUndo(null);toast('✔ Producto recuperado: '+undo.n)}}
  const rmId=id=>setCart(c=>c.filter(l=>l.id!==id))
  const fav=id=>setFavs(f=>f.includes(id)?f.filter(z=>z!==id):[...f,id])
  const sub=cart.reduce((s,l)=>s+l.u*l.q,0),cp=COUP[coupon]
  const disc=cp&&(!cp.min||sub>=cp.min)?(cp.p?sub*cp.p:Math.min(cp.f,sub)):0
  const ship=ad&&ad.type==='delivery'&&sub>0&&sub-disc<50?5:0,total=sub-disc+ship
  const step=d=>setOrders(o=>o.map((x,i)=>i?x:{...x,s:Math.min(3,Math.max(0,x.s+d))}))
  const stockIssues=cartAvailability(cart,ad)
  const beginCheckout=()=>{
    if(!cart.length||stockIssues.length)return false
    setCartEditKey(null);setProductReturn(null)
    setBusy(false);setM(null);setView('checkout');setQ('');setSq(false);window.scrollTo(0,0)
    setTimeout(()=>document.getElementById('checkout-title')?.focus(),50)
    return true
  }
  const completeCheckout=details=>{
    if(!cart.length){toast('No se pudo confirmar: el carrito está vacío',{type:'error'});setBusy(false);return null}
    if(stockIssues.length){toast('Revisa la disponibilidad de los productos del carrito.',{type:'warning'});setBusy(false);return null}
    const code='BEM-'+Math.random().toString(36).slice(2,7).toUpperCase()
    const items=cart.map(({k,id,n,u,q,o,selection})=>({k,id,n,u,q,o,selection}))
    const order={code,total,s:0,email:details.email,delivery:ad?{...ad}:null,paymentMethod:details.paymentMethod,receiptType:details.receiptType,items}
    setOrders(previous=>[order,...previous]);setLoy(l=>({...l,e:l.e+Math.floor(total)}))
    setCart([]);setUndo(null);setCoupon('');setBusy(false);setView('home');setQ('');setSq(false);setM({t:'track'})
    toast('✔ Pedido '+code+' confirmado')
    return code
  }
  const cartEditItem=cart.find(line=>line.k===cartEditKey)||null
  const value={view,cat,setCat,vf,setVf,q,setQ,sq,setSq,m,setM,go,product,openProduct,startCartEdit,cartEditItem,isEditingCartItem:!!cartEditKey,backFromProduct,cart,add,addAssistantOrder,saveQuickEdit,stockIssues,qty,rm,rmId,undo,restore,favs,fav,user,setUser,ad,setAd,orders,step,loy,setLoy,coupon,setCoupon,sub,disc,ship,total,beginCheckout,completeCheckout,busy,setBusy,toasts,toast,dismissToast,voiceLocaleQuery,setVoiceLocaleQuery,voiceLocaleDispatch,setVoiceLocaleDispatch}
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
