import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { examApi, storeExamResult } from '../api';
import AppHeader from '../components/AppHeader';
import AnnouncementBoard from '../components/AnnouncementBoard';
import { useExamProctor } from '../hooks/useProctor';
import { buildSubmitCaptures } from '../utils/examCapture';
import { useExamCountdownAlerts } from '../hooks/useExamCountdownAlerts';
import ExamCountdownAlertModal from '../components/ExamCountdownAlertModal';
import ExamQuestionCard from '../components/ExamQuestionCard';
import { groupQuestionsByType } from '../utils/questionTypes';
import { useUserPreferences } from '../context/UserPreferences';

const DEFAULT_DURATION = 45 * 60;

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function SaveStatusBadge({ status, online }) {
  if (!online) {
    return <span className="save-status save-status-error">网络断开</span>;
  }
  if (status === 'saving') return <span className="save-status save-status-saving">保存中...</span>;
  if (status === 'error') return <span className="save-status save-status-error">保存失败</span>;
  if (status === 'saved') return <span className="save-status save-status-ok">已保存</span>;
  return null;
}

export default function Exam() {
  const navigate = useNavigate();
  const { t } = useUserPreferences();
  const token = sessionStorage.getItem('examToken');

  const [examData, setExamData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [marked, setMarked] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_DURATION);
  const [showSubmit, setShowSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveStatus, setSaveStatus] = useState('saved');
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [focusEvents, setFocusEvents] = useState(0);
  const [focusWarning, setFocusWarning] = useState('');

  const { alert: countdownAlert, dismissAlert, barLevel, barMessage } = useExamCountdownAlerts(timeLeft);

  const saveTimer = useRef(null);
  const submittingRef = useRef(false);
  const answersRef = useRef({});
  const markedRef = useRef([]);

  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { markedRef.current = marked; }, [marked]);

  const proctorEnabled = !loading && !!examData && examData.settings?.proctorEnabled !== false;
  const screenRequired = !!examData?.settings?.proctorScreenRequired;
  const cameraRequired = !!examData?.settings?.proctorCameraRequired;

  const {
    screenSharing, screenError, startScreenShare,
    cameraActive, cameraError, startCamera,
    getCaptures
  } = useExamProctor({
    token,
    enabled: proctorEnabled,
    screenRequired,
    cameraRequired,
    currentQ,
    answeredCount: Object.keys(answers).length,
    totalQuestions: examData?.questions?.length || 20,
    timeLeft,
    markedCount: marked.length,
    focusEvents
  });

  const persist = useCallback(async (newAnswers, newMarked, retry = 0) => {
    if (!token || !online) {
      setSaveStatus('error');
      return;
    }
    setSaveStatus('saving');
    try {
      await examApi.save(token, newAnswers, newMarked);
      setSaveStatus('saved');
    } catch {
      if (retry < 2) {
        setTimeout(() => persist(newAnswers, newMarked, retry + 1), 2000);
      } else {
        setSaveStatus('error');
      }
    }
  }, [token, online]);

  const scheduleSave = useCallback((newAnswers, newMarked) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => persist(newAnswers, newMarked), 1200);
  }, [persist]);

  useEffect(() => {
    if (!token) {
      navigate('/');
      return;
    }

    let record = {};
    try {
      record = JSON.parse(sessionStorage.getItem('examRecord') || '{}');
    } catch {
      record = {};
    }
    if (record.answers) setAnswers(record.answers);
    if (record.markedQuestions) setMarked(record.markedQuestions);

    examApi.getInfo(token)
      .then((data) => {
        if (!data.record?.confirmed) {
          navigate('/confirm');
          return;
        }
        setExamData(data);
        if (data.record?.markedQuestions) setMarked(data.record.markedQuestions);
        const remaining = data.settings?.remainingSeconds ?? data.settings?.durationSeconds ?? DEFAULT_DURATION;
        setTimeLeft(Math.max(0, remaining));
        setFocusEvents(data.record?.focusEvents || 0);
      })
      .catch((err) => {
        if (err.data?.submitted) {
          storeExamResult(err.data);
          navigate('/result');
          return;
        }
        setLoadError('试卷加载失败，请重新登录');
        sessionStorage.removeItem('examToken');
        setTimeout(() => navigate('/'), 2000);
      })
      .finally(() => setLoading(false));
  }, [token, navigate]);

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      persist(answersRef.current, markedRef.current);
    };
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [persist]);

  useEffect(() => {
    const handler = (e) => {
      if (!submittingRef.current) {
        e.preventDefault();
        e.returnValue = '考试进行中，离开页面可能导致进度丢失';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  useEffect(() => {
    if (loading || !examData) return;

    const logFocus = () => {
      examApi.logEvent(token, 'visibility_hidden')
        .then((r) => {
          setFocusEvents(r.focusEvents);
          setFocusWarning(`检测到离开考试页面（累计 ${r.focusEvents} 次），请专注作答`);
        })
        .catch(() => {});
    };

    const onVisibility = () => {
      if (document.hidden) logFocus();
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [loading, examData, token]);

  const selectAnswer = useCallback((qId, value) => {
    const newAnswers = { ...answersRef.current, [String(qId)]: value };
    setAnswers(newAnswers);
    scheduleSave(newAnswers, markedRef.current);
  }, [scheduleSave]);

  const selectFillAnswer = useCallback((qId, values) => {
    const filtered = values.map((v) => String(v).trim());
    const newAnswers = { ...answersRef.current, [String(qId)]: filtered };
    setAnswers(newAnswers);
    scheduleSave(newAnswers, markedRef.current);
  }, [scheduleSave]);

  const selectEssayAnswer = useCallback((qId, text) => {
    const newAnswers = { ...answersRef.current, [String(qId)]: text };
    setAnswers(newAnswers);
    scheduleSave(newAnswers, markedRef.current);
  }, [scheduleSave]);

  const selectComboAnswer = useCallback((qId, subIdx, value, current) => {
    const next = { ...(current || {}), [String(subIdx)]: value };
    const newAnswers = { ...answersRef.current, [String(qId)]: next };
    setAnswers(newAnswers);
    scheduleSave(newAnswers, markedRef.current);
  }, [scheduleSave]);

  const isAnswered = useCallback((item, ans) => {
    const val = ans ?? answers[String(item.id)];
    if (val == null || val === '') return false;
    if (item.type === 'fill' && Array.isArray(val)) return val.some((v) => String(v).trim());
    if (item.type === 'combo' && typeof val === 'object') return Object.keys(val).length > 0;
    if (item.type === 'practical') return true;
    return true;
  }, [answers]);

  const toggleMark = useCallback((qId) => {
    const id = String(qId);
    const next = markedRef.current.includes(id)
      ? markedRef.current.filter((x) => x !== id)
      : [...markedRef.current, id];
    setMarked(next);
    scheduleSave(answersRef.current, next);
  }, [scheduleSave]);

  useEffect(() => {
    if (loading || !examData) return;
    const onKey = (e) => {
      const q = examData.questions[currentQ];
      if (!q || q.type !== 'single') return;
      const key = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D'].includes(key) && q.options.some((o) => o.key === key)) {
        selectAnswer(q.id, key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [loading, examData, currentQ, selectAnswer]);

  const handleAutoSubmit = useCallback(async () => {
    if (submittingRef.current || !token) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const extras = await buildSubmitCaptures(getCaptures);
      const result = await examApi.submit(token, answersRef.current, extras);
      storeExamResult(result);
      sessionStorage.removeItem('examToken');
      sessionStorage.removeItem('examRecord');
      navigate('/result');
    } catch {
      alert('考试时间到，自动交卷失败，请联系监考员');
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [token, navigate, getCaptures]);

  useEffect(() => {
    if (loading || !examData) return;
    const interval = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(interval);
          handleAutoSubmit();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [loading, examData, handleAutoSubmit]);

  const handleSubmit = async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const extras = await buildSubmitCaptures(getCaptures);
      const result = await examApi.submit(token, answersRef.current, extras);
      storeExamResult(result);
      sessionStorage.removeItem('examToken');
      sessionStorage.removeItem('examRecord');
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      navigate('/result');
    } catch (err) {
      alert(err.message);
      submittingRef.current = false;
    } finally {
      setSubmitting(false);
      setShowSubmit(false);
    }
  };

  if (loading || !examData) {
    return (
      <div className="app-page">
        <AppHeader title="天马行空创意团队 · 考试云系统" subtitle="正在加载试卷..." />
        <div className="loading-state">
          {loadError ? (
            <>
              <p style={{ color: 'var(--danger)', marginBottom: 8 }}>{loadError}</p>
              <p>正在返回登录页...</p>
            </>
          ) : (
            <p>加载试卷中，请稍候...</p>
          )}
        </div>
      </div>
    );
  }

  const { examInfo, questions, candidate = {} } = examData;
  const questionGroups = groupQuestionsByType(questions);
  const q = { ...questions[currentQ], index: currentQ };
  const answeredCount = questions.filter((item) => isAnswered(item)).length;
  const unanswered = questions.filter((item) => !isAnswered(item)).map((item) => {
    const qIdx = questions.findIndex((x) => x.id === item.id);
    return qIdx + 1;
  });
  const markedNums = marked.map((id) => {
    const idx = questions.findIndex((x) => String(x.id) === id);
    return idx >= 0 ? idx + 1 : null;
  }).filter(Boolean);

  return (
    <div className="app-page exam-focus-mode exam-page-main">
      <AppHeader
        title={examInfo.title}
        subtitle={`${candidate.name} · 准考证号 ${candidate.ticketNo}`}
        actions={
          <>
            <SaveStatusBadge status={saveStatus} online={online} />
            <div className={`timer timer-${barLevel}`}>
              {t('exam.timeLeft')} {formatTime(timeLeft)}
            </div>
            <button className="btn btn-primary btn-sm" style={{ width: 'auto' }} onClick={() => setShowSubmit(true)}>
              交卷
            </button>
          </>
        }
      />

      <div className="app-container" style={{ paddingTop: 0, paddingBottom: 0 }}>
        <AnnouncementBoard compact />
      </div>

      {barLevel !== 'normal' && barMessage && (
        <div className={`exam-countdown-bar exam-countdown-bar-${barLevel}`}>
          {barMessage}
        </div>
      )}

      <div className="exam-alerts-stack">
        {focusWarning && (
          <div className="exam-warning-bar">{focusWarning}</div>
        )}

        {proctorEnabled && !screenSharing && (
          <div className="exam-warning-bar proctor-screen-bar">
            <span>{screenError || '监考员可实时查看答题状态，建议开启屏幕共享'}</span>
            <button type="button" className="btn btn-sm btn-primary" style={{ width: 'auto', marginLeft: 12 }} onClick={startScreenShare}>
              开启屏幕共享
            </button>
          </div>
        )}

        {proctorEnabled && !cameraActive && (
          <div className="exam-warning-bar proctor-screen-bar">
            <span>{cameraError || '请开启摄像头接受监考（画面仅用于监考，不会录制保存）'}</span>
            <button type="button" className="btn btn-sm btn-primary" style={{ width: 'auto', marginLeft: 12 }} onClick={startCamera}>
              开启摄像头
            </button>
          </div>
        )}
      </div>

      <div className="app-toolbar">
        <div className="app-toolbar-inner">
          第一部分 客观基础题 · 已答 {answeredCount}/{questions.length} 题
          {marked.length > 0 && ` · 已标记 ${marked.length} 题`}
          {focusEvents > 0 && ` · 切屏记录 ${focusEvents} 次`}
          · 请独立作答
        </div>
      </div>

      <div className="app-container">
        <div className="exam-layout">
          <div>
            {questionGroups.map((group) => (
              currentQ >= group.start && currentQ < group.start + group.items.length ? (
                <div key={group.type} className="question-section-label">
                  【{group.label}题】第 {group.start + 1}–{group.start + group.items.length} 题
                </div>
              ) : null
            ))}

            <ExamQuestionCard
              question={q}
              answer={answers[String(q.id)]}
              onSelect={selectAnswer}
              onFillChange={selectFillAnswer}
              onEssayChange={selectEssayAnswer}
              onComboChange={selectComboAnswer}
              onToggleMark={toggleMark}
              marked={marked.includes(String(q.id))}
            />

            <div className="flex gap-16">
              <button className="btn btn-secondary" style={{ flex: 1 }} disabled={currentQ === 0} onClick={() => setCurrentQ(currentQ - 1)}>
                上一题
              </button>
              <button className="btn btn-secondary" style={{ flex: 1 }} disabled={currentQ === questions.length - 1} onClick={() => setCurrentQ(currentQ + 1)}>
                下一题
              </button>
            </div>
          </div>

          <div className="sidebar-sticky">
            <div className="card card-sm">
              <div className="section-title">答题卡</div>
              <div className="answer-sheet-legend">
                <span><i className="dot-sample answered" />已答</span>
                <span><i className="dot-sample marked" />标记</span>
                <span><i className="dot-sample current" />当前</span>
              </div>
              {questionGroups.map((group) => (
                <div key={group.type}>
                  <div className="answer-sheet-section-title">{group.label}题</div>
                  <div className="answer-sheet">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className={`answer-dot ${isAnswered(item) ? 'answered' : ''} ${marked.includes(String(item.id)) ? 'marked' : ''} ${item.index === currentQ ? 'current' : ''}`}
                        onClick={() => setCurrentQ(item.index)}
                        title={marked.includes(String(item.id)) ? '已标记' : ''}
                      >
                        {item.index + 1}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <button className="btn btn-primary mt-16" onClick={() => setShowSubmit(true)}>
                确认交卷
              </button>
            </div>
          </div>
        </div>
      </div>

      <footer className="app-footer">
        © 2026 天马行空创意团队 · 考试云系统 · 请认真作答，祝考试顺利
      </footer>

      <ExamCountdownAlertModal alert={countdownAlert} onDismiss={dismissAlert} />

      {showSubmit && (
        <div className="modal-overlay" onClick={() => !submitting && setShowSubmit(false)}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
            <h3>交卷前检查</h3>
            <p style={{ color: '#666', fontSize: '14px', marginBottom: 12 }}>
              已完成 {answeredCount}/{questions.length} 道客观题
            </p>

            {unanswered.length > 0 && (
              <div className="alert alert-warning" style={{ textAlign: 'left', marginBottom: 12 }}>
                <strong>未作答 {unanswered.length} 题：</strong>
                第 {unanswered.join('、')} 题
              </div>
            )}

            {markedNums.length > 0 && (
              <div className="alert alert-info" style={{ textAlign: 'left', marginBottom: 12 }}>
                <strong>已标记 {markedNums.length} 题：</strong>
                第 {markedNums.join('、')} 题（建议再检查）
              </div>
            )}

            {unanswered.length === 0 && markedNums.length === 0 && (
              <p style={{ color: 'var(--success)', fontSize: '13px', marginBottom: 16 }}>全部题目已作答，可以交卷</p>
            )}

            <div className="flex gap-16">
              <button className="btn btn-secondary" style={{ flex: 1 }} disabled={submitting} onClick={() => setShowSubmit(false)}>
                继续答题
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} disabled={submitting} onClick={handleSubmit}>
                {submitting ? '提交中...' : '确认交卷'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
