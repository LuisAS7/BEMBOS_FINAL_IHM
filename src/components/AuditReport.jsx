import { createPortal } from 'react-dom'

export const AUDIT_STANDARDS='WCAG 2.0 y 2.1 niveles A y AA, WCAG 2.2 AA y buenas prácticas de axe-core'
const IMPACT={critical:'Crítico',serious:'Grave',moderate:'Moderado',minor:'Menor'}
export const reportTitle=date=>'auditoria-accesibilidad-bembos-'+String(date||'').slice(0,10)
const when=date=>date?new Date(date).toLocaleString('es-PE',{dateStyle:'long',timeStyle:'short'}):''

/**
 * Reporte imprimible (A4 vertical) generado con los resultados reales de la última auditoría.
 * React escapa todo el texto: no se inserta HTML de la página ni valores de formularios.
 */
export default function AuditReport({audit}){
  if(audit?.status!=='complete')return null
  const violations=audit.violations||[]
  const manual=audit.incompleteDetails||[]
  return createPortal(<article id="audit-print" className="audit-print" aria-hidden="true">
    <header className="audit-print__header">
      <p className="audit-print__brand">BEMBOS v4.0</p>
      <h1>Reporte de auditoría de accesibilidad</h1>
      <p>Prototipo académico no oficial · Curso Interacción Hombre-Máquina</p>
    </header>
    <section className="audit-print__section">
      <h2>Datos de la evaluación</h2>
      <dl className="audit-print__meta">
        <div><dt>Página evaluada</dt><dd>{audit.page}</dd></div>
        <div><dt>Fecha y hora</dt><dd>{when(audit.date)}</dd></div>
        <div><dt>Herramienta</dt><dd>axe-core {audit.engine}</dd></div>
        <div><dt>Estándares y etiquetas</dt><dd>{AUDIT_STANDARDS} ({(audit.tags||[]).join(', ')})</dd></div>
      </dl>
    </section>
    <section className="audit-print__section">
      <h2>Resumen</h2>
      <div className="audit-print__totals">
        <p className="is-pass"><b>{audit.passes}</b>Reglas aprobadas</p>
        <p className={violations.length?'is-fail':'is-pass'}><b>{violations.length}</b>Infracciones</p>
        <p className="is-manual"><b>{audit.incomplete}</b>Pendientes de revisión manual</p>
      </div>
    </section>
    <section className="audit-print__section">
      <h2>Detalle de infracciones</h2>
      {violations.length===0&&<p>No se detectaron infracciones automáticas en la página evaluada.</p>}
      {violations.map(v=><div key={v.id} className="audit-print__item">
        <h3>{v.help}</h3>
        <table><tbody>
          <tr><th scope="row">Regla</th><td>{v.id}</td></tr>
          <tr><th scope="row">Impacto</th><td>{IMPACT[v.impact]||'Sin clasificar'}</td></tr>
          <tr><th scope="row">Descripción</th><td>{v.description}</td></tr>
          <tr><th scope="row">Criterios</th><td>{(v.tags||[]).join(', ')||'Buena práctica'}</td></tr>
          <tr><th scope="row">Elementos afectados ({v.nodes.length})</th><td><ul>{v.nodes.slice(0,10).map((target,index)=><li key={index}><code>{target}</code></li>)}</ul></td></tr>
          {v.fix&&<tr><th scope="row">Recomendación de axe-core</th><td className="audit-print__fix">{v.fix}</td></tr>}
        </tbody></table>
      </div>)}
    </section>
    <section className="audit-print__section">
      <h2>Comprobaciones manuales pendientes</h2>
      {manual.length===0?<p>axe-core no dejó reglas pendientes de revisión manual.</p>
        :<ul>{manual.map(rule=><li key={rule.id}><b>{rule.id}</b>: {rule.help} ({rule.count} {rule.count===1?'elemento':'elementos'})</li>)}</ul>}
    </section>
    <section className="audit-print__section">
      <h2>Alcance y limitaciones</h2>
      <p>Los resultados corresponden a una auditoría automatizada de la página evaluada y no certifican la conformidad integral con WCAG.</p>
      <p>La herramienta solo analiza el estado visible en el momento de la ejecución. La navegación con teclado, los lectores de pantalla, la comprensión del contenido y los elementos pendientes requieren revisión humana.</p>
    </section>
  </article>,document.body)
}
