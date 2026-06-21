import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api';
import {
  clearBrowserCache,
  formatBrowserBytes,
  getBrowserCacheStats
} from '../utils/browserCache';

const DEFAULT_OPTIONS = {
  uploadTemp: true,
  captcha: true,
  proctorSessions: true,
  operationLogs: false,
  operationLogsDays: 90
};

const LOG_RETAIN_OPTIONS = [
  { value: 0, label: '全部（删除所有日志）' },
  { value: 7, label: '保留 7 天' },
  { value: 30, label: '保留 30 天' },
  { value: 90, label: '保留 90 天' }
];

function sumCleanable(overview, options) {
  if (!overview) return 0;
  let total = 0;
  if (options.uploadTemp) total += overview.uploadTemp?.cleanable ?? 0;
  if (options.captcha) total += overview.captcha?.cleanable ?? 0;
  if (options.proctorSessions) total += overview.proctorSessions?.cleanable ?? 0;
  if (options.operationLogs) total += overview.operationLogs?.cleanable ?? 0;
  return total;
}

function formatServerResult(cleared) {
  const parts = [];
  if (cleared.uploadTemp != null) parts.push(`临时文件 ${cleared.uploadTemp.removed} 个`);
  if (cleared.captcha != null) parts.push(`验证码 ${cleared.captcha.removed} 条`);
  if (cleared.proctorSessions != null) parts.push(`监考会话 ${cleared.proctorSessions.removed} 条`);
  if (cleared.operationLogs != null) parts.push(`操作日志 ${cleared.operationLogs.removed} 条`);
  const summary = parts.join('，');
  if (!summary) return '未执行任何清理';
  const allZero = parts.every((p) => / 0 (个|条)/.test(p));
  return allZero ? `${summary}（所选项目暂无可清理数据）` : `清理完成：${summary}`;
}

export default function SystemCachePanel({ token, onMessage }) {
  const [overview, setOverview] = useState(null);
  const [browserStats, setBrowserStats] = useState(null);
  const [options, setOptions] = useState({ ...DEFAULT_OPTIONS });
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [clearingBrowser, setClearingBrowser] = useState(false);

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await adminApi.getSystemCache(token, options.operationLogsDays);
      setOverview(data.overview);
      setBrowserStats(getBrowserCacheStats());
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, onMessage, options.operationLogsDays]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleClearServer = async () => {
    const logItem = overview?.operationLogs;
    const cleanable = sumCleanable(overview, options);

    if (options.operationLogs && logItem?.count > 0 && options.operationLogsDays === 0) {
      if (!window.confirm(`确定删除全部 ${logItem.totalCount} 条操作日志？此操作不可恢复。`)) return;
    } else if (cleanable === 0) {
      if (!window.confirm('所选项目当前均无可清理数据，仍要执行清理吗？')) return;
    } else if (!window.confirm('确定清理所选服务端缓存？不会删除考生、成绩、试卷等业务数据。')) {
      return;
    }
    setClearing(true);
    try {
      const data = await adminApi.clearSystemCache(token, options);
      setOverview(data.overview);
      setBrowserStats(getBrowserCacheStats());
      onMessage(data.message || formatServerResult(data.cleared));
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setClearing(false);
    }
  };

  const handleClearBrowser = () => {
    if (!window.confirm('将清除本浏览器中的考试登录态、答题缓存、成绩缓存等本地数据，界面偏好设置会保留。是否继续？')) return;
    setClearingBrowser(true);
    try {
      const removed = clearBrowserCache({ keepPreferences: true, keepAdminSession: true });
      setBrowserStats(getBrowserCacheStats());
      onMessage(`浏览器缓存已清理（会话 ${removed.session.length} 项，本地 ${removed.local.length} 项）`);
    } finally {
      setClearingBrowser(false);
    }
  };

  if (loading && !overview) {
    return <div className="card empty-state">加载缓存信息...</div>;
  }

  const items = overview ? [
    { key: 'uploadTemp', field: 'uploadTemp' },
    { key: 'captcha', field: 'captcha' },
    { key: 'proctorSessions', field: 'proctorSessions' },
    { key: 'operationLogs', field: 'operationLogs' }
  ] : [];

  return (
    <div className="cache-panel">
      <div className="card">
        <div className="section-title">服务端缓存</div>
        <p className="page-desc">清理本系统运行过程中产生的临时文件与内存缓存，不影响考生、成绩、试卷等核心业务数据。</p>

        <div className="cache-item-list">
          {items.map(({ key, field }) => {
            const item = overview?.[key];
            if (!item) return null;
            return (
              <div key={key} className="cache-item-wrap">
                <label className="cache-item">
                  <input
                    type="checkbox"
                    checked={!!options[field]}
                    onChange={(e) => setOptions({ ...options, [field]: e.target.checked })}
                  />
                  <div className="cache-item-body">
                    <div className="cache-item-title">{item.label}</div>
                    <div className="cache-item-desc">{item.description}</div>
                    <div className="cache-item-meta">当前：{item.sizeLabel || `${item.count} 项`}</div>
                  </div>
                </label>
                {field === 'operationLogs' && options.operationLogs && (
                  <div className="cache-item-extra">
                    <label className="form-label">日志保留策略</label>
                    <select
                      className="form-input"
                      value={options.operationLogsDays}
                      onChange={(e) => setOptions({
                        ...options,
                        operationLogsDays: Number(e.target.value)
                      })}
                    >
                      {LOG_RETAIN_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex gap-16 mt-16">
          <button type="button" className="btn btn-secondary" onClick={refresh} disabled={loading}>
            {loading ? '刷新中...' : '刷新统计'}
          </button>
          <button type="button" className="btn btn-primary" onClick={handleClearServer} disabled={clearing}>
            {clearing ? '清理中...' : '清理所选服务端缓存'}
          </button>
        </div>
      </div>

      <div className="card mt-16">
        <div className="section-title">浏览器本地缓存</div>
        <p className="page-desc">
          清理当前浏览器中保存的考试登录态、答题进度、成绩查询缓存等。
          语言与字号偏好会保留；管理员登录状态会保留。
        </p>
        {browserStats && (
          <div className="cache-browser-stats">
            <span>会话存储 {browserStats.session.count} 项 · 约 {formatBrowserBytes(browserStats.session.bytes)}</span>
            <span>本地存储 {browserStats.local.count} 项 · 约 {formatBrowserBytes(browserStats.local.bytes)}</span>
          </div>
        )}
        <button type="button" className="btn btn-secondary mt-16" onClick={handleClearBrowser} disabled={clearingBrowser}>
          {clearingBrowser ? '清理中...' : '清理本浏览器缓存'}
        </button>
      </div>

      <div className="alert alert-info mt-16" style={{ fontSize: 13 }}>
        <strong>说明</strong><br />
        · 上传临时文件：仅删除 uploads 根目录下的残留文件，不触碰头像、实操作品、成绩单归档。<br />
        · 验证码：清理全部内存验证码（未提交的登录页验证码需刷新后重新输入）。<br />
        · 监考会话：仅清理离线/超时会话，正在考试的考生不受影响。<br />
        · 操作日志：显示总条数与可清理条数；可选保留 7/30/90 天或清空全部日志。
      </div>
    </div>
  );
}
