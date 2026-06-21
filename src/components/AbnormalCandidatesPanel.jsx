import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api';

const TYPE_OPTIONS = [
  { value: 'all', label: '全部异常' },
  { value: 'marked', label: '已标记' },
  { value: 'focus', label: '切屏过多' },
  { value: 'proctor', label: '监考告警' },
  { value: 'overtime', label: '超时未交卷' },
  { value: 'practical', label: '实操异常' }
];

function statusLabel(status) {
  const map = { pending: '待考', in_progress: '考试中', submitted: '已交卷' };
  return map[status] || status;
}

export default function AbnormalCandidatesPanel({ token, onMessage, onOpenPractical }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState([]);
  const [acting, setActing] = useState(false);
  const [note, setNote] = useState('');
  const [extraMinutes, setExtraMinutes] = useState('15');

  const loadList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await adminApi.getAbnormalCandidates(token, { type, q: keyword.trim() });
      setList(data);
      setSelected((prev) => prev.filter((id) => data.some((r) => r.candidateId === id)));
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, type, keyword, onMessage]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    if (selected.length === list.length) setSelected([]);
    else setSelected(list.map((r) => r.candidateId));
  };

  const selectedRows = list.filter((r) => selected.includes(r.candidateId));

  const runAction = async (action, extra = {}) => {
    if (selected.length === 0) {
      onMessage('请先勾选考生', 'error');
      return;
    }

    const confirmMap = {
      reset_exam: `确定重置选中的 ${selected.length} 名考生考试？将清除答题与实操记录。`,
      reopen_practical: `确定为 ${selectedRows.filter((r) => r.submissionId).length} 名考生开放实操重传？已评分会清除。`,
      mark: `确定标记选中的 ${selected.length} 名为异常考生？`
    };
    if (confirmMap[action] && !window.confirm(confirmMap[action])) return;

    setActing(true);
    try {
      const result = await adminApi.abnormalAction(token, {
        action,
        candidateIds: selected,
        recordIds: selectedRows.map((r) => r.recordId).filter(Boolean),
        submissionIds: selectedRows.map((r) => r.submissionId).filter(Boolean),
        note: extra.note ?? note,
        extraMinutes: extra.extraMinutes ?? extraMinutes
      });
      onMessage(result.message);
      setSelected([]);
      await loadList();
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setActing(false);
    }
  };

  return (
    <div>
      <div className="card mb-24">
        <div className="section-title">异常考生处理</div>
        <p style={{ fontSize: 13, color: '#666', marginBottom: 16 }}>
          汇总切屏过多、监考告警、考试超时、实操未提交等异常情形，支持标记、延长时间、重置考试、开放实操重传等操作。
        </p>
        <div className="filter-bar">
          <select className="form-input" style={{ width: 140 }} value={type} onChange={(e) => setType(e.target.value)}>
            {TYPE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <input
            className="form-input"
            style={{ flex: 1, minWidth: 160 }}
            placeholder="搜索准考证号或姓名"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadList()}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadList}>刷新</button>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="card mb-24 abnormal-batch-bar">
          <span>已选 {selected.length} 人</span>
          <input
            className="form-input"
            style={{ maxWidth: 200 }}
            placeholder="备注/标记说明"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button type="button" className="btn btn-secondary btn-sm" disabled={acting} onClick={() => runAction('mark')}>
            标记异常
          </button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={acting} onClick={() => runAction('clear_mark')}>
            清除标记
          </button>
          <div className="abnormal-inline-field">
            <input
              className="form-input"
              style={{ width: 72 }}
              type="number"
              min="1"
              value={extraMinutes}
              onChange={(e) => setExtraMinutes(e.target.value)}
            />
            <button type="button" className="btn btn-secondary btn-sm" disabled={acting} onClick={() => runAction('extend_time')}>
              延长考试(分钟)
            </button>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" disabled={acting} onClick={() => runAction('set_note')}>
            保存考务备注
          </button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={acting} onClick={() => runAction('reopen_practical')}>
            开放实操重传
          </button>
          <button type="button" className="btn btn-danger btn-sm" disabled={acting} onClick={() => runAction('reset_exam')}>
            重置考试
          </button>
        </div>
      )}

      {loading ? (
        <div className="empty-state">加载中...</div>
      ) : list.length === 0 ? (
        <div className="card empty-state">暂无异常考生记录</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input type="checkbox" checked={list.length > 0 && selected.length === list.length} onChange={toggleAll} />
                </th>
                <th>准考证号</th>
                <th>姓名</th>
                <th>状态</th>
                <th>异常原因</th>
                <th>切屏</th>
                <th>考务备注</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {list.map((row) => (
                <tr key={row.candidateId} className={row.abnormalFlag ? 'row-abnormal' : ''}>
                  <td>
                    <input type="checkbox" checked={selected.includes(row.candidateId)} onChange={() => toggle(row.candidateId)} />
                  </td>
                  <td><code>{row.ticketNo}</code></td>
                  <td>{row.name}</td>
                  <td>
                    <span className="badge badge-muted">{statusLabel(row.candidateStatus)}</span>
                    {row.abnormalFlag && <span className="badge badge-danger" style={{ marginLeft: 4 }}>异常</span>}
                  </td>
                  <td>
                    <div className="abnormal-reasons">
                      {row.reasons.map((r) => (
                        <span key={r.code} className="badge badge-warning">{r.label}</span>
                      ))}
                    </div>
                    {row.abnormalNote && <div className="abnormal-note">{row.abnormalNote}</div>}
                  </td>
                  <td>{row.focusEvents || 0}</td>
                  <td style={{ maxWidth: 120, fontSize: 12 }}>{row.adminNote || '—'}</td>
                  <td>
                    {row.submissionId && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onOpenPractical?.(row.submissionId)}
                      >
                        实操
                      </button>
                    )}
                    {row.recordId && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ marginLeft: 6 }}
                        disabled={acting}
                        onClick={async () => {
                          if (!window.confirm(`确定重置「${row.name}」的考试？`)) return;
                          setActing(true);
                          try {
                            const result = await adminApi.abnormalAction(token, {
                              action: 'reset_exam',
                              candidateIds: [row.candidateId],
                              recordIds: [row.recordId].filter(Boolean),
                              submissionIds: [row.submissionId].filter(Boolean)
                            });
                            onMessage(result.message);
                            await loadList();
                          } catch (err) {
                            onMessage(err.message, 'error');
                          } finally {
                            setActing(false);
                          }
                        }}
                      >
                        重置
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
  );
}
