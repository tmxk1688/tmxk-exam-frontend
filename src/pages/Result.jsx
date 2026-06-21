import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import MaterialLibraryPanel from '../components/MaterialLibraryPanel';
import AnnouncementBoard from '../components/AnnouncementBoard';
import PracticalDeadlineBanner from '../components/PracticalDeadlineBanner';
import { loadExamResult } from '../api';

const WORKBENCH_STEPS = [
  { key: 'objective', label: '客观题交卷' },
  { key: 'upload', label: '上传作品' },
  { key: 'submit', label: '确认提交' },
  { key: 'wait', label: '等待评分' }
];

const PRACTICAL_ITEMS = [
  { id: 'folder1', label: '已将 AI 背景素材上传至云端【考生号-AI素材专用文件夹】' },
  { id: 'folder2', label: '已将海报 JPG/PNG/PSD 上传至云端【考生号-海报作品归档文件夹】' },
  { id: 'poster', label: '已完成 PS 海报合成（含 LOGO、标题、分层命名规范）' },
  { id: 'export', label: '已在云端归档区确认提交，等待管理员评分' }
];

function formatJudgeAnswer(val) {
  if (val === 'true') return '正确';
  if (val === 'false') return '错误';
  return val || '未答';
}

export default function Result() {
  const [result, setResult] = useState(null);
  const [checklist, setChecklist] = useState({});
  const [activePanel, setActivePanel] = useState('summary');

  useEffect(() => {
    const data = loadExamResult();
    setResult(data);

    const ticket = data?.candidate?.ticketNo || data?.candidate?.ticket_no || 'unknown';
    try {
      const saved = localStorage.getItem(`practical_checklist_${ticket}`);
      if (saved) setChecklist(JSON.parse(saved));
    } catch {
      setChecklist({});
    }
  }, []);

  const toggleCheck = (id) => {
    const ticket = result?.candidate?.ticketNo || result?.candidate?.ticket_no || 'unknown';
    setChecklist((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      localStorage.setItem(`practical_checklist_${ticket}`, JSON.stringify(next));
      return next;
    });
  };

  if (!result) {
    return (
      <div className="practical-workbench practical-workbench-auth">
        <header className="practical-wb-header">
          <div className="practical-wb-header-inner">
            <div className="practical-wb-brand">
              <img src="/logo.png" alt="" className="practical-wb-logo" />
              <div>
                <h1>云端实操工作台</h1>
                <p>交卷结果 · 第二部分指引</p>
              </div>
            </div>
            <Link to="/" className="btn btn-secondary btn-sm">返回首页</Link>
          </div>
        </header>
        <div className="practical-wb-auth-body">
          <div className="practical-wb-auth-card card text-center">
            <div className="result-icon" style={{ fontSize: 48 }}>📋</div>
            <h2 style={{ fontSize: '20px', marginBottom: 12 }}>暂无考试结果</h2>
            <p className="practical-wb-auth-desc">
              请先完成客观题考试并交卷，或凭准考证号查询成绩。
            </p>
            <div className="flex gap-16 mt-16" style={{ justifyContent: 'center' }}>
              <Link to="/score" className="btn btn-primary btn-sm">成绩查询</Link>
              <Link to="/" className="btn btn-secondary btn-sm">返回首页</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const {
    score,
    maxScore,
    practicalSection,
    submittedAt,
    totalScoreInfo,
    answerReview,
    candidate,
    focusEvents
  } = result;
  const minutes = Math.floor((result.durationSeconds || 0) / 60);
  const info = totalScoreInfo || {
    objective: score,
    objectiveMax: maxScore || 40,
    practicalMax: 60,
    otherMax: 0,
    totalMax: 100
  };

  const tasks = practicalSection?.tasks || [];
  const checklistDone = PRACTICAL_ITEMS.filter((item) => checklist[item.id]).length;
  const checklistTotal = PRACTICAL_ITEMS.length;
  const currentStep = 1;

  return (
    <div className="practical-workbench">
      <header className="practical-wb-header">
        <div className="practical-wb-header-inner">
          <div className="practical-wb-brand">
            <img src="/logo.png" alt="" className="practical-wb-logo" />
            <div>
              <h1>云端实操工作台</h1>
              <p>
                {candidate?.name
                  ? `${candidate.name} · ${candidate.ticketNo || candidate.ticket_no}`
                  : '交卷结果 · 第二部分指引'}
              </p>
            </div>
          </div>
          <div className="practical-wb-header-actions">
            <span className="practical-wb-status-pill status-open">客观题已交卷</span>
            <Link to="/practical" className="btn btn-primary btn-sm">进入归档上传</Link>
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
        <PracticalDeadlineBanner
          deadlineInfo={result.practicalDeadline}
          uploadEnabled={result.uploadEnabled !== false}
        />

        <div className="practical-wb-layout">
          <aside className="practical-wb-nav">
            <div className="practical-wb-nav-section">
              <div className="practical-wb-nav-title">交卷结果</div>
              <button
                type="button"
                className={`practical-wb-nav-item ${activePanel === 'summary' ? 'active' : ''}`}
                onClick={() => setActivePanel('summary')}
              >
                <span className="practical-wb-nav-item-index">✓</span>
                <span className="practical-wb-nav-item-text">
                  交卷摘要
                  <small>客观题 {info.objective}/{info.objectiveMax} 分</small>
                </span>
              </button>
              {answerReview?.details && (
                <button
                  type="button"
                  className={`practical-wb-nav-item ${activePanel === 'review' ? 'active' : ''}`}
                  onClick={() => setActivePanel('review')}
                >
                  <span className="practical-wb-nav-item-index">📝</span>
                  <span className="practical-wb-nav-item-text">客观题回顾</span>
                </button>
              )}
            </div>

            {practicalSection && (
              <>
                <div className="practical-wb-nav-section">
                  <div className="practical-wb-nav-title">实操任务</div>
                  {tasks.map((task, idx) => (
                    <button
                      key={task.id}
                      type="button"
                      className={`practical-wb-nav-item ${activePanel === `task-${task.id}` ? 'active' : ''}`}
                      onClick={() => setActivePanel(`task-${task.id}`)}
                    >
                      <span className="practical-wb-nav-item-index">{idx + 1}</span>
                      <span className="practical-wb-nav-item-text">
                        任务 {idx + 1}
                        <small>查看要求</small>
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`practical-wb-nav-item ${activePanel === 'checklist' ? 'active' : ''}`}
                    onClick={() => setActivePanel('checklist')}
                  >
                    <span className="practical-wb-nav-item-index">☑</span>
                    <span className="practical-wb-nav-item-text">
                      自检清单
                      <small>{checklistDone}/{checklistTotal} 已完成</small>
                    </span>
                    {checklistDone === checklistTotal && (
                      <span className="practical-wb-nav-check">✓</span>
                    )}
                  </button>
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

                <div className="practical-wb-nav-tip">
                  客观题已交卷，请在本工作台查看实操要求后，进入归档页上传作品。
                </div>
              </>
            )}
          </aside>

          <main className="practical-wb-main">
            {activePanel === 'summary' && (
              <div className="practical-wb-panel card text-center practical-wb-result-summary">
                <div className="result-icon">✓</div>
                <h2 className="practical-wb-result-title">交卷成功</h2>
                {candidate?.name && (
                  <p className="practical-wb-result-meta">
                    {candidate.name} · 准考证号 {candidate.ticketNo || candidate.ticket_no}
                  </p>
                )}
                <div className="score-display">
                  {score}
                  <span style={{ fontSize: '20px', color: 'var(--text-muted)' }}> / {maxScore || 40}</span>
                </div>
                <p className="practical-wb-result-meta">
                  提交时间：{submittedAt} · 用时约 {minutes} 分钟
                  {focusEvents > 0 && ` · 切屏记录 ${focusEvents} 次`}
                </p>
                <div className="score-breakdown practical-wb-score-breakdown">
                  <div className="score-breakdown-item">
                    <span>客观题（在线）</span>
                    <strong>{info.objective} / {info.objectiveMax} 分</strong>
                  </div>
                  <div className="score-breakdown-item">
                    <span>实操题（云端归档）</span>
                    <strong>
                      {info.practicalScored
                        ? `${info.practicalScore} / ${info.practicalMax} 分`
                        : `待评分 / ${info.practicalMax} 分`}
                    </strong>
                  </div>
                  {info.practicalScored && info.totalScore != null && (
                    <div className="score-breakdown-item">
                      <span>当前总分（客观+实操）</span>
                      <strong>{info.totalScore} / {info.totalMax} 分</strong>
                    </div>
                  )}
                  {!info.practicalScored && (
                    <div className="score-breakdown-item">
                      <span>试卷总分</span>
                      <strong>{info.totalMax} 分</strong>
                    </div>
                  )}
                </div>
                {info.practicalNote && (
                  <p className="score-breakdown-note">{info.practicalNote}</p>
                )}
                <div className="alert alert-info practical-wb-result-next">
                  客观题在线部分已完成，请继续上传实操作品至云端归档文件夹。
                </div>
              </div>
            )}

            {activePanel === 'review' && answerReview?.details && (
              <div className="practical-wb-panel card">
                <div className="practical-wb-panel-head">
                  <h2>客观题作答回顾</h2>
                  <p>得分 {answerReview.score} / {answerReview.maxScore} 分</p>
                </div>
                <div className="answer-review-list">
                  {answerReview.details.map((item, idx) => (
                    <div key={item.questionId} className={`answer-review-item ${item.correct ? 'correct' : 'wrong'}`}>
                      <div className="answer-review-head">
                        <span>第 {idx + 1} 题</span>
                        <span className={item.correct ? 'text-success' : 'text-danger'}>
                          {item.correct ? '正确' : '错误'} · {item.score}/{item.maxScore} 分
                        </span>
                      </div>
                      <p className="answer-review-content">{item.content}</p>
                      <p className="answer-review-ans">
                        你的答案：{item.type === 'judge' ? formatJudgeAnswer(item.userAnswer) : (item.userAnswer || '未答')}
                        {!item.correct && (
                          <> · 正确答案：{item.type === 'judge' ? formatJudgeAnswer(item.correctAnswer) : item.correctAnswer}</>
                        )}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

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

            {activePanel.startsWith('task-') && practicalSection && (() => {
              const taskId = Number(activePanel.replace('task-', ''));
              const task = tasks.find((t) => t.id === taskId);
              if (!task) return null;
              const taskIdx = tasks.findIndex((t) => t.id === taskId);
              return (
                <div className="practical-wb-panel">
                  <div className="practical-wb-panel-head">
                    <h2>{task.title}</h2>
                    <p>{practicalSection.title}</p>
                  </div>
                  <div className="practical-wb-panel-grid">
                    <div className="practical-wb-requirements card">
                      <div className="section-title">任务要求</div>
                      <ul className="practical-wb-req-list">
                        {task.requirements.map((req, i) => (
                          <li key={i}>{req}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="card practical-wb-result-task-hint">
                      <div className="section-title">下一步</div>
                      <p className="practical-wb-submit-tip">
                        请在本地完成 PS / AI 创作后，进入云端归档页上传任务 {taskIdx + 1} 的作品文件。
                      </p>
                      <Link to="/practical" className="btn btn-primary btn-block">
                        前往归档上传
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })()}

            {activePanel === 'checklist' && (
              <div className="practical-wb-panel card">
                <div className="practical-wb-panel-head">
                  <h2>实操任务自检清单</h2>
                  <p>请在本地完成制作并上传至云端归档文件夹，勾选以跟踪进度</p>
                </div>
                <ul className="practical-wb-checklist">
                  {PRACTICAL_ITEMS.map((item) => (
                    <li key={item.id} className={checklist[item.id] ? 'done' : ''}>
                      <label>
                        <input
                          type="checkbox"
                          checked={!!checklist[item.id]}
                          onChange={() => toggleCheck(item.id)}
                        />
                        <span className="practical-wb-checklist-box">
                          {checklist[item.id] ? '✓' : ''}
                        </span>
                        <span className="practical-wb-checklist-text">{item.label}</span>
                      </label>
                    </li>
                  ))}
                </ul>
                <div className="alert alert-info" style={{ marginTop: 16 }}>
                  完成本地制作后，请点击右侧「进入云端实操归档」上传作品；管理员将在线查看并评分。
                </div>
              </div>
            )}
          </main>

          <aside className="practical-wb-aside">
            <div className="practical-wb-aside-card card">
              <div className="section-title">成绩概览</div>
              <div className="practical-wb-result-scores">
                <div className="practical-wb-result-score-row">
                  <span>客观题</span>
                  <strong>{info.objective} / {info.objectiveMax}</strong>
                </div>
                <div className="practical-wb-result-score-row">
                  <span>实操题</span>
                  <strong>
                    {info.practicalScored
                      ? `${info.practicalScore} / ${info.practicalMax}`
                      : `待评 / ${info.practicalMax}`}
                  </strong>
                </div>
                {info.practicalScored && info.totalScore != null && (
                  <div className="practical-wb-result-score-row highlight">
                    <span>总分</span>
                    <strong>{info.totalScore} / {info.totalMax}</strong>
                  </div>
                )}
              </div>
            </div>

            {practicalSection && (
              <div className="practical-wb-aside-card card">
                <div className="section-title">自检进度</div>
                <div className="practical-wb-progress-ring-wrap">
                  <div
                    className="practical-wb-progress-ring"
                    style={{ '--progress': `${(checklistDone / checklistTotal) * 100}%` }}
                  >
                    <span>{checklistDone}/{checklistTotal}</span>
                  </div>
                  <p>已完成 {checklistDone} / {checklistTotal} 项自检</p>
                </div>
              </div>
            )}

            <div className="practical-wb-aside-card card practical-wb-submit-card">
              <div className="section-title">继续实操</div>
              <p className="practical-wb-submit-tip">
                两个任务各上传 1 个文件后，在归档页确认提交实操作品。
              </p>
              <Link to="/practical" className="btn btn-primary btn-block">
                进入云端实操归档
              </Link>
            </div>

            <div className="practical-wb-aside-links card">
              <Link to="/closure" className="practical-wb-link-item">考后签字确认 →</Link>
              <Link to="/transcript" className="practical-wb-link-item">打印成绩单 →</Link>
              <Link to="/score/detail" className="practical-wb-link-item">成绩详情 →</Link>
              <Link to="/status" className="practical-wb-link-item">考试状态 →</Link>
              <Link to="/score" className="practical-wb-link-item">成绩查询 →</Link>
              <Link to="/help" className="practical-wb-link-item">帮助与说明 →</Link>
            </div>
          </aside>
        </div>
      </div>

      <footer className="practical-wb-footer">© 2026 天马行空创意团队 · 云端实操工作台</footer>
    </div>
  );
}
