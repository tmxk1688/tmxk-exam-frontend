const LEVEL_CLS = {
  alert: 'proctor-alert-item-alert',
  warning: 'proctor-alert-item-warning',
  info: 'proctor-alert-item-info'
};

const LEVEL_LABEL = {
  alert: '异常',
  warning: '注意',
  info: '信息'
};

export default function ProctorAlertStack({ alerts, onDismiss, onSelect, onClear }) {
  if (alerts.length === 0) return null;

  return (
    <div className="proctor-alert-stack">
      <div className="proctor-alert-stack-head">
        <span>监考告警 ({alerts.length})</span>
        <button type="button" className="proctor-alert-clear" onClick={onClear}>全部关闭</button>
      </div>
      {alerts.slice(0, 5).map((alert) => (
        <div
          key={alert.uid}
          className={`proctor-alert-item ${LEVEL_CLS[alert.level] || LEVEL_CLS.info}`}
          onClick={() => onSelect?.(alert)}
          role="button"
          tabIndex={0}
        >
          <div className="proctor-alert-item-top">
            <span className="proctor-alert-level">{LEVEL_LABEL[alert.level] || '信息'}</span>
            <button
              type="button"
              className="proctor-alert-close"
              onClick={(e) => { e.stopPropagation(); onDismiss(alert.uid); }}
            >
              ×
            </button>
          </div>
          <div className="proctor-alert-title">{alert.name} · {alert.ticketNo}</div>
          <div className="proctor-alert-msg">{alert.message}</div>
          <div className="proctor-alert-time">{alert.createdAt}</div>
        </div>
      ))}
    </div>
  );
}

export function ProctorAlertModal({ alert, onClose, onView }) {
  if (!alert) return null;

  return (
    <div className="modal-overlay proctor-alert-modal-overlay" onClick={onClose}>
      <div className="modal proctor-alert-modal" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ color: alert.level === 'alert' ? 'var(--danger)' : alert.level === 'warning' ? 'var(--warning)' : 'var(--primary)' }}>
          监考告警 · {LEVEL_LABEL[alert.level]}
        </h3>
        <p><strong>{alert.name}</strong>（{alert.ticketNo}）</p>
        <p style={{ margin: '12px 0', fontSize: '15px' }}>{alert.message}</p>
        {alert.detail && (
          <p style={{ fontSize: '13px', color: '#666', wordBreak: 'break-all' }}>{alert.detail}</p>
        )}
        <p style={{ fontSize: '12px', color: '#999', marginTop: 12 }}>{alert.createdAt}</p>
        <div className="flex gap-16 mt-24">
          <button className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>关闭</button>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => { onView(alert); onClose(); }}>
            查看考生
          </button>
        </div>
      </div>
    </div>
  );
}
