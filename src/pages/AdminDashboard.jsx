import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { adminApi } from '../api';
import AppHeader from '../components/AppHeader';
import CandidateEditModal from '../components/CandidateEditModal';
import RecordDetailModal from '../components/RecordDetailModal';
import TicketPrintModal from '../components/TicketPrintModal';
import SettingsPanel from '../components/SettingsPanel';
import ChangePasswordPanel from '../components/ChangePasswordPanel';
import OperationLogsPanel from '../components/OperationLogsPanel';
import PracticalReviewPanel from '../components/PracticalReviewPanel';
import AnnouncementsManagePanel from '../components/AnnouncementsManagePanel';
import MaterialsManagePanel from '../components/MaterialsManagePanel';
import ProctorPanel from '../components/ProctorPanel';
import DashboardOverviewPanel from '../components/DashboardOverviewPanel';
import ComprehensiveScoresPanel from '../components/ComprehensiveScoresPanel';
import QuestionsManagePanel from '../components/QuestionsManagePanel';
import AbnormalCandidatesPanel from '../components/AbnormalCandidatesPanel';
import TranscriptsManagePanel from '../components/TranscriptsManagePanel';
import SystemCachePanel from '../components/SystemCachePanel';
import AdminSidebar, { getAdminTabLabel } from '../components/AdminSidebar';

const STATUS_MAP = {
  pending: { label: '待考', cls: 'badge-pending' },
  in_progress: { label: '考试中', cls: 'badge-progress' },
  submitted: { label: '已交卷', cls: 'badge-submitted' }
};

const EMPTY_FORM = {
  ticket_no: '', name: '', id_number: '', position: '',
  exam_site: '', exam_room: '', seat_no: '', exam_time: '',
  department: '', phone: ''
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const token = sessionStorage.getItem('adminToken');
  const adminUser = sessionStorage.getItem('adminUser');

  const [tab, setTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [practicalFocusId, setPracticalFocusId] = useState(null);
  const [candidates, setCandidates] = useState([]);
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState('');
  const [examSiteFilter, setExamSiteFilter] = useState('');
  const [filterOptions, setFilterOptions] = useState({ positions: [], examSites: [] });
  const [selectedIds, setSelectedIds] = useState([]);
  const [batchRoom, setBatchRoom] = useState('');
  const [batchSeatPrefix, setBatchSeatPrefix] = useState('');
  const [batchLoading, setBatchLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [msgType, setMsgType] = useState('success');

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [avatarFile, setAvatarFile] = useState(null);
  const avatarInputRef = useRef(null);

  const [editId, setEditId] = useState(null);
  const [ticketId, setTicketId] = useState(null);
  const [recordId, setRecordId] = useState(null);
  const [exporting, setExporting] = useState(false);

  const showMsg = useCallback((text, type = 'success') => {
    setMsg(text);
    setMsgType(type);
    setTimeout(() => setMsg(''), 4000);
  }, []);

  const loadData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (positionFilter) params.position = positionFilter;
      if (examSiteFilter) params.exam_site = examSiteFilter;

      const [c, r, filters] = await Promise.all([
        adminApi.getCandidates(token, params),
        adminApi.getRecords(token),
        adminApi.getFilterOptions(token)
      ]);
      setCandidates(c);
      setRecords(r);
      setFilterOptions(filters);
      setSelectedIds((prev) => prev.filter((id) => c.some((item) => item.id === id)));
    } catch {
      sessionStorage.removeItem('adminToken');
      navigate('/admin');
    } finally {
      setLoading(false);
    }
  }, [token, search, statusFilter, positionFilter, examSiteFilter, navigate]);

  useEffect(() => {
    if (!token) {
      navigate('/admin');
      return;
    }
    loadData();
  }, [token, navigate, loadData]);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      const result = await adminApi.addCandidate(token, form);
      if (avatarFile && result.id) {
        await adminApi.uploadAvatar(token, result.id, avatarFile);
      }
      showMsg('考生添加成功');
      setForm({ ...EMPTY_FORM });
      setAvatarFile(null);
      loadData();
    } catch (err) {
      showMsg(err.message, 'error');
    }
  };

  const handleAvatarUpload = async (candidateId, file) => {
    if (!file) return;
    try {
      await adminApi.uploadAvatar(token, candidateId, file);
      showMsg('头像上传成功');
      loadData();
    } catch (err) {
      showMsg(err.message, 'error');
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const { candidates: list } = await adminApi.uploadFile(token, file);
      const result = await adminApi.batchImport(token, list);
      showMsg(result.message);
      loadData();
    } catch (err) {
      showMsg(err.message, 'error');
    }
    e.target.value = '';
  };

  const handleDelete = async (id) => {
    if (!confirm('确定删除该考生？')) return;
    try {
      await adminApi.deleteCandidate(token, id);
      showMsg('删除成功');
      loadData();
    } catch (err) {
      showMsg(err.message, 'error');
    }
  };

  const handleClearAll = async () => {
    if (!confirm('确定清空全部考生数据？此操作不可恢复！')) return;
    try {
      await adminApi.clearAll(token);
      showMsg('已清空');
      loadData();
    } catch (err) {
      showMsg(err.message, 'error');
    }
  };

  const handleReset = async (id, name) => {
    if (!confirm(`确定重置「${name}」的考试？将清除答题记录，考生可重新登录考试。`)) return;
    try {
      await adminApi.resetExam(token, id);
      showMsg('考试已重置');
      loadData();
    } catch (err) {
      showMsg(err.message, 'error');
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await adminApi.exportRecords(token);
      showMsg('成绩 Excel 已导出');
    } catch (err) {
      showMsg(err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteRecord = async (record) => {
    if (!confirm(`确定删除「${record.name}」的成绩记录？\n将同时清除关联的实操归档与监考事件，考生状态将自动更新。`)) return;
    try {
      await adminApi.deleteRecord(token, record.id);
      showMsg('成绩记录已删除');
      loadData();
    } catch (err) {
      showMsg(err.message, 'error');
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === candidates.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(candidates.map((c) => c.id));
    }
  };

  const handleBatchAction = async (action) => {
    if (selectedIds.length === 0) {
      showMsg('请先勾选考生', 'error');
      return;
    }

    if (action === 'delete') {
      if (!confirm(`确定删除选中的 ${selectedIds.length} 名考生？此操作不可恢复。`)) return;
    } else if (action === 'reset') {
      if (!confirm(`确定重置选中的 ${selectedIds.length} 名考生的考试？`)) return;
    } else if (action === 'assign') {
      if (!batchRoom.trim()) {
        showMsg('请填写考场号', 'error');
        return;
      }
    }

    setBatchLoading(true);
    try {
      const result = await adminApi.batchAction(token, {
        ids: selectedIds,
        action,
        exam_room: batchRoom,
        seat_prefix: batchSeatPrefix
      });
      showMsg(result.message);
      setSelectedIds([]);
      loadData();
    } catch (err) {
      showMsg(err.message, 'error');
    } finally {
      setBatchLoading(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPositionFilter('');
    setExamSiteFilter('');
  };

  const logout = () => {
    sessionStorage.removeItem('adminToken');
    sessionStorage.removeItem('adminUser');
    navigate('/admin');
  };

  return (
    <div className="app-page admin-page">
      <AppHeader
        title="考试管理后台"
        subtitle={`${getAdminTabLabel(tab)} · ${adminUser}`}
        homeLink="/admin"
        actions={
          <>
            <Link to="/" className="btn btn-secondary btn-sm">考生入口</Link>
            <button className="btn btn-danger btn-sm" onClick={logout}>退出登录</button>
          </>
        }
      />

      <div className="app-container admin-container">
        {msg && <div className={`alert alert-${msgType === 'error' ? 'error' : 'success'}`}>{msg}</div>}

        <div className="admin-layout">
          <AdminSidebar
            activeTab={tab}
            onChange={setTab}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
          />

          <main className="admin-main">
        {tab === 'dashboard' && (
          <DashboardOverviewPanel
            token={token}
            onMessage={showMsg}
            onNavigate={(nextTab) => setTab(nextTab)}
          />
        )}

        {tab === 'scores' && (
          <ComprehensiveScoresPanel
            token={token}
            onMessage={showMsg}
            onOpenPractical={(submissionId) => {
              setPracticalFocusId(submissionId);
              setTab('practical');
            }}
          />
        )}

        {tab === 'candidates' && (
          <div className="card">
            <div className="toolbar" style={{ flexWrap: 'wrap', gap: 8 }}>
              <input
                className="form-input"
                style={{ maxWidth: 220 }}
                placeholder="搜索准考证号或姓名..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select className="form-input" style={{ maxWidth: 120 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">全部状态</option>
                <option value="pending">待考</option>
                <option value="in_progress">考试中</option>
                <option value="submitted">已交卷</option>
              </select>
              <select className="form-input" style={{ maxWidth: 160 }} value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)}>
                <option value="">全部岗位</option>
                {filterOptions.positions.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select className="form-input" style={{ maxWidth: 160 }} value={examSiteFilter} onChange={(e) => setExamSiteFilter(e.target.value)}>
                <option value="">全部考点</option>
                {filterOptions.examSites.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button className="btn btn-secondary btn-sm" onClick={loadData}>筛选</button>
              <button className="btn btn-secondary btn-sm" onClick={clearFilters}>重置</button>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                导入 Excel
                <input type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleUpload} />
              </label>
              <button className="btn btn-danger btn-sm" onClick={handleClearAll}>清空全部</button>
            </div>

            {selectedIds.length > 0 && (
              <div className="batch-bar">
                <span>已选 {selectedIds.length} 人</span>
                <button className="btn btn-secondary btn-sm" disabled={batchLoading} onClick={() => handleBatchAction('reset')}>批量重置考试</button>
                <button className="btn btn-danger btn-sm" disabled={batchLoading} onClick={() => handleBatchAction('delete')}>批量删除</button>
                <input
                  className="form-input"
                  style={{ maxWidth: 100 }}
                  placeholder="考场号"
                  value={batchRoom}
                  onChange={(e) => setBatchRoom(e.target.value)}
                />
                <input
                  className="form-input"
                  style={{ maxWidth: 100 }}
                  placeholder="座位前缀"
                  value={batchSeatPrefix}
                  onChange={(e) => setBatchSeatPrefix(e.target.value)}
                />
                <button className="btn btn-primary btn-sm" disabled={batchLoading} onClick={() => handleBatchAction('assign')}>批量分配考场</button>
              </div>
            )}

            {loading ? (
              <div className="empty-state">加载中...</div>
            ) : candidates.length === 0 ? (
              <div className="empty-state">
                <p>暂无考生数据</p>
                <p style={{ fontSize: '13px', marginTop: 8 }}>请通过「添加考生」或「导入 Excel」上传考生信息</p>
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}>
                        <input
                          type="checkbox"
                          checked={candidates.length > 0 && selectedIds.length === candidates.length}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th>照片</th>
                      <th>准考证号</th>
                      <th>姓名</th>
                      <th>身份证号</th>
                      <th>报考职位</th>
                      <th>考点</th>
                      <th>状态</th>
                      <th>得分</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {candidates.map((c) => {
                      const st = STATUS_MAP[c.status] || STATUS_MAP.pending;
                      const avatarUrl = c.avatar ? `/uploads/avatars/${c.avatar}` : null;
                      return (
                        <tr key={c.id}>
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(c.id)}
                              onChange={() => toggleSelect(c.id)}
                            />
                          </td>
                          <td>
                            {avatarUrl ? (
                              <img src={avatarUrl} alt="" className="avatar-thumb" />
                            ) : (
                              <div className="avatar-thumb-placeholder">无</div>
                            )}
                          </td>
                          <td><code>{c.ticket_no}</code></td>
                          <td>{c.name}</td>
                          <td>{c.id_number || '—'}</td>
                          <td>{c.position || '—'}</td>
                          <td>{c.exam_site || '—'}</td>
                          <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                          <td>{c.objective_score != null ? `${c.objective_score} 分` : '—'}</td>
                          <td>
                            <div className="action-btns">
                              <button className="btn btn-secondary btn-sm" onClick={() => setEditId(c.id)}>编辑</button>
                              <button className="btn btn-secondary btn-sm" onClick={() => setTicketId(c.id)}>准考证</button>
                              {c.status !== 'pending' && (
                                <button className="btn btn-secondary btn-sm" onClick={() => handleReset(c.id, c.name)}>重置考试</button>
                              )}
                              {c.record_id && c.status === 'submitted' && (
                                <button className="btn btn-secondary btn-sm" onClick={() => setRecordId(c.record_id)}>答卷</button>
                              )}
                              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                                照片
                                <input type="file" accept="image/*" hidden onChange={(e) => handleAvatarUpload(c.id, e.target.files?.[0])} />
                              </label>
                              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(c.id)}>删除</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'abnormal' && (
          <AbnormalCandidatesPanel
            token={token}
            onMessage={showMsg}
            onOpenPractical={(submissionId) => {
              setPracticalFocusId(submissionId);
              setTab('practical');
            }}
          />
        )}

        {tab === 'transcripts' && (
          <TranscriptsManagePanel token={token} onMessage={showMsg} />
        )}

        {tab === 'records' && (
          <div className="card">
            <div className="toolbar">
              <button className="btn btn-primary btn-sm" onClick={handleExport} disabled={exporting || records.length === 0}>
                {exporting ? '导出中...' : '导出 Excel'}
              </button>
              <span style={{ fontSize: '13px', color: '#999' }}>共 {records.length} 条交卷记录</span>
            </div>
            {records.length === 0 ? (
              <div className="empty-state">暂无交卷记录</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>准考证号</th>
                      <th>姓名</th>
                      <th>报考职位</th>
                      <th>客观题得分</th>
                      <th>用时</th>
                      <th>交卷时间</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={r.id}>
                        <td><code>{r.ticket_no}</code></td>
                        <td>{r.name}</td>
                        <td>{r.position || '—'}</td>
                        <td><strong style={{ color: 'var(--primary)' }}>{r.objective_score} 分</strong></td>
                        <td>{r.duration_seconds ? `${Math.floor(r.duration_seconds / 60)} 分钟` : '—'}</td>
                        <td>{r.submitted_at || '—'}</td>
                        <td>
                          <button className="btn btn-secondary btn-sm" onClick={() => setRecordId(r.id)}>查看答卷</button>
                          <button
                            className="btn btn-danger btn-sm"
                            style={{ marginLeft: 8 }}
                            onClick={() => handleDeleteRecord(r)}
                          >
                            删除
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'practical' && (
          <PracticalReviewPanel
            token={token}
            onMessage={showMsg}
            initialDetailId={practicalFocusId}
            onDetailClosed={() => setPracticalFocusId(null)}
          />
        )}

        {tab === 'papers' && (
          <QuestionsManagePanel token={token} onMessage={showMsg} />
        )}

        {tab === 'materials' && (
          <MaterialsManagePanel token={token} onMessage={showMsg} />
        )}

        {tab === 'announcements' && (
          <AnnouncementsManagePanel token={token} onMessage={showMsg} />
        )}

        {tab === 'proctor' && (
          <ProctorPanel token={token} active={tab === 'proctor'} onMessage={showMsg} />
        )}

        {tab === 'add' && (
          <div className="card" style={{ maxWidth: 640 }}>
            <div className="section-title">添加考生（参考准考证格式）</div>
            <form onSubmit={handleAdd}>
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">准考证号 *</label>
                  <input className="form-input" required value={form.ticket_no} onChange={(e) => setForm({ ...form, ticket_no: e.target.value })} placeholder="如：20233660014" />
                </div>
                <div className="form-group">
                  <label className="form-label">姓名 *</label>
                  <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">身份证号</label>
                  <input className="form-input" value={form.id_number} onChange={(e) => setForm({ ...form, id_number: e.target.value })} placeholder="如：TM201907031763927" />
                </div>
                <div className="form-group">
                  <label className="form-label">报考职位</label>
                  <input className="form-input" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="如：AIGC成员" />
                </div>
                <div className="form-group">
                  <label className="form-label">考点名称</label>
                  <input className="form-input" value={form.exam_site} onChange={(e) => setForm({ ...form, exam_site: e.target.value })} placeholder="如：图书馆" />
                </div>
                <div className="form-group">
                  <label className="form-label">考场号</label>
                  <input className="form-input" value={form.exam_room} onChange={(e) => setForm({ ...form, exam_room: e.target.value })} placeholder="如：随机" />
                </div>
                <div className="form-group">
                  <label className="form-label">座位号</label>
                  <input className="form-input" value={form.seat_no} onChange={(e) => setForm({ ...form, seat_no: e.target.value })} placeholder="如：随机" />
                </div>
                <div className="form-group">
                  <label className="form-label">考试时间</label>
                  <input className="form-input" value={form.exam_time} onChange={(e) => setForm({ ...form, exam_time: e.target.value })} placeholder="如：2026.6.13-2026.6.20" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">考生照片</label>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="form-input"
                  onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
                />
                <p style={{ fontSize: '12px', color: '#999', marginTop: 6 }}>建议上传证件照，JPG/PNG，不超过 2MB</p>
              </div>
              <button className="btn btn-primary" type="submit">添加考生</button>
            </form>

            <div className="alert alert-info mt-24" style={{ fontSize: '13px' }}>
              <strong>Excel 导入列名</strong><br />
              准考证号、姓名、身份证号、报考职位、考点名称、考场号、座位号、考试时间（后几列可选）<br />
              照片需在导入后于考生列表中单独上传
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <SettingsPanel token={token} onMessage={showMsg} />
        )}

        {tab === 'cache' && (
          <SystemCachePanel token={token} onMessage={showMsg} />
        )}

        {tab === 'logs' && (
          <OperationLogsPanel token={token} onMessage={showMsg} />
        )}

        {tab === 'password' && (
          <ChangePasswordPanel token={token} onMessage={showMsg} />
        )}
          </main>
        </div>
      </div>

      <footer className="app-footer">
        © 2026 天马行空创意团队 · 考试云系统管理后台
      </footer>

      <CandidateEditModal
        open={!!editId}
        candidateId={editId}
        token={token}
        onClose={() => setEditId(null)}
        onSaved={showMsg}
      />
      <TicketPrintModal
        open={!!ticketId}
        candidateId={ticketId}
        token={token}
        onClose={() => setTicketId(null)}
      />
      <RecordDetailModal
        open={!!recordId}
        recordId={recordId}
        token={token}
        onClose={() => setRecordId(null)}
      />
    </div>
  );
}
