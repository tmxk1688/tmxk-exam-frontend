import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { examApi } from '../api';
import AppHeader from '../components/AppHeader';
import ExamTicketCard from '../components/ExamTicketCard';
import MaterialLibraryPanel from '../components/MaterialLibraryPanel';
import AnnouncementBoard from '../components/AnnouncementBoard';

export default function ExamConfirm() {
  const navigate = useNavigate();
  const token = sessionStorage.getItem('examToken');
  const [profile, setProfile] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      navigate('/');
      return;
    }

    examApi.getProfile(token)
      .then(setProfile)
      .catch(() => {
        sessionStorage.removeItem('examToken');
        navigate('/');
      })
      .finally(() => setLoading(false));
  }, [token, navigate]);

  const enterFullscreen = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      /* 浏览器可能拒绝全屏 */
    }
  };

  const handleStart = async () => {
    if (!agreed) {
      setError('请先阅读并勾选考试须知');
      return;
    }
    setStarting(true);
    setError('');
    try {
      await examApi.confirm(token);
      await enterFullscreen();
      navigate('/exam');
    } catch (err) {
      setError(err.message);
    } finally {
      setStarting(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="app-page">
        <AppHeader title="考前确认" subtitle="正在加载..." />
        <div className="loading-state">加载中...</div>
      </div>
    );
  }

  const { candidate, examInfo } = profile;
  const rules = examInfo?.rules || [];

  return (
    <div className="app-page">
      <AppHeader
        title={examInfo?.title || '考前身份确认'}
        subtitle={`${candidate.name} · 准考证号 ${candidate.ticketNo}`}
      />

      <div className="app-toolbar">
        <div className="app-toolbar-inner">
          请核对个人信息与考试须知，确认无误后再开始作答
        </div>
      </div>

      <div className="app-container-narrow">
        <AnnouncementBoard className="mb-24" />
        {error && <div className="alert alert-error">{error}</div>}

        <ExamTicketCard candidate={candidate} />

        <div className="card mt-24">
          <div className="section-title">考生素材包</div>
          <MaterialLibraryPanel variant="embedded" showTitle={false} />
        </div>

        <div className="card mt-24">
          <div className="section-title">考试纪律与须知</div>
          <ul className="confirm-rules-list">
            {rules.map((rule, i) => (
              <li key={i}>{rule}</li>
            ))}
            <li>进入考试后将开启计时，请确保网络稳定、环境安静。</li>
            <li>考试期间请勿切换窗口或离开页面，系统会记录异常行为。</li>
            <li>建议使用全屏模式作答，交卷前请检查标记题与未答题。</li>
          </ul>

          {examInfo?.shuffleOptionsNote && (
            <div className="alert alert-info" style={{ textAlign: 'left', marginTop: 16 }}>
              {examInfo.shuffleOptionsNote}
            </div>
          )}

          <label className="confirm-agree">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            我已仔细核对个人信息，阅读并同意遵守以上考试纪律与规定
          </label>

          <div className="flex gap-16 mt-24">
            <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => navigate('/')}>
              返回首页
            </button>
            <button className="btn btn-primary" style={{ flex: 1 }} disabled={starting} onClick={handleStart}>
              {starting ? '进入中...' : '确认并开始考试'}
            </button>
          </div>
        </div>
      </div>

      <footer className="app-footer">© 2026 天马行空创意团队 · 考试云系统</footer>
    </div>
  );
}
