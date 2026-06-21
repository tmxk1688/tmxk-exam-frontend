import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../api';

export default function ChangePasswordPanel({ token, onMessage }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await adminApi.changePassword(token, form);
      onMessage(result.message);
      setForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => {
        sessionStorage.removeItem('adminToken');
        sessionStorage.removeItem('adminUser');
        navigate('/admin');
      }, 1500);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 480 }}>
      <div className="section-title">修改管理员密码</div>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">原密码</label>
          <input
            className="form-input"
            type="password"
            required
            value={form.oldPassword}
            onChange={(e) => setForm({ ...form, oldPassword: e.target.value })}
            autoComplete="current-password"
          />
        </div>
        <div className="form-group">
          <label className="form-label">新密码</label>
          <input
            className="form-input"
            type="password"
            required
            minLength={6}
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            autoComplete="new-password"
          />
        </div>
        <div className="form-group">
          <label className="form-label">确认新密码</label>
          <input
            className="form-input"
            type="password"
            required
            minLength={6}
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            autoComplete="new-password"
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? '提交中...' : '修改密码'}
        </button>
      </form>
      <p style={{ fontSize: '13px', color: '#999', marginTop: 16 }}>
        密码修改成功后将自动退出，请使用新密码重新登录。
      </p>
    </div>
  );
}
