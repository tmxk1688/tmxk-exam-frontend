import { useState } from 'react';
import { adminApi } from '../api';
import { useAdminProctor } from '../hooks/useProctor';
import ProctorAlertStack, { ProctorAlertModal } from './ProctorAlertStack';

const STATUS_MAP = {
  normal: { label: '正常', cls: 'proctor-status-normal' },
  warning: { label: '注意', cls: 'proctor-status-warning' },
  alert: { label: '异常', cls: 'proctor-status-alert' },
  offline: { label: '离线', cls: 'proctor-status-offline' }
};

function formatTime(seconds) {
  if (!seconds && seconds !== 0) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function ProctorPanel({ token, active, onMessage }) {
  const [selectedId, setSelectedId] = useState(null);
  const [modalAlert, setModalAlert] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [eventLog, setEventLog] = useState([]);
  const [showEvents, setShowEvents] = useState(false);

  const {
    sessions, summary, updatedAt, connected, connectionError, refresh,
    alerts, dismissAlert, clearAlerts
  } = useAdminProctor(token, active, {
    onCriticalAlert: (alert) => setModalAlert(alert)
  });

  const selected = sessions.find((s) => s.recordId === selectedId) || sessions[0] || null;

  const handleExport = async () => {
    setExporting(true);
    try {
      await adminApi.exportProctorReport(token);
      onMessage?.('监考报告已导出');
    } catch (err) {
      onMessage?.(err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const loadEvents = async () => {
    try {
      const events = await adminApi.getProctorEvents(token, { limit: 100 });
      setEventLog(events);
      setShowEvents(true);
    } catch (err) {
      onMessage?.(err.message, 'error');
    }
  };

  const handleAlertSelect = (alert) => {
    if (alert.recordId) setSelectedId(alert.recordId);
    if (alert.level === 'alert' || alert.level === 'warning') {
      setModalAlert(alert);
    }
  };

  return (
    <div className="proctor-layout">
      <ProctorAlertStack
        alerts={alerts}
        onDismiss={dismissAlert}
        onClear={clearAlerts}
        onSelect={handleAlertSelect}
      />

      <ProctorAlertModal
        alert={modalAlert}
        onClose={() => setModalAlert(null)}
        onView={(a) => a.recordId && setSelectedId(a.recordId)}
      />

      <div className="card proctor-summary-card">
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="section-title" style={{ marginBottom: 8 }}>实时监考中心</div>
            <p style={{ fontSize: '13px', color: '#666' }}>
              WebSocket {connected ? '已连接' : connectionError ? '连接失败' : '连接中...'}
              {updatedAt && connected && ` · 更新于 ${updatedAt}`}
              {alerts.length > 0 && ` · 未读告警 ${Math.min(alerts.length, 5)} 条`}
            </p>
            {connectionError && (
              <p style={{ fontSize: '13px', color: 'var(--danger)', marginTop: 6 }}>{connectionError}</p>
            )}
          </div>
          <div className="flex gap-16" style={{ flexWrap: 'wrap' }}>
            <button className="btn btn-secondary btn-sm" onClick={refresh}>刷新</button>
            <button className="btn btn-secondary btn-sm" onClick={loadEvents}>告警记录</button>
            <button className="btn btn-primary btn-sm" onClick={handleExport} disabled={exporting}>
              {exporting ? '导出中...' : '导出监考报告'}
            </button>
          </div>
        </div>

        <div className="proctor-stats">
          <div className="proctor-stat"><strong>{summary.total || 0}</strong><span>考试中</span></div>
          <div className="proctor-stat normal"><strong>{summary.normal || 0}</strong><span>正常</span></div>
          <div className="proctor-stat warning"><strong>{summary.warning || 0}</strong><span>注意</span></div>
          <div className="proctor-stat alert"><strong>{summary.alert || 0}</strong><span>异常</span></div>
          <div className="proctor-stat offline"><strong>{summary.offline || 0}</strong><span>离线</span></div>
        </div>
      </div>

      {showEvents && (
        <div className="card">
          <div className="flex-between mb-16">
            <div className="section-title">最近告警事件</div>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowEvents(false)}>收起</button>
          </div>
          {eventLog.length === 0 ? (
            <div className="empty-state">暂无告警记录</div>
          ) : (
            <div className="table-wrap" style={{ maxHeight: 240, overflow: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>时间</th>
                    <th>考生</th>
                    <th>级别</th>
                    <th>描述</th>
                  </tr>
                </thead>
                <tbody>
                  {eventLog.map((e) => (
                    <tr key={e.id}>
                      <td>{e.createdAt}</td>
                      <td>{e.name} <code>{e.ticketNo}</code></td>
                      <td><span className={`proctor-badge proctor-status-${e.level === 'info' ? 'normal' : e.level}`}>{e.level}</span></td>
                      <td>{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="proctor-main">
        <div className="card proctor-list-card">
          <div className="section-title">在考考生 ({sessions.length})</div>
          {sessions.length === 0 ? (
            <div className="empty-state">当前没有考生在线考试</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>状态</th>
                    <th>姓名</th>
                    <th>准考证号</th>
                    <th>进度</th>
                    <th>剩余</th>
                    <th>切屏</th>
                    <th>屏幕</th>
                    <th>摄像头</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => {
                    const st = STATUS_MAP[s.status] || STATUS_MAP.normal;
                    return (
                      <tr
                        key={s.recordId}
                        className={selected?.recordId === s.recordId ? 'proctor-row-active' : ''}
                        onClick={() => setSelectedId(s.recordId)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td><span className={`proctor-badge ${st.cls}`}>{st.label}</span></td>
                        <td>{s.name}</td>
                        <td><code>{s.ticketNo}</code></td>
                        <td>{s.answeredCount}/{s.totalQuestions}</td>
                        <td>{formatTime(s.timeLeft)}</td>
                        <td>{s.focusEvents || 0}</td>
                        <td>{s.screenSharing ? '已共享' : '—'}</td>
                        <td>{s.cameraActive ? '已开启' : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card proctor-detail-card">
          <div className="section-title">考生详情</div>
          {!selected ? (
            <div className="empty-state">请选择一名考生查看</div>
          ) : (
            <>
              <div className="proctor-detail-meta">
                <p><strong>{selected.name}</strong> · {selected.ticketNo}</p>
                <p>{selected.examSite || '—'} · 考场 {selected.examRoom || '—'} · 座位 {selected.seatNo || '—'}</p>
                <p>
                  第 {selected.currentQ + 1} 题 · 已答 {selected.answeredCount}/{selected.totalQuestions}
                  · 切屏 {selected.focusEvents || 0} 次
                </p>
                <p>
                  全屏 {selected.fullscreen ? '是' : '否'} ·
                  屏幕 {selected.screenSharing ? '共享中' : '未共享'} ·
                  摄像头 {selected.cameraActive ? '已开启' : '未开启'} ·
                  页面 {selected.pageVisible ? '前台' : '切出'}
                </p>
              </div>

              <div className="proctor-preview-grid">
                <div className="proctor-screen-box">
                  <div className="proctor-screen-title">屏幕预览</div>
                  {selected.screenPreview ? (
                    <img src={selected.screenPreview} alt="屏幕" className="proctor-screen-img" />
                  ) : (
                    <div className="proctor-screen-empty">
                      {selected.screenSharing ? '等待画面...' : '未共享屏幕'}
                    </div>
                  )}
                </div>
                <div className="proctor-screen-box">
                  <div className="proctor-screen-title">摄像头画面</div>
                  {selected.cameraPreview ? (
                    <img src={selected.cameraPreview} alt="摄像头" className="proctor-screen-img" />
                  ) : (
                    <div className="proctor-screen-empty">
                      {selected.cameraActive ? '等待画面...' : '未开启摄像头'}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="alert alert-info" style={{ fontSize: '13px' }}>
        <strong>说明</strong>：异常/注意事件会弹出告警并写入数据库；导出报告含概览、在考快照、告警事件三个工作表。
        浏览器通知需在首次进入时授权。
      </div>
    </div>
  );
}
