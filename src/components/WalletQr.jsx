const SIZE=25
const BRAND={Yape:{color:'#742284',text:'#fff'},Plin:{color:'#00a9c7',text:'#002b33'}}

// Patrón estático y determinista con la forma de un QR. No codifica datos: no es escaneable.
function modules(seed){
  let state=[...seed].reduce((value,char)=>(value*31+char.charCodeAt(0))>>>0,7)
  const random=()=>{state=(state*1664525+1013904223)>>>0;return state/2**32}
  const finder=(x,y)=>[[0,0],[SIZE-7,0],[0,SIZE-7]].some(([fx,fy])=>x>=fx-1&&x<=fx+7&&y>=fy-1&&y<=fy+7)
  const cells=[]
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
    if(finder(x,y))continue
    if(x>=10&&x<=14&&y>=10&&y<=14)continue
    if(random()<.47)cells.push([x,y])
  }
  return cells
}

const Finder=({x,y,color})=><g>
  <rect x={x} y={y} width="7" height="7" rx="1.2" fill={color}/>
  <rect x={x+1} y={y+1} width="5" height="5" rx=".8" fill="#fff"/>
  <rect x={x+2} y={y+2} width="3" height="3" rx=".5" fill={color}/>
</g>

export default function WalletQr({wallet}){
  const brand=BRAND[wallet]||BRAND.Yape
  return <figure className="wallet-qr" style={{'--wallet':brand.color,'--wallet-text':brand.text}}>
    <figcaption className="wallet-qr__brand">{wallet}</figcaption>
    <svg viewBox={`-2 -2 ${SIZE+4} ${SIZE+4}`} role="img" aria-label={`QR ilustrativo de ${wallet}. No se puede escanear.`}>
      <rect x="-2" y="-2" width={SIZE+4} height={SIZE+4} rx="2" fill="#fff"/>
      {modules(wallet).map(([x,y])=><rect key={x+'-'+y} x={x} y={y} width="1" height="1" fill={brand.color}/>)}
      <Finder x={0} y={0} color={brand.color}/><Finder x={SIZE-7} y={0} color={brand.color}/><Finder x={0} y={SIZE-7} color={brand.color}/>
      <rect x="10" y="10" width="5" height="5" rx="1.2" fill={brand.color}/>
    </svg>
    <span className="wallet-qr__label">QR ilustrativo · no escaneable</span>
  </figure>
}
