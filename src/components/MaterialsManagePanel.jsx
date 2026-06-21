import { useCallback, useEffect, useRef, useState } from 'react';
import { adminApi } from '../api';

function formatSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MaterialsManagePanel({ token, onMessage }) {
  const [library, setLibrary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState('');
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await adminApi.getMaterials(token);
      setLibrary(data);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, onMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const data = await adminApi.uploadMaterials(token, files);
      onMessage(data.message);
      setLibrary(data.materials);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDelete = async (name) => {
    if (!window.confirm(`确定删除素材「${name}」？`)) return;
    setDeleting(name);
    try {
      const data = await adminApi.deleteMaterial(token, name);
      onMessage(data.message);
      setLibrary(data.materials);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setDeleting('');
    }
  };

  if (loading) {
    return <div className="empty-state">加载素材列表...</div>;
  }

  return (
    <div className="card">
      <div className="section-title">考生素材包管理</div>
      <p style={{ fontSize: 13, color: '#666', marginBottom: 16 }}>
        上传的素材将自动发布到考生端各页面，考生可预览图片并下载。支持 jpg、png、psd、zip、pdf、txt 等，单文件最大 50MB。
      </p>

      <div className="toolbar" style={{ marginBottom: 20 }}>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.gif,.webp,.psd,.zip,.pdf,.txt"
          style={{ display: 'none' }}
          onChange={handleUpload}
        />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? '上传中...' : '上传素材文件'}
        </button>
        <span style={{ fontSize: 13, color: '#999' }}>
          当前 {library?.fileCount || 0} 个文件 · 考生端实时可见
        </span>
      </div>

      {!library?.files?.length ? (
        <div className="empty-state">暂无素材，请上传 LOGO、参考图、背景等文件</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>预览</th>
                <th>文件名</th>
                <th>大小</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {library.files.map((file) => (
                <tr key={file.name}>
                  <td style={{ width: 72 }}>
                    {file.isImage ? (
                      <img
                        src={file.url}
                        alt=""
                        style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 4, border: '1px solid #eee' }}
                      />
                    ) : (
                      <span style={{ fontSize: 12, color: '#999' }}>—</span>
                    )}
                  </td>
                  <td>{file.name}</td>
                  <td>{formatSize(file.size)}</td>
                  <td>
                    <a href={file.url} download className="btn btn-secondary btn-sm" style={{ marginRight: 8 }}>
                      下载
                    </a>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={deleting === file.name}
                      onClick={() => handleDelete(file.name)}
                    >
                      {deleting === file.name ? '删除中...' : '删除'}
                    </button>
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
