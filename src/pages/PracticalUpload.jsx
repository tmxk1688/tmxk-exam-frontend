import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CaptchaField from '../components/CaptchaField';
import MaterialLibraryPanel from '../components/MaterialLibraryPanel';
import AnnouncementBoard from '../components/AnnouncementBoard';
import PracticalDeadlineBanner from '../components/PracticalDeadlineBanner';
import {
  validatePracticalFile,
  validatePracticalFinalize
} from '../utils/practicalFileValidation';
import {
  loadPracticalToken,
  practicalApi,
  storePracticalToken
} from '../api';

const WORKBENCH_STEPS = [
  { key: 'enter', label: '进入工作台' },
  { key: 'upload', label: '上传作品' },
  { key: 'submit', label: '确认提交' },
  { key: 'wait', label: '等待评分' }
];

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
    submitted: '已提交待评',
    scored: '已评分'
  };
  return map[status] || status;
}

function stepIndexForStatus(status) {
  if (status === 'scored' || status === 'submitted') return 3;
  return 1;
}

function FolderUploadZone({
  folder,
  task,
  readOnly,
  uploadEnabled,
  uploadingKey,
  onUpload,
  onDelete
}) {
  const inputRef = useRef(null);
  const isUploading = uploadingKey === folder.folderKey;
  const hasFile = folder.files.length >= 1;

  useEffect(() => {
    if (!isUploading && inputRef.current) {
      inputRef.current.value = '';
    }
  }, [isUploading]);

  const openFilePicker = () => {
    inputRef.current?.click();
  };

  return (
    <div className={`practical-wb-dropzone ${hasFile ? 'has-file' : ''} ${isUploading ? 'uploading' : ''}`}>
      {!readOnly && uploadEnabled && (
        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.psd,.zip,.gif,.webp,.pdf"
          className="practical-wb-file-input"
          onChange={(e) => onUpload(folder.folderKey, e.target.files?.[0])}
        />
      )}

      {hasFile ? (
        <div className="practical-wb-dropzone-filled">
          <div className="practical-wb-dropzone-icon practical-wb-dropzone-icon-ok">✓</div>
          <p className="practical-wb-dropzone-title">已归档 1 个文件</p>
          <ul className="practical-wb-file-cards">
            {folder.files.map((file) => (
              <li key={file.id} className="practical-wb-file-card">
                <div className="practical-wb-file-card-icon">📄</div>
                <div className="practical-wb-file-card-body">
                  <span className="practical-wb-file-card-name">{file.originalName}</span>
                  <span className="practical-wb-file-card-meta">
                    {formatSize(file.fileSize)} · {file.uploadedAt}
                  </span>
                </div>
                <div className="practical-wb-file-card-actions">
                  <a href={file.url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                    预览
                  </a>
                  {!readOnly && (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(file.id)}>
                      删除
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {!readOnly && uploadEnabled && (
            <button
              type="button"
              className="btn btn-secondary btn-sm practical-wb-reupload-btn"
              disabled={isUploading}
              onClick={openFilePicker}
            >
              {isUploading ? '上传中...' : '更换文件'}
            </button>
          )}
        </div>
      ) : (
        <div
          className="practical-wb-dropzone-empty"
          role={!readOnly && uploadEnabled ? 'button' : undefined}
          tabIndex={!readOnly && uploadEnabled ? 0 : undefined}
          onClick={() => !readOnly && uploadEnabled && !isUploading && openFilePicker()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !readOnly && uploadEnabled) openFilePicker();
          }}
        >
          <div className="practical-wb-dropzone-icon">↑</div>
          <p className="practical-wb-dropzone-title">
            {isUploading ? '正在上传...' : '拖拽或点击上传作品'}
          </p>
          <p className="practical-wb-dropzone-hint">
            支持 JPG / PNG / PSD / ZIP / PDF 等 · 本文件夹限 1 个文件
          </p>
          {!readOnly && uploadEnabled && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={isUploading}
              onClick={(e) => {
                e.stopPropagation();
                openFilePicker();
              }}
            >
              {isUploading ? '上传中...' : '选择文件'}
            </button>
          )}
        </div>
      )}

      <div className="practical-wb-dropzone-footer">
        <span>{folder.folderName}</span>
        <span>{task?.title ? `满分 ${folder.maxScore} 分` : ''}</span>
      </div>
    </div>
  );
}

export default function PracticalUpload() {
  const navigate = useNavigate();
  const [token, setToken] = useState(loadPracticalToken());
  const [ticketNo, setTicketNo] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [loading, setLoading] = useState(!!token);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [uploadingKey, setUploadingKey] = useState('');
  const [finalizing, setFinalizing] = useState(false);
  const [waitingHint, setWaitingHint] = useState(null);
  const [activePanel, setActivePanel] = useState('task-1');

  const loadInfo = useCallback(async (activeToken) => {
    setLoading(true);
    setError('');
    try {
      const data = await practicalApi.getInfo(activeToken);
      setInfo(data);
    } catch (err) {
      if (err.status === 401) {
        setToken(null);
        storePracticalToken('');
        sessionStorage.removeItem('practicalToken');
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) loadInfo(token);
  }, [token, loadInfo]);

  const refreshCaptcha = () => {
    setCaptchaKey((k) => k + 1);
    setCaptchaCode('');
  };

  const handleAccess = async (e) => {
    e.preventDefault();
    if (!ticketNo.trim() || !captchaCode.trim()) {
      setAuthError('请填写准考证号和验证码');
      return;
    }
    setAuthLoading(true);
    setAuthError('');
    try {
      const data = await practicalApi.access(ticketNo.trim(), captchaId, captchaCode.trim());
      storePracticalToken(data.token);
      setToken(data.token);
    } catch (err) {
      setAuthError(err.message);
      refreshCaptcha();
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpload = async (folderKey, file) => {
    if (!file || !token) return;

    const folder = info?.submission?.folders?.find((f) => f.folderKey === folderKey);
    const validation = validatePracticalFile(file, {
      maxMb: info?.settings?.maxFileMb || 50,
      existingFiles: folder?.files || [],
      folderName: folder?.folderName || '文件夹'
    });

    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    if (validation.warn && !window.confirm(`${validation.warn}\n\n是否继续上传？`)) {
      return;
    }

    setUploadingKey(folderKey);
    setError('');
    try {
      await practicalApi.upload(token, folderKey, file);
      await loadInfo(token);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingKey('');
    }
  };

  const handleDelete = async (fileId) => {
    if (!token || !window.confirm('确定删除该文件？')) return;
    setError('');
    try {
      await practicalApi.deleteFile(token, fileId);
      await loadInfo(token);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFinalize = async () => {
    if (!token) return;

    const check = validatePracticalFinalize(info?.submission?.folders || []);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    if (check.warn && !window.confirm(`${check.warn}\n\n是否仍要确认提交？`)) {
      return;
    }

    if (!window.confirm('确认提交实操作品？\n两个文件夹各需 1 个文件，提交后考核结束前无法修改。')) return;
    setFinalizing(true);
    setError('');
    try {
      const result = await practicalApi.finalize(token);
      setWaitingHint(result.waitingHint || info?.practicalSection?.waitingHint);
      await loadInfo(token);
      navigate('/closure');
    } catch (err) {
      setError(err.message);
    } finally {
      setFinalizing(false);
    }
  };

  const submission = info?.submission;
  const practicalMax = info?.practicalMax || 60;
  const readOnly = submission?.status === 'scored' || submission?.status === 'submitted';
  const isWaiting = submission?.status === 'submitted';
  const hint = waitingHint || info?.practicalSection?.waitingHint;
  const canFinalize = submission?.folders?.every((f) => f.files.length >= 1);
  const currentStep = submission ? stepIndexForStatus(submission.status) : 0;
  const tasks = info?.practicalSection?.tasks || [];
  const folders = submission?.folders || [];

  const activeTaskId = activePanel.startsWith('task-')
    ? Number(activePanel.replace('task-', ''))
    : null;
  const activeFolder = folders.find((f) => f.taskId === activeTaskId);
  const activeTask = tasks.find((t) => t.id === activeTaskId);

  const uploadedCount = folders.filter((f) => f.files.length >= 1).length;
  const totalFolders = folders.length || 2;

  if (!token) {
    return (
      <div className="practical-workbench practical-workbench-auth">
        <header className="practical-wb-header">
          <div className="practical-wb-header-inner">
            <div className="practical-wb-brand">
              <img src="/logo.png" alt="" className="practical-wb-logo" />
              <div>
                <h1>云端实操工作台</h1>
                <p>第二部分 · 实操作品归档（60 分）</p>
              </div>
            </div>
            <Link to="/" className="btn btn-secondary btn-sm">返回首页</Link>
          </div>
        </header>
        <div className="practical-wb-auth-body">
          <div className="practical-wb-auth-card card">
            <div className="section-title">验证身份进入工作台</div>
            <p className="practical-wb-auth-desc">
              请先完成客观题交卷，再凭准考证号进入云端实操工作台上传作品。
            </p>
            {authError && <div className="alert alert-error">{authError}</div>}
            <form onSubmit={handleAccess}>
              <div className="form-group">
                <label className="form-label">准考证号</label>
                <input
                  className="form-input"
                  value={ticketNo}
                  onChange={(e) => setTicketNo(e.target.value)}
                  placeholder="请输入准考证号"
                  autoComplete="off"
                />
              </div>
              <CaptchaField
                key={captchaKey}
                onCaptchaIdChange={setCaptchaId}
                value={captchaCode}
                onChange={setCaptchaCode}
                disabled={authLoading}
              />
              <button className="btn btn-primary btn-block mt-16" type="submit" disabled={authLoading}>
                {authLoading ? '验证中...' : '进入工作台'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="practical-workbench">
      <header className="practical-wb-header">
        <div className="practical-wb-header-inner">
          <div className="practical-wb-brand">
            <img src="/logo.png" alt="" className="practical-wb-logo" />
            <div>
              <h1>云端实操工作台</h1>
              <p>
                {submission
                  ? `${submission.name} · ${submission.ticketNo}`
                  : '第二部分 · 实操作品归档'}
              </p>
            </div>
          </div>
          <div className="practical-wb-header-actions">
            {submission && (
              <span className={`practical-wb-status-pill status-${submission.status}`}>
                {statusLabel(submission.status)}
              </span>
            )}
            <Link to="/score" className="btn btn-secondary btn-sm">成绩查询</Link>
            <Link to="/" className="btn btn-secondary btn-sm">首页</Link>
          </div>
        </div>
      </header>

      <div className="practical-wb-steps-bar">
        <div className="practical-wb-steps-inner">
          {WORKBENCH_STEPS.map((step, idx) => (
            <div
              key={step.key}
              className={`practical-wb-step ${idx < currentStep ? 'done' : ''} ${idx === currentStep ? 'active' : ''}`}
            >
              <span className="practical-wb-step-num">{idx < currentStep ? '✓' : idx + 1}</span>
              <span className="practical-wb-step-label">{step.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="practical-wb-page-body">
        {loading ? (
          <div className="loading-state">加载工作台...</div>
        ) : (
          <>
            {error && <div className="alert alert-error practical-wb-alert">{error}</div>}

            <PracticalDeadlineBanner
              deadlineInfo={info?.settings?.deadlineInfo}
              uploadEnabled={info?.settings?.uploadEnabled}
            />

            {isWaiting && hint ? (
              <div className="practical-wb-waiting card">
                <div className="practical-wb-waiting-icon">⏳</div>
                <h2>{hint.title}</h2>
                <p>{hint.message}</p>
                <div className="alert alert-info">{hint.scoreQueryTip}</div>
                <div className="practical-wb-waiting-actions">
                  <Link to="/closure" className="btn btn-primary btn-sm">考后签字确认</Link>
                  <Link to="/score" className="btn btn-secondary btn-sm">成绩查询</Link>
                  <Link to="/transcript" className="btn btn-secondary btn-sm">打印成绩单</Link>
                </div>
                {submission?.finalizedAt && (
                  <p className="practical-wb-waiting-time">提交时间：{submission.finalizedAt}</p>
                )}
              </div>
            ) : (
              <div className="practical-wb-layout">
                <aside className="practical-wb-nav">
                  <div className="practical-wb-nav-section">
                    <div className="practical-wb-nav-title">任务导航</div>
                    {tasks.map((task, idx) => {
                      const folder = folders.find((f) => f.taskId === task.id);
                      const done = (folder?.files?.length || 0) >= 1;
                      const panelKey = `task-${task.id}`;
                      return (
                        <button
                          key={task.id}
                          type="button"
                          className={`practical-wb-nav-item ${activePanel === panelKey ? 'active' : ''}`}
                          onClick={() => setActivePanel(panelKey)}
                        >
                          <span className="practical-wb-nav-item-index">{idx + 1}</span>
                          <span className="practical-wb-nav-item-text">
                            任务 {idx + 1}
                            <small>{done ? '已上传' : '待上传'}</small>
                          </span>
                          {done && <span className="practical-wb-nav-check">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="practical-wb-nav-section">
                    <div className="practical-wb-nav-title">资源</div>
                    <button
                      type="button"
                      className={`practical-wb-nav-item ${activePanel === 'materials' ? 'active' : ''}`}
                      onClick={() => setActivePanel('materials')}
                    >
                      <span className="practical-wb-nav-item-index">📦</span>
                      <span className="practical-wb-nav-item-text">考生素材包</span>
                    </button>
                    <button
                      type="button"
                      className={`practical-wb-nav-item ${activePanel === 'announcements' ? 'active' : ''}`}
                      onClick={() => setActivePanel('announcements')}
                    >
                      <span className="practical-wb-nav-item-index">📢</span>
                      <span className="practical-wb-nav-item-text">考试公告</span>
                    </button>
                  </div>

                  {info?.practicalSection?.uploadHint && (
                    <div className="practical-wb-nav-tip">
                      {info.practicalSection.uploadHint}
                    </div>
                  )}
                </aside>

                <main className="practical-wb-main">
                  {activePanel === 'materials' && (
                    <div className="practical-wb-panel card">
                      <div className="practical-wb-panel-head">
                        <h2>考生素材包</h2>
                        <p>下载官方 LOGO、图标与背景素材，供 PS 合成使用</p>
                      </div>
                      <MaterialLibraryPanel variant="embedded" showTitle={false} />
                    </div>
                  )}

                  {activePanel === 'announcements' && (
                    <div className="practical-wb-panel card">
                      <div className="practical-wb-panel-head">
                        <h2>考试公告</h2>
                      </div>
                      <AnnouncementBoard compact />
                    </div>
                  )}

                  {activeTask && activeFolder && (
                    <div className="practical-wb-panel">
                      <div className="practical-wb-panel-head">
                        <h2>{activeTask.title}</h2>
                        <p>{info?.practicalSection?.title}</p>
                      </div>

                      <div className="practical-wb-panel-grid">
                        <div className="practical-wb-requirements card">
                          <div className="section-title">任务要求</div>
                          <ul className="practical-wb-req-list">
                            {activeTask.requirements.map((req, i) => (
                              <li key={i}>{req}</li>
                            ))}
                          </ul>
                        </div>

                        <div className="practical-wb-workspace card">
                          <div className="section-title">云端归档区</div>
                          {!readOnly && !info?.settings?.uploadEnabled && (
                            <div className="alert alert-warning">实操上传通道已关闭，请联系管理员。</div>
                          )}
                          <FolderUploadZone
                            folder={activeFolder}
                            task={activeTask}
                            readOnly={readOnly}
                            uploadEnabled={info?.settings?.uploadEnabled}
                            uploadingKey={uploadingKey}
                            onUpload={handleUpload}
                            onDelete={handleDelete}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {submission?.status === 'scored' && submission.comment && (
                    <div className="card practical-wb-score-card">
                      <div className="section-title">评分结果</div>
                      <div className="practical-wb-score-row">
                        <strong>{submission.practicalScore} / {practicalMax} 分</strong>
                        <span>第1题 {submission.task1Score ?? 0} 分 · 第2题 {submission.task2Score ?? 0} 分</span>
                      </div>
                      <p>{submission.comment}</p>
                    </div>
                  )}
                </main>

                <aside className="practical-wb-aside">
                  <div className="practical-wb-aside-card card">
                    <div className="section-title">归档进度</div>
                    <div className="practical-wb-progress-ring-wrap">
                      <div
                        className="practical-wb-progress-ring"
                        style={{ '--progress': `${totalFolders ? (uploadedCount / totalFolders) * 100 : 0}%` }}
                      >
                        <span>{uploadedCount}/{totalFolders}</span>
                      </div>
                      <p>已完成 {uploadedCount} / {totalFolders} 个归档文件夹</p>
                    </div>
                    <ul className="practical-wb-progress-list">
                      {folders.map((folder) => {
                        const task = tasks.find((t) => t.id === folder.taskId);
                        const done = folder.files.length >= 1;
                        return (
                          <li key={folder.folderKey} className={done ? 'done' : ''}>
                            <span>{task ? `任务 ${folder.taskId}` : folder.folderName}</span>
                            <span>{done ? '✓' : '—'}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {submission?.status === 'scored' && (
                    <div className="practical-wb-aside-card card practical-wb-score-summary">
                      <div className="section-title">实操得分</div>
                      <div className="practical-wb-score-big">{submission.practicalScore}</div>
                      <p>/ {practicalMax} 分</p>
                    </div>
                  )}

                  {!readOnly && info?.settings?.uploadEnabled && (
                    <div className="practical-wb-aside-card card practical-wb-submit-card">
                      <div className="section-title">提交归档</div>
                      <p className="practical-wb-submit-tip">
                        两个任务各上传 1 个文件后，可确认提交。
                        {info.settings.maxFileMb && ` 单文件上限 ${info.settings.maxFileMb}MB。`}
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary btn-block"
                        disabled={finalizing || !canFinalize}
                        onClick={handleFinalize}
                      >
                        {finalizing ? '提交中...' : '确认提交实操作品'}
                      </button>
                      {!canFinalize && (
                        <p className="practical-wb-submit-warn">还需完成全部归档文件夹上传</p>
                      )}
                    </div>
                  )}

                  <div className="practical-wb-aside-links card">
                    <Link to="/closure" className="practical-wb-link-item">考后签字确认 →</Link>
                    <Link to="/result" className="practical-wb-link-item">查看交卷结果 →</Link>
                    <Link to="/help" className="practical-wb-link-item">帮助与说明 →</Link>
                  </div>
                </aside>
              </div>
            )}

            {isWaiting && submission?.folders?.some((f) => f.files.length > 0) && (
              <div className="card practical-wb-submitted-files">
                <div className="section-title">已提交文件</div>
                <div className="practical-wb-submitted-grid">
                  {submission.folders.map((folder) => (
                    folder.files.length > 0 && (
                      <div key={folder.folderKey} className="practical-wb-submitted-folder">
                        <h4>{folder.folderName}</h4>
                        <ul>
                          {folder.files.map((file) => (
                            <li key={file.id}>{file.originalName}</li>
                          ))}
                        </ul>
                      </div>
                    )
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <footer className="practical-wb-footer">© 2026 天马行空创意团队 · 云端实操工作台</footer>
    </div>
  );
}
