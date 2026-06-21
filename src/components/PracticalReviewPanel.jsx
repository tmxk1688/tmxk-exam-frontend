import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api';

function formatSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusLabel(status) {
  const map = {
    open: '待上传',
    uploading: '上传中',
    submitted: '待评分',
    scored: '已评分'
  };
  return map[status] || status;
}

function statusClass(status) {
  if (status === 'scored') return 'badge-success';
  if (status === 'submitted') return 'badge-warning';
  return 'badge-muted';
}

export default function PracticalReviewPanel({ token, onMessage, initialDetailId, onDetailClosed }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [scoreForm, setScoreForm] = useState({ task1Score: '', task2Score: '', comment: '' });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [batchForm, setBatchForm] = useState({ task1Score: '', task2Score: '', comment: '' });
  const [batchScoring, setBatchScoring] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);

  const loadList = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = {};
      if (filter !== 'all') params.status = filter;
      if (keyword.trim()) params.q = keyword.trim();
      const data = await adminApi.getPracticalSubmissions(token, params);
      setList(data);
      setSelectedIds((prev) => prev.filter((id) => data.some((r) => r.id === id)));
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, filter, keyword, onMessage]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const openDetail = async (id) => {
    setDetailId(id);
    setDetailLoading(true);
    try {
      const data = await adminApi.getPracticalDetail(token, id);
      setDetail(data);
      setScoreForm({
        task1Score: data.submission.task1Score ?? '',
        task2Score: data.submission.task2Score ?? '',
        comment: data.submission.comment || ''
      });
    } catch (err) {
      onMessage(err.message, 'error');
      setDetailId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    if (initialDetailId) {
      openDetail(initialDetailId);
    }
  }, [initialDetailId]);

  const closeDetail = () => {
    setDetailId(null);
    setDetail(null);
    onDetailClosed?.();
  };

  const handleSaveScore = async () => {
    if (!detailId) return;
    setSaving(true);
    try {
      await adminApi.scorePractical(token, detailId, scoreForm);
      onMessage('实操评分已保存');
      await openDetail(detailId);
      await loadList();
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async (file) => {
    try {
      await adminApi.downloadPracticalFile(token, file.id, file.originalName);
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`确定删除「${row.name}」的实操归档？\n将清除全部上传文件与评分记录，客观题成绩不受影响。`)) return;
    setDeletingId(row.id);
    try {
      await adminApi.deletePracticalSubmission(token, row.id);
      onMessage('实操归档已删除');
      if (detailId === row.id) closeDetail();
      await loadList();
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const scorableRows = list.filter((r) => r.status === 'submitted' || r.status === 'scored');
  const selectedScorable = selectedIds.filter((id) => scorableRows.some((r) => r.id === id));

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAllScorable = () => {
    const ids = scorableRows.map((r) => r.id);
    if (ids.length && selectedScorable.length === ids.length) {
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedIds((prev) => [...new Set([...prev, ...ids])]);
    }
  };

  const handleBatchScore = async () => {
    if (selectedScorable.length === 0) {
      onMessage('请勾选待评分或已评分的记录', 'error');
      return;
    }
    setBatchScoring(true);
    try {
      const result = await adminApi.batchScorePractical(token, {
        ids: selectedScorable,
        ...batchForm
      });
      onMessage(result.message);
      if (result.failed?.length) {
        onMessage(`${result.failed.length} 条失败：${result.failed[0].error}`, 'error');
      }
      setShowBatchModal(false);
      setSelectedIds([]);
      if (detailId && selectedScorable.includes(detailId)) await openDetail(detailId);
      await loadList();
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setBatchScoring(false);
    }
  };

  const applyBatchToPending = () => {
    const pendingIds = list.filter((r) => r.status === 'submitted').map((r) => r.id);
    if (pendingIds.length === 0) {
      onMessage('当前列表无待评分记录', 'error');
      return;
    }
    setSelectedIds(pendingIds);
    setShowBatchModal(true);
  };

  return (
    <div>
      <div className="card mb-24">
        <div className="section-title">实操归档评分</div>
        <p style={{ fontSize: 13, color: '#666', marginBottom: 16 }}>
          查看考生上传的云端文件夹内容，按试卷标准对两道题分别评分（第1题 30 分，第2题 30 分，合计 60 分）。
        </p>
        <div className="filter-bar">
          <select
            className="form-input"
            style={{ width: 140 }}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">全部状态</option>
            <option value="open">待上传</option>
            <option value="uploading">上传中</option>
            <option value="submitted">待评分</option>
            <option value="scored">已评分</option>
          </select>
          <input
            className="form-input"
            style={{ flex: 1, minWidth: 160 }}
            placeholder="搜索准考证号或姓名"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadList()}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadList}>
            搜索
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={applyBatchToPending}>
            选中全部待评分
          </button>
          {selectedScorable.length > 0 && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowBatchModal(true)}>
              批量评分 ({selectedScorable.length})
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="empty-state">加载中...</div>
      ) : list.length === 0 ? (
        <div className="empty-state">暂无实操归档记录</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input
                    type="checkbox"
                    checked={scorableRows.length > 0 && selectedScorable.length === scorableRows.length}
                    onChange={toggleSelectAllScorable}
                  />
                </th>
                <th>准考证号</th>
                <th>姓名</th>
                <th>客观题</th>
                <th>文件数</th>
                <th>实操状态</th>
                <th>实操得分</th>
                <th>交卷时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {list.map((row) => (
                <tr key={row.id}>
                  <td>
                    {(row.status === 'submitted' || row.status === 'scored') && (
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggleSelect(row.id)}
                      />
                    )}
                  </td>
                  <td>{row.ticketNo}</td>
                  <td>{row.name}</td>
                  <td>{row.objectiveScore ?? '-'} / 40</td>
                  <td>{row.fileCount}</td>
                  <td><span className={`badge ${statusClass(row.status)}`}>{statusLabel(row.status)}</span></td>
                  <td>
                    {row.practicalScore != null
                      ? `${row.practicalScore} / 60`
                      : '-'}
                  </td>
                  <td>{row.examSubmittedAt || '-'}</td>
                  <td>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => openDetail(row.id)}>
                      查看评分
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ marginLeft: 8 }}
                      disabled={deletingId === row.id}
                      onClick={() => handleDelete(row)}
                    >
                      {deletingId === row.id ? '删除中...' : '删除'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detailId && (
        <div className="modal-overlay" onClick={closeDetail}>
          <div className="modal practical-review-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>实操归档详情</h3>
              <button type="button" className="modal-close" onClick={closeDetail}>×</button>
            </div>
            <div className="modal-body">
              {detailLoading || !detail ? (
                <div className="empty-state">加载详情...</div>
              ) : (
                <>
                  <div className="practical-review-summary">
                    <p><strong>{detail.submission.name}</strong> · {detail.submission.ticketNo}</p>
                    <p style={{ fontSize: 13, color: '#666' }}>
                      客观题 {detail.record?.objectiveScore ?? '-'} / 40 ·
                      状态 {statusLabel(detail.submission.status)} ·
                      文件 {detail.submission.fileCount} 个
                    </p>
                  </div>

                  {detail.submission.folders.map((folder) => (
                    <div key={folder.folderKey} className="practical-review-folder">
                      <h4>{folder.folderName}</h4>
                      {folder.files.length === 0 ? (
                        <p className="text-muted" style={{ fontSize: 13 }}>（空文件夹）</p>
                      ) : (
                        <ul className="practical-file-list">
                          {folder.files.map((file) => (
                            <li key={file.id}>
                              <div className="practical-file-meta">
                                <span className="practical-file-name">{file.originalName}</span>
                                <span className="practical-file-size">
                                  {formatSize(file.fileSize)} · {file.uploadedAt}
                                </span>
                              </div>
                              <div className="practical-file-actions">
                                <a
                                  href={file.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="btn btn-secondary btn-sm"
                                >
                                  预览
                                </a>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => handleDownload(file)}
                                >
                                  下载
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}

                  <div className="practical-score-form mt-24">
                    <div className="section-title">评分</div>
                    <div className="form-grid-2">
                      <div className="form-group">
                        <label className="form-label">第1题得分（0～30）</label>
                        <input
                          className="form-input"
                          type="number"
                          min="0"
                          max="30"
                          step="0.5"
                          value={scoreForm.task1Score}
                          onChange={(e) => setScoreForm({ ...scoreForm, task1Score: e.target.value })}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">第2题得分（0～30）</label>
                        <input
                          className="form-input"
                          type="number"
                          min="0"
                          max="30"
                          step="0.5"
                          value={scoreForm.task2Score}
                          onChange={(e) => setScoreForm({ ...scoreForm, task2Score: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">评语（可选）</label>
                      <textarea
                        className="form-input"
                        rows={3}
                        value={scoreForm.comment}
                        onChange={(e) => setScoreForm({ ...scoreForm, comment: e.target.value })}
                        placeholder="填写评分说明或改进建议"
                      />
                    </div>
                    <p style={{ fontSize: 13, color: '#666', marginBottom: 12 }}>
                      合计：
                      {' '}
                      {(Number(scoreForm.task1Score) || 0) + (Number(scoreForm.task2Score) || 0)}
                      {' '}
                      / 60 分
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={saving}
                      onClick={handleSaveScore}
                    >
                      {saving ? '保存中...' : '保存评分'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ marginLeft: 12 }}
                      disabled={deletingId === detailId}
                      onClick={() => handleDelete({ id: detailId, name: detail.submission.name })}
                    >
                      {deletingId === detailId ? '删除中...' : '删除归档'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showBatchModal && (
        <div className="modal-overlay" onClick={() => setShowBatchModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>批量实操评分</h3>
            <p style={{ fontSize: 13, color: '#666', marginBottom: 16 }}>
              将为选中的 {selectedScorable.length} 名考生统一填写第1题、第2题得分（各 0～30 分）。
            </p>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">第1题得分（0～30）</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  max="30"
                  step="0.5"
                  value={batchForm.task1Score}
                  onChange={(e) => setBatchForm({ ...batchForm, task1Score: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">第2题得分（0～30）</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  max="30"
                  step="0.5"
                  value={batchForm.task2Score}
                  onChange={(e) => setBatchForm({ ...batchForm, task2Score: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">统一评语（可选）</label>
              <textarea
                className="form-input"
                rows={2}
                value={batchForm.comment}
                onChange={(e) => setBatchForm({ ...batchForm, comment: e.target.value })}
              />
            </div>
            <p style={{ fontSize: 13, color: '#666' }}>
              合计：{(Number(batchForm.task1Score) || 0) + (Number(batchForm.task2Score) || 0)} / 60 分
            </p>
            <div className="flex gap-16 mt-16">
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setShowBatchModal(false)}>
                取消
              </button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={batchScoring} onClick={handleBatchScore}>
                {batchScoring ? '保存中...' : '确认批量评分'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
