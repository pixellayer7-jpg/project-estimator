/** Compact CSS bar chart for CRM stats series. */
export default function CrmSparkBars({ label, series, emptyLabel }) {
  const rows = Array.isArray(series) ? series : []
  const max = Math.max(0, ...rows.map((r) => Number(r.count) || 0))
  if (rows.length === 0) {
    return (
      <div className="crm-spark">
        <p className="crm-spark-label">{label}</p>
        <p className="crm-spark-empty">{emptyLabel}</p>
      </div>
    )
  }
  return (
    <div className="crm-spark">
      <p className="crm-spark-label">{label}</p>
      <div
        className="crm-spark-chart"
        role="img"
        aria-label={`${label}: ${rows.map((r) => `${r.bucket} ${r.count}`).join(', ')}`}
      >
        {rows.map((row) => {
          const count = Number(row.count) || 0
          const height =
            max === 0 ? 0 : Math.max(4, Math.round((count / max) * 100))
          return (
            <div
              key={row.bucket}
              className="crm-spark-col"
              title={`${row.bucket}: ${count}`}
            >
              <div className="crm-spark-bar" style={{ height: `${height}%` }} />
              <span className="crm-spark-tick">{row.bucket.slice(-2)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
