import { useStore } from '../context/StoreContext'
import { money } from '../data/products'
import AppIcon from './AppIcon'
import Modal from './Modal'

const compact=()=>typeof window!=='undefined'&&Boolean(window.matchMedia?.('(max-width: 760px)').matches)

/** Confirmación contextual tras agregar un producto personalizado. */
export default function AddedModal({item}){
  const{setM,sub,cart,backFromProduct}=useStore()
  const units=cart.reduce((total,line)=>total+line.q,0)
  return <Modal t="Producto agregado al carrito" presentation={compact()?'sheet':undefined} assistant={false} initialFocusId="added-view-cart" x={()=>setM(null)}
    actions={<div className="added-modal__actions">
      <button type="button" className="ghost" onClick={backFromProduct}>Seguir comprando</button>
      <button type="button" id="added-view-cart" className="btn btn-sun" onClick={()=>setM({t:'cart'})}><AppIcon name="ShoppingCart" size={18}/>Ver carrito</button>
    </div>}>
    <div className="added-modal">
      <p className="added-modal__status"><AppIcon name="CircleCheck" size={22}/>Se agregó correctamente</p>
      <div className="added-modal__product">
        <img src={item.image||'/products/burger-combo.jpg'} alt=""/>
        <div className="min-w-0">
          <h3>{item.name}</h3>
          {item.details.length>0&&<p className="added-modal__details">{item.details.join(' · ')}</p>}
          <p className="added-modal__line"><span>Cantidad: {item.quantity}</span><b>{money(item.total)}</b></p>
        </div>
      </div>
      <p className="added-modal__subtotal"><span>Subtotal del carrito ({units} {units===1?'producto':'productos'})</span><b>{money(sub)}</b></p>
    </div>
  </Modal>
}
