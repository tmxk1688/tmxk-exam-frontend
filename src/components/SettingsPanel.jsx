import { useState, useEffect } from 'react';
import { adminApi } from '../api';

function toLocalInput(str) {
  if (!str) return '';
  return str.includes('T') ? str.slice(0, 16) : str.replace(' ', 'T').slice(0, 16);
}

function fromLocalInput(str) {
  if (!str) return '';
  return str.replace('T', ' ');
}

export default function SettingsPanel({ token, onMessage }) {
  const [form, setForm] = useState({
    examEnabled: true,
    durationMinutes: 45,
    openAt: '',
    closeAt: '',
    closedMessage: '考试尚未开放，请稍后再试',
    showAnswerReview: false,
    proctorEnabled: true,
    proctorScreenRequired: false,
    proctorCameraRequired: false,
    practicalUploadEnabled: true,
    practicalMaxFileMb: 50,
    practicalDeadline: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    adminApi.getSettings(token)
      .then((s) => {
        setForm({
          examEnabled: s.examEnabled,
          durationMinutes: s.durationMinutes,
          openAt: toLocalInput(s.openAt),
          closeAt: toLocalInput(s.closeAt),
          closedMessage: s.closedMessage || '考试尚未开放，请稍后再试',
          showAnswerReview: !!s.showAnswerReview,
          proctorEnabled: s.proctorEnabled !== false,
          proctorScreenRequired: !!s.proctorScreenRequired,
          proctorCameraRequired: !!s.proctorCameraRequired,
          practicalUploadEnabled: s.practicalUploadEnabled !== false,
          practicalMaxFileMb: s.practicalMaxFileMb || 50,
          practicalDeadline: toLocalInput(s.practicalDeadline)
        });
      })
      .catch((err) => onMessage(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [token, onMessage]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await adminApi.updateSettings(token, {
        examEnabled: form.examEnabled,
        durationMinutes: parseInt(form.durationMinutes, 10) || 45,
        openAt: fromLocalInput(form.openAt),
        closeAt: fromLocalInput(form.closeAt),
        closedMessage: form.closedMessage,
        showAnswerReview: form.showAnswerReview,
        proctorEnabled: form.proctorEnabled,
        proctorScreenRequired: form.proctorScreenRequired,
        proctorCameraRequired: form.proctorCameraRequired,
        practicalUploadEnabled: form.practicalUploadEnabled,
        practicalMaxFileMb: parseInt(form.practicalMaxFileMb, 10) || 50,
        practicalDeadline: fromLocalInput(form.practicalDeadline)
      });
      setForm({
        examEnabled: result.settings.examEnabled,
        durationMinutes: result.settings.durationMinutes,
        openAt: toLocalInput(result.settings.openAt),
        closeAt: toLocalInput(result.settings.closeAt),
        closedMessage: result.settings.closedMessage,
        showAnswerReview: !!result.settings.showAnswerReview,
        proctorEnabled: result.settings.proctorEnabled !== false,
        proctorScreenRequired: !!result.settings.proctorScreenRequired,
        proctorCameraRequired: !!result.settings.proctorCameraRequired,
        practicalUploadEnabled: result.settings.practicalUploadEnabled !== false,
        practicalMaxFileMb: result.settings.practicalMaxFileMb || 50,
        practicalDeadline: toLocalInput(result.settings.practicalDeadline)
      });
      onMessage('考试设置已保存');
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="empty-state">加载设置中...</div>;
  }

  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <div className="section-title">考试开关与参数配置</div>
      <form onSubmit={handleSave}>
        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={form.examEnabled}
              onChange={(e) => setForm({ ...form, examEnabled: e.target.checked })}
            />
            开放考试（关闭后新考生无法登录，已在考考生可继续）
          </label>
        </div>

        <div className="form-group">
          <label className="form-label">考试时长（分钟）</label>
          <input
            className="form-input"
            type="number"
            min="1"
            max="300"
            value={form.durationMinutes}
            onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
          />
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">开放开始时间（可选）</label>
            <input
              className="form-input"
              type="datetime-local"
              value={form.openAt}
              onChange={(e) => setForm({ ...form, openAt: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">开放截止时间（可选）</label>
            <input
              className="form-input"
              type="datetime-local"
              value={form.closeAt}
              onChange={(e) => setForm({ ...form, closeAt: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">关闭时的提示语</label>
          <input
            className="form-input"
            value={form.closedMessage}
            onChange={(e) => setForm({ ...form, closedMessage: e.target.value })}
            placeholder="考试尚未开放，请稍后再试"
          />
        </div>

        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={form.proctorEnabled}
              onChange={(e) => setForm({ ...form, proctorEnabled: e.target.checked })}
            />
            开启实时监考（管理员可查看在考考生状态与屏幕预览）
          </label>
        </div>

        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={form.proctorScreenRequired}
              onChange={(e) => setForm({ ...form, proctorScreenRequired: e.target.checked })}
              disabled={!form.proctorEnabled}
            />
            强制考生开启屏幕共享（进入考试后自动请求共享整个屏幕）
          </label>
        </div>

        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={form.proctorCameraRequired}
              onChange={(e) => setForm({ ...form, proctorCameraRequired: e.target.checked })}
              disabled={!form.proctorEnabled}
            />
            强制考生开启摄像头（监考端可查看实时画面）
          </label>
        </div>

        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={form.showAnswerReview}
              onChange={(e) => setForm({ ...form, showAnswerReview: e.target.checked })}
            />
            允许考生交卷后查看客观题对错与解析
          </label>
        </div>

        <div className="section-title mt-24" style={{ fontSize: 15 }}>实操云端归档</div>

        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={form.practicalUploadEnabled}
              onChange={(e) => setForm({ ...form, practicalUploadEnabled: e.target.checked })}
            />
            开放实操云端上传（关闭后考生无法上传新文件）
          </label>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">单文件大小上限（MB）</label>
            <input
              className="form-input"
              type="number"
              min="1"
              max="200"
              value={form.practicalMaxFileMb}
              onChange={(e) => setForm({ ...form, practicalMaxFileMb: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">上传截止时间（可选）</label>
            <input
              className="form-input"
              type="datetime-local"
              value={form.practicalDeadline}
              onChange={(e) => setForm({ ...form, practicalDeadline: e.target.value })}
            />
          </div>
        </div>

        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? '保存中...' : '保存设置'}
        </button>
      </form>

      <div className="alert alert-info mt-24" style={{ fontSize: '13px' }}>
        <strong>说明</strong><br />
        关闭考试开关或超出时间窗口后，新考生无法登录；已在考试中的考生不受影响。<br />
        修改考试时长仅对新开始的考试生效，进行中的考试仍按开始时记录的时长计时。
      </div>
    </div>
  );
}
