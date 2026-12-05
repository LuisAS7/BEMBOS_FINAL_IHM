import { useEffect, useRef, useState } from 'react'
import AppIcon from './AppIcon'

const TILE=256
// Proveedor de teselas. Por defecto OpenStreetMap; con VITE_MAPTILER_API_KEY se usa MapTiler Cloud.
// La clave de VITE_ queda visible en el código publicado: debe restringirse por dominio en MapTiler.
const MAPTILER_KEY=import.meta.env?.VITE_MAPTILER_API_KEY
export const TILE_PROVIDER=MAPTILER_KEY
  ?{name:'MapTiler',url:(z,x,y)=>`https://api.maptiler.com/maps/streets-v2/256/${z}/${x}/${y}.png?key=${MAPTILER_KEY}`,
    attribution:[['MapTiler','https://www.maptiler.com/copyright/'],['OpenStreetMap','https://www.openstreetmap.org/copyright']]}
  :{name:'OpenStreetMap',url:(z,x,y)=>`https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
    attribution:[['OpenStreetMap','https://www.openstreetmap.org/copyright']]}
const MIN_ZOOM=13,MAX_ZOOM=17
const STEP=16

// Proyección Web Mercator (la misma que usan las teselas de OpenStreetMap).
const project=({lat,lon},zoom)=>{
  const scale=TILE*2**zoom,sin=Math.sin(lat*Math.PI/180)
  return {x:(lon+180)/360*scale,y:(0.5-Math.log((1+sin)/(1-sin))/(4*Math.PI))*scale}
}
const unproject=({x,y},zoom)=>{
  const scale=TILE*2**zoom,n=Math.PI-2*Math.PI*y/scale
  return {lat:Number((180/Math.PI*Math.atan(Math.sinh(n))).toFixed(5)),lon:Number((x/scale*360-180).toFixed(5))}
}

/**
 * Mapa de entrega con teselas de OpenStreetMap. La vista se centra siempre en el distrito elegido,
 * así que las teselas que se piden solo dependen del distrito y del zoom: el punto elegido no sale del navegador.
 * Se puede marcar con clic o toque, arrastrar el pin o moverlo con las flechas del teclado.
 */
export default function DeliveryMap({center,point,districtLabel,onChange}){
  const surface=useRef(null)
  const[size,setSize]=useState({width:600,height:288})
  const[zoom,setZoom]=useState(15)
  // checking → ok | error. Tras un error no se reintenta solo: solo con el botón Reintentar.
  const[tiles_,setTileState]=useState({status:'checking',attempt:0})
  const[drag,setDrag]=useState(null)
  useEffect(()=>{
    const element=surface.current
    if(!element)return
    const measure=()=>setSize({width:element.clientWidth||600,height:element.clientHeight||288})
    measure()
    const observer=new ResizeObserver(measure)
    observer.observe(element)
    return()=>observer.disconnect()
  },[])
  const middle=project(center,zoom)
  const origin={x:middle.x-size.width/2,y:middle.y-size.height/2}
  const toView=coords=>{const p=project(coords,zoom);return {x:p.x-origin.x,y:p.y-origin.y}}
  const fromView=({x,y})=>unproject({x:x+origin.x,y:y+origin.y},zoom)
  const clampView=({x,y})=>({x:Math.min(size.width-12,Math.max(12,x)),y:Math.min(size.height-12,Math.max(24,y))})
  const pin=drag||toView(point)
  const visible=pin.x>=0&&pin.y>=0&&pin.x<=size.width&&pin.y<=size.height
  const tiles=[]
  const count=2**zoom
  const centerTile=`${zoom}/${Math.floor(middle.x/TILE)}/${Math.floor(middle.y/TILE)}`
  const failedAttempt=useRef(-1)
  useEffect(()=>{
    // Comprueba una tesela antes de pintar: un 403 de la política de uso devuelve una imagen que el navegador no trata como error.
    if(failedAttempt.current===tiles_.attempt)return
    let active=true
    const fail=()=>{if(!active)return;failedAttempt.current=tiles_.attempt;setTileState(current=>({...current,status:'error'}))}
    const[z,x,y]=centerTile.split('/')
    setTileState(current=>({...current,status:'checking'}))
    fetch(TILE_PROVIDER.url(z,x,y),{mode:'cors',referrerPolicy:'strict-origin-when-cross-origin'})
      .then(response=>{if(!response.ok)return fail();if(active)setTileState(current=>({...current,status:'ok'}))})
      .catch(fail)
    return()=>{active=false}
  },[centerTile,tiles_.attempt])
  const tilesFailed=tiles_.status==='error'
  for(let tx=Math.floor(origin.x/TILE);tx<=Math.floor((origin.x+size.width)/TILE);tx++)
    for(let ty=Math.floor(origin.y/TILE);ty<=Math.floor((origin.y+size.height)/TILE);ty++)
      if(ty>=0&&ty<count)tiles.push({tx,ty,left:tx*TILE-origin.x,top:ty*TILE-origin.y})
  const local=event=>{
    const bounds=surface.current.getBoundingClientRect()
    return clampView({x:event.clientX-bounds.left,y:event.clientY-bounds.top})
  }
  const placeAt=event=>{
    if(event.target.closest('button,a'))return
    onChange(fromView(local(event)),'Punto de entrega marcado en el mapa.')
  }
  const nudge=event=>{
    const vectors={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
    const vector=vectors[event.key]
    if(!vector)return
    event.preventDefault()
    const distance=event.shiftKey?STEP*4:STEP
    const next=clampView({x:pin.x+vector[0]*distance,y:pin.y+vector[1]*distance})
    onChange(fromView(next),'Punto de entrega movido.')
  }
  const retry=()=>setTileState(current=>({status:'checking',attempt:current.attempt+1}))
  return <div className="delivery-map">
    <div ref={surface} className={'delivery-map__surface'+(tilesFailed?' is-offline':'')} data-district={districtLabel} data-zoom={zoom} onClick={placeAt}
      onPointerMove={event=>{if(drag)setDrag(local(event))}}>
      <div className="checkout-map__fallback" aria-hidden="true">
        <span className="checkout-map__park">Parque</span><span className="checkout-map__street">Av. Principal</span><span className="checkout-map__district">{districtLabel}</span>
      </div>
      {tiles_.status==='ok'&&<div className="delivery-map__tiles" aria-hidden="true">
        {tiles.map(tile=><img key={zoom+'/'+tile.tx+'/'+tile.ty} alt="" draggable="false"
          src={TILE_PROVIDER.url(zoom,((tile.tx%count)+count)%count,tile.ty)}
          style={{left:tile.left,top:tile.top}} onError={()=>{failedAttempt.current=tiles_.attempt;setTileState(current=>({...current,status:'error'}))}}/>)}
      </div>}
      {visible&&<button type="button" className="checkout-map__pin" style={{left:pin.x,top:pin.y}}
        aria-label="Punto de entrega. Usa las flechas para moverlo; Mayúsculas y flecha para pasos largos."
        onKeyDown={nudge}
        onPointerDown={event=>{event.stopPropagation();event.currentTarget.setPointerCapture(event.pointerId);setDrag(local(event))}}
        onPointerUp={event=>{if(!drag)return;const next=local(event);setDrag(null);onChange(fromView(next),'Punto de entrega actualizado.')}}
        onPointerCancel={()=>setDrag(null)}
        onClick={event=>event.stopPropagation()}>
        <AppIcon name="MapPin" size={30}/>
      </button>}
      <div className="delivery-map__zoom" role="group" aria-label="Zoom del mapa">
        <button type="button" aria-label="Acercar mapa" title="Acercar" disabled={zoom>=MAX_ZOOM} onClick={()=>setZoom(value=>Math.min(MAX_ZOOM,value+1))}><AppIcon name="ZoomIn" size={19}/></button>
        <button type="button" aria-label="Alejar mapa" title="Alejar" disabled={zoom<=MIN_ZOOM} onClick={()=>setZoom(value=>Math.max(MIN_ZOOM,value-1))}><AppIcon name="ZoomOut" size={19}/></button>
      </div>
      <p className="checkout-map__coordinates" aria-live="polite">{point.lat.toFixed(5)}, {point.lon.toFixed(5)}</p>
      <p className="delivery-map__attribution">{TILE_PROVIDER.attribution.map(([label,href],index)=><span key={label}>{index?' ':''}© <a href={href} target="_blank" rel="noreferrer">{label}</a></span>)}</p>
    </div>
    {!visible&&<p className="delivery-map__hint" role="status">El punto de entrega quedó fuera de la vista. Aleja el mapa para verlo.</p>}
    {tilesFailed&&<div className="delivery-map__error" role="status">
      <p>El mapa no está disponible ahora. Puedes continuar con la dirección y el distrito; el punto sobre la vista simplificada es opcional.</p>
      <button type="button" className="ghost inline-flex items-center gap-2" onClick={retry}><AppIcon name="RotateCcw" size={16}/>Reintentar mapa</button>
    </div>}
  </div>
}
