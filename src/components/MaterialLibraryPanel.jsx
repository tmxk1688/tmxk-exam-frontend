import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { examApi } from '../api';

function formatSize(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileTypeIcon({ ext, isImage }) {
  if (isImage) {
    return (
      <svg className="material-file-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="M21 15l-5-5L5 21" />
      </svg>
    );
  }
  return (
    <svg className="material-file-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

export default function MaterialLibraryPanel({
  variant = 'embedded',
  className = '',
  showTitle = null,
  collapseAfter = 6
}) {
  const [library, setLibrary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    examApi.getMaterials()
      .then(setLibrary)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const titleVisible = showTitle ?? (variant === 'full' || variant === 'teaser');
  const rootClass = [
    'material-library',
    variant !== 'full' ? `material-library--${variant}` : '',
    className
  ].filter(Boolean).join(' ');

  if (loading) {
    return (
      <div className={rootClass}>
        <p className="material-library-muted">加载考生素材包...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={rootClass}>
        <div className="alert alert-error material-library-alert">{error}</div>
      </div>
    );
  }

  if (!library) return null;

  const files = library.files || [];
  const visibleFiles = expanded || files.length <= collapseAfter
    ? files
    : files.slice(0, collapseAfter);
  const hiddenCount = files.length - visibleFiles.length;

  const bundleBtn = library.bundleUrl ? (
    <a href={library.bundleUrl} className="btn btn-primary btn-sm material-library-bundle" download>
      打包下载全部
    </a>
  ) : null;

  if (variant === 'teaser') {
    return (
      <div className={rootClass}>
        <div className="material-library-teaser">
          <div className="material-library-teaser-main">
            <span className="material-library-teaser-icon" aria-hidden>素材</span>
            <div>
              <div className="material-library-teaser-title">{library.title}</div>
              <p className="material-library-teaser-meta">
                {files.length > 0
                  ? `共 ${library.fileCount} 个文件，供 PS / AI 创作使用`
                  : '素材包暂未上传，请联系监考员'}
              </p>
            </div>
          </div>
          <div className="material-library-teaser-actions">
            {bundleBtn}
            <Link to="/help#materials" className="material-library-link">
              查看全部
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={rootClass} id={variant === 'full' ? 'materials' : undefined}>
      <div className="material-library-toolbar">
        <div className="material-library-meta">
          {titleVisible && (
            <div className="material-library-title">{library.title}</div>
          )}
          <p className="material-library-desc">{library.description}</p>
          {files.length > 0 && (
            <div className="material-library-stats">
              <span className="material-stat-chip">{library.fileCount} 个文件</span>
              {library.imageCount > 0 && (
                <span className="material-stat-chip">{library.imageCount} 张可预览</span>
              )}
            </div>
          )}
        </div>
        {bundleBtn}
      </div>

      {files.length > 0 ? (
        <>
          <ul className="material-file-list">
            {visibleFiles.map((file) => (
              <li key={file.name} className="material-file-row">
                <div className="material-file-leading">
                  {file.isImage ? (
                    <a
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="material-file-thumb"
                      title="点击预览"
                    >
                      <img src={file.url} alt="" loading="lazy" />
                    </a>
                  ) : (
                    <span className="material-file-icon-wrap">
                      <FileTypeIcon ext={file.ext} isImage={false} />
                    </span>
                  )}
                </div>
                <div className="material-file-body">
                  <span className="material-file-name" title={file.name}>{file.name}</span>
                  <span className="material-file-size">{formatSize(file.size)}</span>
                </div>
                <a href={file.url} download className="material-file-download" title={`下载 ${file.name}`}>
                  下载
                </a>
              </li>
            ))}
          </ul>
          {hiddenCount > 0 && (
            <button
              type="button"
              className="material-library-more"
              onClick={() => setExpanded(true)}
            >
              展开其余 {hiddenCount} 个文件
            </button>
          )}
          {expanded && files.length > collapseAfter && (
            <button
              type="button"
              className="material-library-more"
              onClick={() => setExpanded(false)}
            >
              收起列表
            </button>
          )}
        </>
      ) : (
        <div className="alert alert-warning material-library-alert">
          素材包暂未上传文件，请联系监考员在管理后台「素材管理」中上传。
        </div>
      )}
    </div>
  );
}
