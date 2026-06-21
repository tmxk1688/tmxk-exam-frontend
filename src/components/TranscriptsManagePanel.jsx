import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api';
import ScoreTranscriptView from './ScoreTranscriptView';

const STATUS_OPTIONS = [
  { value: 'all', label: '全部' },
  { value: 'pending_closure', label: '待考后确认' },
  { value: 'pending_score', label: '待阅卷' },
  { value: 'ready', label: '可打印' }
];

export default function TranscriptsManagePanel({ token, onMessage }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [viewRecordId, setViewRecordId] = useState(null);
  const [viewTranscript, setViewTranscript] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const loadList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await adminApi.getTranscripts(token, { status, q: keyword.trim() });
      setList(data);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, status, keyword, onMessage]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const openTranscript = async (recordId) => {
    setViewRecordId(recordId);
    setViewLoading(true);
    try {
      const { transcript } = await adminApi.getTranscript(token, recordId);
      setViewTranscript(transcript);
    } catch (err) {
      onMessage(err.message, 'error');
      setViewRecordId(null);
    } finally {
      setViewLoading(false);
    }
  };

  const closeView = () => {
    setViewRecordId(null);
    setViewTranscript(null);
  };

  const handleExportPdf = async () => {
    if (!viewRecordId || !viewTranscript) return;
    setExportingPdf(true);
    try {
      await adminApi.downloadTranscriptPdf(
        token,
        viewRecordId,
        `${viewTranscript.name || '考生'}_成绩单.pdf`
      );
      onMessage('PDF 已下载');
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div>
      <div className="card mb-24">
        <div className="section-title">考试成绩单</div>
        <p style={{ fontSize: 13, color: '#666', marginBottom: 16 }}>
          查看考生考后签字、岗位调剂确认与成绩信息，支持打印含签字、考试截图与过程照片的正式成绩单。
        </p>
        <div className="filter-bar">
          <select className="form-input" style={{ width: 140 }} value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUS_OPTIONS.map((o) => (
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
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadList}>搜索</button>
        </div>
      </div>

      {loading ? (
        <div className="empty-state">加载中...</div>
      ) : list.length === 0 ? (
        <div className="card empty-state">暂无成绩单记录</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>准考证号</th>
                <th>姓名</th>
                <th>职位</th>
                <th>客观题</th>
                <th>实操题</th>
                <th>考后确认</th>
                <th>成绩单编号</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {list.map((row) => (
                <tr key={row.recordId}>
                  <td><code>{row.ticketNo}</code></td>
                  <td>{row.name}</td>
                  <td>{row.position || '—'}</td>
                  <td>{row.objectiveScore ?? '—'}</td>
                  <td>
                    {row.practicalScored ? `${row.practicalScore} 分` : (row.practicalStatus === 'submitted' ? '待评' : '—')}
                  </td>
                  <td>
                    <span className={`badge ${row.closureCompleted ? 'badge-success' : 'badge-warning'}`}>
                      {row.closureCompleted ? '已确认' : '未完成'}
                    </span>
                  </td>
                  <td><code style={{ fontSize: 11 }}>{row.transcriptNo || '—'}</code></td>
                  <td>
                    <span className={`badge ${row.canPrint ? 'badge-success' : 'badge-muted'}`}>
                      {row.canPrint ? '可打印' : '未完成'}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => openTranscript(row.recordId)}>
                      查看/打印
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewRecordId && (
        <div className="modal-overlay transcript-modal-overlay" onClick={closeView}>
          <div className="modal modal-wide transcript-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>成绩单预览</h3>
              <button type="button" className="modal-close" onClick={closeView}>×</button>
            </div>
            <div className="modal-body">
              {viewLoading || !viewTranscript ? (
                <div className="empty-state">加载中...</div>
              ) : (
                <ScoreTranscriptView
                  transcript={viewTranscript}
                  onExportPdf={handleExportPdf}
                  exportingPdf={exportingPdf}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
