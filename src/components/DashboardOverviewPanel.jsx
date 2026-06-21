import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api';

function ProgressBar({ label, value, detail }) {
  return (
    <div className="dash-progress-item">
      <div className="dash-progress-head">
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <div className="dash-progress-track">
        <div className="dash-progress-fill" style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      {detail && <p className="dash-progress-detail">{detail}</p>}
    </div>
  );
}

export default function DashboardOverviewPanel({ token, onMessage, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const overview = await adminApi.getDashboardOverview(token);
      setData(overview);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, onMessage]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <div className="card empty-state">加载考核总览...</div>;
  }

  if (!data) return null;

  const maxDist = Math.max(1, ...data.scoreDistribution.map((d) => d.count));

  return (
    <div className="dash-overview">
      <div className="dash-overview-head">
        <div>
          <h2 className="dash-title">考核总览</h2>
          <p className="dash-subtitle">数据更新于 {data.generatedAt}</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={load}>刷新</button>
      </div>

      {data.scoresLocked && (
        <div className="alert alert-warning">成绩已锁定，实操评分不可修改。可在「综合成绩」页解锁。</div>
      )}

      {data.practicalDeadline?.hasDeadline && (
        <div className={`alert ${data.practicalDeadline.expired ? 'alert-error' : data.practicalDeadline.urgent ? 'alert-warning' : 'alert-info'}`}>
          {data.practicalDeadline.message}
        </div>
      )}

      <div className="stats-grid dash-stats-grid">
        <div className="stat-card">
          <div className="stat-value">{data.candidates.total}</div>
          <div className="stat-label">考生总数</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.candidates.submitted}</div>
          <div className="stat-label">已交卷</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.practical.pendingScore}</div>
          <div className="stat-label">实操待评分</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.totals.complete}</div>
          <div className="stat-label">总分已出</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.objective.avgScore}</div>
          <div className="stat-label">客观题均分</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data.totals.avgTotal || '—'}</div>
          <div className="stat-label">总分均分</div>
        </div>
      </div>

      <div className="dash-grid-2">
        <div className="card">
          <div className="section-title">进度一览</div>
          <ProgressBar
            label="交卷率"
            value={data.progress.submissionRate}
            detail={`${data.candidates.submitted} / ${data.candidates.total} 人已交卷`}
          />
          <ProgressBar
            label="实操提交率"
            value={data.progress.finalizeRate}
            detail={`${data.progress.finalizedCount} / ${data.progress.finalizeTarget} 人已提交实操作品`}
          />
          <ProgressBar
            label="实操评分率"
            value={data.progress.scoreRate}
            detail={`${data.practical.scored} / ${data.progress.finalizedCount} 份已评分`}
          />
          <div className="dash-mini-stats">
            <span>考试中 {data.candidates.inProgress}</span>
            <span>待考 {data.candidates.pending}</span>
            <span>监考在考 {data.proctor?.total ?? 0}</span>
          </div>
        </div>

        <div className="card">
          <div className="section-title">总分分布（已评完）</div>
          {data.totals.complete === 0 ? (
            <p className="dash-muted">暂无完整总分数据</p>
          ) : (
            <ul className="dash-distribution">
              {data.scoreDistribution.map((item) => (
                <li key={item.key}>
                  <span className="dash-distribution-label">{item.label}</span>
                  <div className="dash-distribution-bar-wrap">
                    <div
                      className="dash-distribution-bar"
                      style={{ width: `${(item.count / maxDist) * 100}%` }}
                    />
                  </div>
                  <span className="dash-distribution-count">{item.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="dash-grid-3">
        <div className="card">
          <div className="section-title">待交卷</div>
          {data.todos.notSubmitted.length === 0 ? (
            <p className="dash-muted">全部考生已交卷或暂无待考</p>
          ) : (
            <ul className="dash-todo-list">
              {data.todos.notSubmitted.map((item) => (
                <li key={item.ticketNo}>
                  <strong>{item.name}</strong>
                  <span>{item.ticketNo}</span>
                </li>
              ))}
            </ul>
          )}
          {data.todos.notSubmitted.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm mt-16" onClick={() => onNavigate('candidates')}>
              查看考生
            </button>
          )}
        </div>

        <div className="card">
          <div className="section-title">待上传实操</div>
          {data.todos.noPractical.length === 0 ? (
            <p className="dash-muted">暂无待上传</p>
          ) : (
            <ul className="dash-todo-list">
              {data.todos.noPractical.map((item) => (
                <li key={item.ticketNo}>
                  <strong>{item.name}</strong>
                  <span>{item.ticketNo}</span>
                </li>
              ))}
            </ul>
          )}
          {data.todos.noPractical.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm mt-16" onClick={() => onNavigate('practical')}>
              实操评分
            </button>
          )}
        </div>

        <div className="card">
          <div className="section-title">待评分实操</div>
          {data.todos.pendingScore.length === 0 ? (
            <p className="dash-muted">暂无待评分</p>
          ) : (
            <ul className="dash-todo-list">
              {data.todos.pendingScore.map((item) => (
                <li key={item.submissionId}>
                  <strong>{item.name}</strong>
                  <span>{item.ticketNo}</span>
                </li>
              ))}
            </ul>
          )}
          {data.todos.pendingScore.length > 0 && (
            <button type="button" className="btn btn-primary btn-sm mt-16" onClick={() => onNavigate('practical')}>
              去评分
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
