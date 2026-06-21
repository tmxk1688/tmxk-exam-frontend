import { useState, useEffect } from 'react';
import { adminApi } from '../api';

const EMPTY = {
  ticket_no: '', name: '', id_number: '', position: '',
  exam_site: '', exam_room: '', seat_no: '', exam_time: '',
  department: '', phone: ''
};

export default function CandidateEditModal({ open, candidateId, token, onClose, onSaved }) {
  const [form, setForm] = useState({ ...EMPTY });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !candidateId) return;
    setLoading(true);
    setError('');
    adminApi.getCandidate(token, candidateId)
      .then((c) => {
        setForm({
          ticket_no: c.ticketNo || '',
          name: c.name || '',
          id_number: c.idNumber || '',
          position: c.position || '',
          exam_site: c.examSite || '',
          exam_room: c.examRoom || '',
          seat_no: c.seatNo || '',
          exam_time: c.examTime || '',
          department: c.department || '',
          phone: c.phone || ''
        });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [open, candidateId, token]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await adminApi.updateCandidate(token, candidateId, form);
      onSaved('考生信息已更新');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <h3>编辑考生信息</h3>
        {error && <div className="alert alert-error">{error}</div>}
        {loading ? (
          <p style={{ color: '#999', padding: '20px 0' }}>加载中...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">准考证号 *</label>
                <input className="form-input" required value={form.ticket_no} onChange={(e) => setForm({ ...form, ticket_no: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">姓名 *</label>
                <input className="form-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">身份证号</label>
                <input className="form-input" value={form.id_number} onChange={(e) => setForm({ ...form, id_number: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">报考职位</label>
                <input className="form-input" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">考点名称</label>
                <input className="form-input" value={form.exam_site} onChange={(e) => setForm({ ...form, exam_site: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">考场号</label>
                <input className="form-input" value={form.exam_room} onChange={(e) => setForm({ ...form, exam_room: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">座位号</label>
                <input className="form-input" value={form.seat_no} onChange={(e) => setForm({ ...form, seat_no: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">考试时间</label>
                <input className="form-input" value={form.exam_time} onChange={(e) => setForm({ ...form, exam_time: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-16 mt-16">
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>取消</button>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
