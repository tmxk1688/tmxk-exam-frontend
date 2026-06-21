import { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../api';

export default function OperationLogsPanel({ token, onMessage }) {
  const [logs, setLogs] = useState([]);
  const [actions, setActions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');

  const loadLogs = useCallback(async (targetPage = 1, overrides = {}) => {
    if (!token) return;
    setLoading(true);
    try {
      const params = { page: targetPage, limit: 20 };
      const action = overrides.action !== undefined ? overrides.action : actionFilter;
      const keyword = overrides.search !== undefined ? overrides.search : search.trim();
      if (action) params.action = action;
      if (keyword) params.search = keyword;

      const data = await adminApi.getLogs(token, params);
      setLogs(data.logs);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setPage(data.page);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, actionFilter, search, onMessage]);

  useEffect(() => {
    if (!token) return;
    adminApi.getLogActions(token)
      .then(setActions)
      .catch(() => setActions([]));
  }, [token]);

  useEffect(() => {
    loadLogs(1);
  }, [token, actionFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = () => loadLogs(1);

  const handleReset = () => {
    setActionFilter('');
    setSearch('');
    loadLogs(1, { action: '', search: '' });
  };

  return (
    <div className="card">
      <div className="section-title">操作日志</div>
      <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
        <select
          className="form-input"
          style={{ maxWidth: 180 }}
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
        >
          <option value="">全部操作类型</option>
          {actions.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
        </select>
        <input
          className="form-input"
          style={{ maxWidth: 240 }}
          placeholder="搜索操作人、详情、目标..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
        />
        <button className="btn btn-secondary btn-sm" onClick={handleSearch}>查询</button>
        <button className="btn btn-secondary btn-sm" onClick={handleReset}>重置</button>
        <span style={{ fontSize: '13px', color: '#999' }}>共 {total} 条记录</span>
      </div>

      {loading ? (
        <div className="empty-state">加载中...</div>
      ) : logs.length === 0 ? (
        <div className="empty-state">暂无操作日志</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 160 }}>时间</th>
                <th style={{ width: 100 }}>操作人</th>
                <th style={{ width: 140 }}>操作类型</th>
                <th>详情</th>
                <th style={{ width: 120 }}>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{log.createdAt}</td>
                  <td>{log.adminUsername}</td>
                  <td><span className="badge badge-pending">{log.actionLabel}</span></td>
                  <td style={{ fontSize: '13px' }}>{log.detail || '—'}</td>
                  <td><code style={{ fontSize: '12px' }}>{log.ip || '—'}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination-bar">
          <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => loadLogs(page - 1)}>
            上一页
          </button>
          <span>第 {page} / {totalPages} 页</span>
          <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => loadLogs(page + 1)}>
            下一页
          </button>
        </div>
      )}
    </div>
  );
}
