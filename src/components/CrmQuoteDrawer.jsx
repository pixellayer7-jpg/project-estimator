function formatAuditDetail(detail) {
  if (detail == null) return '—'
  if (typeof detail === 'string') return detail
  try {
    return JSON.stringify(detail)
  } catch {
    return String(detail)
  }
}

export default function CrmQuoteDrawer({
  lang,
  quote,
  leads = [],
  audits = [],
  auditError = '',
  auditLoading = false,
  onClose,
}) {
  if (!quote) return null
  const en = lang === 'en'
  const t = en
    ? {
        title: 'Quote details',
        close: 'Close',
        id: 'Quote ID',
        created: 'Created',
        type: 'Type',
        range: 'Range',
        status: 'Status',
        notes: 'Notes',
        emptyNotes: 'No notes yet.',
        leads: 'Linked leads',
        emptyLeads: 'No linked leads.',
        audit: 'Audit for this quote',
        emptyAudit: 'No audit events for this quote.',
        loadingAudit: 'Loading audit…',
        name: 'Name',
        email: 'Email',
      }
    : {
        title: '报价详情',
        close: '关闭',
        id: '报价编号',
        created: '创建时间',
        type: '类型',
        range: '区间',
        status: '状态',
        notes: '备注',
        emptyNotes: '暂无备注。',
        leads: '关联线索',
        emptyLeads: '没有关联线索。',
        audit: '此报价的审计记录',
        emptyAudit: '此报价暂无审计事件。',
        loadingAudit: '正在加载审计…',
        name: '姓名',
        email: '邮箱',
      }

  return (
    <div className="crm-drawer-root">
      <button
        type="button"
        className="crm-drawer-backdrop"
        aria-label={t.close}
        onClick={onClose}
      />
      <aside
        className="crm-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="crm-quote-drawer-title"
      >
        <div className="crm-drawer-head">
          <h2 id="crm-quote-drawer-title">{t.title}</h2>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            {t.close}
          </button>
        </div>
        <dl className="crm-drawer-meta">
          <div>
            <dt>{t.id}</dt>
            <dd>
              <code>{quote.id}</code>
            </dd>
          </div>
          <div>
            <dt>{t.created}</dt>
            <dd>
              {quote.createdAt
                ? new Date(quote.createdAt).toLocaleString()
                : '—'}
            </dd>
          </div>
          <div>
            <dt>{t.type}</dt>
            <dd>{quote.projectType || '—'}</dd>
          </div>
          <div>
            <dt>{t.range}</dt>
            <dd>
              ${Number(quote.min || 0).toLocaleString()} – $
              {Number(quote.max || 0).toLocaleString()}
            </dd>
          </div>
          <div>
            <dt>{t.status}</dt>
            <dd>{quote.status || 'draft'}</dd>
          </div>
          <div>
            <dt>{t.notes}</dt>
            <dd>{quote.notes ? quote.notes : t.emptyNotes}</dd>
          </div>
        </dl>

        <h3>{t.leads}</h3>
        {leads.length === 0 ? (
          <p>{t.emptyLeads}</p>
        ) : (
          <ul className="crm-drawer-list">
            {leads.map((lead) => (
              <li key={lead.id}>
                <strong>{lead.name || t.name}</strong>
                <span>{lead.email || t.email}</span>
                <span>{lead.status || 'new'}</span>
                {lead.message ? <p>{lead.message}</p> : null}
              </li>
            ))}
          </ul>
        )}

        <h3>{t.audit}</h3>
        {auditLoading ? <p role="status">{t.loadingAudit}</p> : null}
        {auditError ? (
          <p role="alert" className="crm-admin-error-row">
            {auditError}
          </p>
        ) : null}
        {!auditLoading && !auditError && audits.length === 0 ? (
          <p>{t.emptyAudit}</p>
        ) : null}
        {audits.length > 0 ? (
          <ul className="crm-drawer-list">
            {audits.map((event) => (
              <li key={event.id}>
                <code>{event.action}</code>
                <span>
                  {event.createdAt
                    ? new Date(event.createdAt).toLocaleString()
                    : '—'}
                </span>
                <code>{formatAuditDetail(event.detail)}</code>
              </li>
            ))}
          </ul>
        ) : null}
      </aside>
    </div>
  )
}
