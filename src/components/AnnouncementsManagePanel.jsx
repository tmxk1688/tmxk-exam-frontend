import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api';

const EMPTY_FORM = { title: '考场公告', content: '', enabled: true, pinned: false };

export default function AnnouncementsManagePanel({ token, onMessage }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await adminApi.getAnnouncements(token);
      setList(data);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, onMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setForm({ ...EMPTY_FORM });
    setEditId(null);
  };

  const handleEdit = (item) => {
    setEditId(item.id);
    setForm({
      title: item.title,
      content: item.content,
      enabled: item.enabled,
      pinned: item.pinned
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.content.trim()) {
      onMessage('请填写公告内容', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editId) {
        await adminApi.updateAnnouncement(token, editId, form);
        onMessage('公告已更新');
      } else {
        await adminApi.addAnnouncement(token, form);
        onMessage('公告已发布');
      }
      resetForm();
      await load();
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`确定删除公告「${item.title}」？`)) return;
    try {
      await adminApi.deleteAnnouncement(token, item.id);
      onMessage('公告已删除');
      if (editId === item.id) resetForm();
      await load();
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="card mb-24">
        <div className="section-title">{editId ? '编辑公告' : '发布考场公告'}</div>
        <p style={{ fontSize: 13, color: '#666', marginBottom: 16 }}>
          公告将显示在考生端登录页、考前确认、状态总览、实操上传等页面顶部。
        </p>
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">标题</label>
            <input
              className="form-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="如：考场通知"
            />
          </div>
          <div className="form-group">
            <label className="form-label">公告内容 *</label>
            <textarea
              className="form-input"
              rows={4}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="请输入通知内容，如实操开始时间、素材包更新说明等"
            />
          </div>
          <div className="form-group" style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={form.enabled}
                onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              />
              立即发布（考生可见）
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              />
              置顶显示
            </label>
          </div>
          <div className="flex gap-16">
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? '保存中...' : (editId ? '保存修改' : '发布公告')}
            </button>
            {editId && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={resetForm}>
                取消编辑
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="section-title">公告列表</div>
        {loading ? (
          <div className="empty-state">加载中...</div>
        ) : list.length === 0 ? (
          <div className="empty-state">暂无公告</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>标题</th>
                  <th>内容</th>
                  <th>状态</th>
                  <th>更新时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {list.map((item) => (
                  <tr key={item.id}>
                    <td>{item.title}{item.pinned ? ' 📌' : ''}</td>
                    <td style={{ maxWidth: 280, whiteSpace: 'pre-wrap' }}>{item.content}</td>
                    <td>{item.enabled ? '已发布' : '已隐藏'}</td>
                    <td>{item.updatedAt}</td>
                    <td>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEdit(item)}>
                        编辑
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        style={{ marginLeft: 8 }}
                        onClick={() => handleDelete(item)}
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
    </div>
  );
}
