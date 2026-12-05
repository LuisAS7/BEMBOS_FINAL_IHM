import { money } from '../data/products'
import { optionUnavailable, productUnavailable } from '../data/availability'
import { useStore } from '../context/StoreContext'
import StockLocation from './StockLocation'

const ORDINAL=['la primera','la segunda','la tercera','la cuarta']
const TITLES={
  product:'Elige un producto',
  recommendation:'Recomendaciones',
  collect:'Pedido en preparación',
  distribution:'Distribución de la bebida',
  clarify:'Preferencia pendiente',
  review:'Revisa tu pedido',
}

export default function AssistantDraft({draft,stockIssues=[],send}){
  const {ad}=useStore()
  const selecting=draft.phase==='product'||draft.phase==='recommendation'
  return <section className="voice-draft" aria-labelledby="voice-draft-title">
    <h2 id="voice-draft-title" className="font-extrabold">{TITLES[draft.phase]}</h2>
    {selecting?<ol className="voice-draft__choices">
      {draft.choices.map((product,index)=><li key={product.id}>
        <button type="button" className="voice-dock__action" onClick={()=>send(ORDINAL[index])}>
          {index+1}. {product.n} · {money(product.p)}
        </button>
      </li>)}
    </ol>:<>
      <p><b>{draft.quantity} × {draft.product.n}</b></p>
      {draft.selectionLabels?.length>0&&<ul className="voice-draft__selection">
        {draft.selectionLabels.map((label,index)=><li key={index}>{label}</li>)}
      </ul>}
      <p>{draft.phase==='review'?'Total del producto':'Subtotal provisional'} <b>{money(draft.total)}</b></p>
      {stockIssues.length>0&&<div className="stock-alert">
        <p><b>Opción no disponible en este local</b></p>
        {stockIssues.map(issue=><div key={issue.label}>
          <p>{issue.label}</p>
          <div className="voice-draft__choices">{issue.alternatives.map(option=><button key={option.id} type="button"
            className="voice-dock__action" onClick={()=>send(option.label)}>{option.label}{option.price?' · +'+money(option.price):' · Incluido'}</button>)}</div>
        </div>)}
        <StockLocation/>
      </div>}
      {(draft.phase==='collect'||draft.phase==='clarify')&&draft.question&&<ul className="voice-draft__choices" aria-label={'Opciones de '+draft.question.title.toLowerCase()}>
        {draft.question.options.map(option=><li key={option.id}>
          <button className="voice-dock__action" type="button"
            disabled={productUnavailable(ad,draft.product.id)||optionUnavailable(ad,draft.product.id,draft.question.key,option.id)||optionUnavailable(ad,draft.product.id,'simple',option.id)}
            onClick={()=>send(option.label)}>
            {option.label}{option.price>0?' · +'+money(option.price):''}
            {(productUnavailable(ad,draft.product.id)||optionUnavailable(ad,draft.product.id,draft.question.key,option.id))?' · Agotado':''}
          </button>
        </li>)}
      </ul>}
    </>}
    <div className="voice-draft__controls">
      {draft.phase==='review'&&<button type="button" className="btn voice-dock__send" disabled={stockIssues.length>0} onClick={()=>send('Confirmar')}>Confirmar y agregar</button>}
      {draft.phase==='distribution'&&<>
        <button type="button" className="voice-dock__action" onClick={()=>send('Para todos')}>Para todos</button>
        <button type="button" className="voice-dock__action" onClick={()=>send('Prefiero otra bebida')}>Elegir otra bebida</button>
      </>}
      <button type="button" className="voice-dock__action" onClick={()=>send('Cancelar borrador')}>Cancelar borrador</button>
    </div>
  </section>
}
