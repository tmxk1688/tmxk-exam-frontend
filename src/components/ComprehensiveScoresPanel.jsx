import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api';

const STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'total_ready', label: '总分已出' },
  { value: 'pending_practical', label: '实操未评完' },
  { value: 'not_finalized', label: '实操未提交' },
  { value: 'not_submitted', label: '未交卷' }
];

function practicalStatusLabel(row) {
  if (row.candidateStatus !== 'submitted') return '未交卷';
  if (row.practicalStatus === 'none' || row.practicalStatus === 'open') return '待上传';
  if (row.practicalStatus === 'submitted') return '待评分';
  if (row.practicalScored) return '已评分';
  return row.practicalStatus;
}

function practicalStatusClass(row) {
  if (row.practicalScored) return 'badge-success';
  if (row.practicalStatus === 'submitted') return 'badge-warning';
  if (row.candidateStatus === 'submitted') return 'badge-progress';
  return 'badge-pending';
}

export default function ComprehensiveScoresPanel({ token, onMessage, onOpenPractical }) {
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [scoresLocked, setScoresLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [locking, setLocking] = useState(false);
  const [search, setSearch] = useState('');
  const [position, setPosition] = useState('');
  const [examSite, setExamSite] = useState('');
  const [status, setStatus] = useState('');
  const [filterOptions, setFilterOptions] = useState({ positions: [], examSites: [] });

  const loadFilters = useCallback(async () => {
    if (!token) return;
    try {
      const filters = await adminApi.getFilterOptions(token);
      setFilterOptions(filters);
    } catch {
      /* ignore */
    }
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = {};
      if (search.trim()) params.q = search.trim();
      if (position) params.position = position;
      if (examSite) params.exam_site = examSite;
      if (status) params.status = status;
      const data = await adminApi.getComprehensiveScores(token, params);
      setRows(data.rows);
      setSummary(data.summary);
      setScoresLocked(data.scoresLocked);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, search, position, examSite, status, onMessage]);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  useEffect(() => {
    load();
  }, [load]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = {};
      if (search.trim()) params.q = search.trim();
      if (position) params.position = position;
      if (examSite) params.exam_site = examSite;
      if (status) params.status = status;
      await adminApi.exportComprehensiveScores(token, params);
      onMessage('导出成功');
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleToggleLock = async () => {
    const next = !scoresLocked;
    const confirmMsg = next
      ? '锁定后无法修改实操评分，确定锁定成绩吗？'
      : '解锁后可继续修改实操评分，确定解锁吗？';
    if (!window.confirm(confirmMsg)) return;

    setLocking(true);
    try {
      const result = await adminApi.setScoresLock(token, next);
      setScoresLocked(result.scoresLocked);
      onMessage(result.message);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLocking(false);
    }
  };

  return (
    <div className="comp-scores">
      <div className="comp-scores-head">
        <div>
          <h2 className="dash-title">综合成绩管理</h2>
          <p className="dash-subtitle">客观题 40 分 + 实操题 60 分 = 总分 100 分</p>
        </div>
        <div className="comp-scores-head-actions">
          <button
            type="button"
            className={`btn btn-sm ${scoresLocked ? 'btn-warning' : 'btn-secondary'}`}
            disabled={locking}
            onClick={handleToggleLock}
          >
            {locking ? '处理中...' : scoresLocked ? '解锁成绩' : '锁定成绩'}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={exporting || rows.length === 0}
            onClick={handleExport}
          >
            {exporting ? '导出中...' : '导出 Excel'}
          </button>
        </div>
      </div>

      {scoresLocked && (
        <div className="alert alert-warning">成绩已锁定，实操评分不可修改。</div>
      )}

      {summary && (
        <div className="stats-grid comp-summary-grid">
          <div className="stat-card">
            <div className="stat-value">{summary.total}</div>
            <div className="stat-label">筛选人数</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.submitted}</div>
            <div className="stat-label">已交卷</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.totalReady}</div>
            <div className="stat-label">总分已出</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.pendingTotal}</div>
            <div className="stat-label">总分待出</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summary.avgTotal || '—'}</div>
            <div className="stat-label">平均总分</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
          <input
            className="form-input"
            style={{ maxWidth: 200 }}
            placeholder="搜索准考证号/姓名"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="form-input" style={{ maxWidth: 140 }} value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="">全部岗位</option>
            {filterOptions.positions.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select className="form-input" style={{ maxWidth: 140 }} value={examSite} onChange={(e) => setExamSite(e.target.value)}>
            <option value="">全部考点</option>
            {filterOptions.examSites.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select className="form-input" style={{ maxWidth: 140 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>查询</button>
        </div>

        {loading ? (
          <div className="empty-state">加载中...</div>
        ) : rows.length === 0 ? (
          <div className="empty-state">暂无成绩数据</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>准考证号</th>
                  <th>姓名</th>
                  <th>岗位</th>
                  <th>考点</th>
                  <th>客观题</th>
                  <th>实操题</th>
                  <th>总分</th>
                  <th>实操状态</th>
                  <th>交卷时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.candidateId}>
                    <td><code>{row.ticketNo}</code></td>
                    <td>{row.name}</td>
                    <td>{row.position || '—'}</td>
                    <td>{row.examSite || '—'}</td>
                    <td>
                      {row.objectiveScore != null
                        ? `${row.objectiveScore} / ${row.objectiveMax}`
                        : '—'}
                    </td>
                    <td>
                      {row.practicalScored
                        ? `${row.practicalScore} / ${row.practicalMax}`
                        : row.candidateStatus === 'submitted' ? '待评' : '—'}
                    </td>
                    <td>
                      {row.totalScore != null ? (
                        <strong style={{ color: 'var(--primary)' }}>{row.totalScore} / {row.totalMax}</strong>
                      ) : (
                        <span style={{ color: 'var(--warning)' }}>待出</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${practicalStatusClass(row)}`}>
                        {practicalStatusLabel(row)}
                      </span>
                    </td>
                    <td>{row.submittedAt || '—'}</td>
                    <td>
                      {row.practicalSubmissionId && row.practicalStatus === 'submitted' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onOpenPractical(row.practicalSubmissionId)}
                        >
                          评分
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
