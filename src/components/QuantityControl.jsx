import AppIcon from './AppIcon'

/** Control de cantidad unificado: botones de 48 × 48 px con símbolos centrados. */
export default function QuantityControl({value,onChange,min=1,label='Cantidad',decreaseLabel='Restar cantidad',increaseLabel='Sumar cantidad',input=false,inputRef,invalid=false}){
  const current=Number.isFinite(value)?value:min
  return <div className="qty-control" role="group" aria-label={label}>
    <button type="button" className="qty-control__btn" aria-label={decreaseLabel} onClick={()=>onChange(Math.max(min,current-1))}><AppIcon name="Minus" size={18} strokeWidth={2.5}/></button>
    {input
      ?<input ref={inputRef} className="qty-control__input" type="number" min={min} step="1" inputMode="numeric" aria-label={label} aria-invalid={invalid}
        value={Number.isNaN(value)?'':value} onChange={event=>onChange(event.target.valueAsNumber)}/>
      :<output className="qty-control__value" aria-live="polite">{value}</output>}
    <button type="button" className="qty-control__btn" aria-label={increaseLabel} onClick={()=>onChange(current+1)}><AppIcon name="Plus" size={18} strokeWidth={2.5}/></button>
  </div>
}
