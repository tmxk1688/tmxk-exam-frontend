import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { examApi, storeExamResult } from '../api';
import CaptchaField from '../components/CaptchaField';
import ExamCountdown from '../components/ExamCountdown';
import CandidateTicketModal from '../components/CandidateTicketModal';
import MaterialLibraryPanel from '../components/MaterialLibraryPanel';
import AnnouncementBoard from '../components/AnnouncementBoard';
import QuickNav from '../components/QuickNav';
import './Login.css';

function TicketIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M10 4v16M6 8h.01M6 12h.01M6 16h.01" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export default function Login() {
  const [ticketNo, setTicketNo] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [examAccess, setExamAccess] = useState(null);
  const [showTicket, setShowTicket] = useState(false);
  const navigate = useNavigate();

  const loadAccess = () => {
    examApi.getAccess()
      .then(setExamAccess)
      .catch(() => setExamAccess(null));
  };

  useEffect(() => {
    loadAccess();
  }, []);

  const refreshCaptcha = () => {
    setCaptchaKey((k) => k + 1);
    setCaptchaCode('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!ticketNo.trim()) {
      setError('请输入准考证号');
      return;
    }
    if (!captchaCode.trim()) {
      setError('请输入验证码');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await examApi.verify(ticketNo.trim(), captchaId, captchaCode.trim());

      if (data.submitted) {
        storeExamResult(data);
        navigate('/result');
        return;
      }

      sessionStorage.setItem('examToken', data.token);
      sessionStorage.setItem('examCandidate', JSON.stringify(data.candidate));
      sessionStorage.setItem('examRecord', JSON.stringify(data.record));

      if (data.needsConfirm || !data.record?.confirmed) {
        navigate('/confirm');
      } else {
        navigate('/exam');
      }
    } catch (err) {
      setError(err.message);
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const waiting = examAccess && !examAccess.accessible && examAccess.waiting && examAccess.openTimestamp;
  const info = examAccess?.examInfo || {};
  const brandTitle = info.brandTitle || '天马行空创意团队 · 考试云系统';
  const examTitle = info.title || '在线考试';
  const examSubtitle = info.subtitle || '';
  const bannerTagline = info.bannerTagline || '在线闭卷笔试 · 云端实操归档 · 统一评分';
  const durationMin = examAccess?.durationMinutes || info.duration || 45;
  const objectiveMax = info.objectiveMax ?? 40;
  const totalMax = info.totalScore ?? 100;
  const positions = info.positions?.length ? info.positions : ['创意全岗', '新媒体运营', '视觉设计', '视频剪辑', 'AI技能师综合岗'];
  const ruleNotices = info.rules?.length ? info.rules : [
    '考生须凭本人准考证号登录系统，信息经管理员核验后方可进入考试。',
    `考核时长 ${durationMin} 分钟，客观题满分 ${objectiveMax} 分，请在规定时间内完成在线作答。`,
    '实操题在本地电脑完成制作，交卷后上传至云端归档文件夹。',
    '官方考生素材包可在本页免费下载，含 LOGO、图标、背景等配套素材。',
    '全程独立作答，禁止联网违规抄录、禁止跨工位互助协同。',
    '交卷后可凭准考证号在「成绩查询」页查看客观题得分。'
  ];

  return (
    <div className="login-page">
      <header className="login-header">
        <div className="login-header-inner">
          <div className="login-brand">
            <img src="/logo.png" alt="天马行空创意团队" className="login-brand-logo" />
            <div className="login-brand-text">
              <h1>{brandTitle}</h1>
              <p>{examSubtitle || examTitle}</p>
            </div>
          </div>
          <Link to="/admin" className="login-header-link">
            <UserIcon />
            管理员登录
          </Link>
        </div>
      </header>

      <section className="login-banner">
        <div className="login-banner-inner">
          <h2 className="login-banner-title">{examTitle}</h2>
          <p className="login-banner-sub">{bannerTagline}</p>
          <div className="login-banner-tags">
            <span className="login-banner-tag">考核时长 {durationMin} 分钟</span>
            <span className="login-banner-tag">试卷满分 {totalMax} 分</span>
            <span className="login-banner-tag">适用岗位：{positions.join(' / ')}</span>
            <span className="login-banner-tag">官方考生素材包 · 登录页免费下载</span>
          </div>
        </div>
      </section>

      <main className="login-main">
        <div className="login-info-panel">
          <div className="login-info-head">考试须知</div>
          <div className="login-info-body">
            <AnnouncementBoard compact className="login-announcement-embed" />
            {ruleNotices.map((text, i) => (
              <div className="login-info-item" key={i}>
                <span className="login-info-num">{i + 1}</span>
                <span>{text}</span>
              </div>
            ))}
            <div className="login-notice-box">
              <strong>温馨提示：</strong>
              请提前确认准考证号无误。如无法登录，请联系监考老师核实考生信息是否已由管理员录入系统。
            </div>
            <div className="login-materials-block">
              <div className="login-materials-label">官方考生素材包</div>
              <MaterialLibraryPanel variant="teaser" />
            </div>
          </div>
        </div>

        <div className="login-form-panel">
          <div className="login-form-head">
            <h2>欢迎登录</h2>
            <p>HUANYING DENGLU</p>
          </div>
          <div className="login-form-body">
            {waiting && (
              <ExamCountdown
                openTimestamp={examAccess.openTimestamp}
                openAt={examAccess.openAt}
                onReady={loadAccess}
              />
            )}

            {examAccess && !examAccess.accessible && !waiting && (
              <div className="login-error" style={{ marginBottom: 16 }}>
                <span>!</span>
                <span>{examAccess.message || '考试尚未开放'}</span>
              </div>
            )}

            {error && (
              <div className="login-error">
                <span>!</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="login-field">
                <label className="login-field-label">
                  <span>*</span>准考证号
                </label>
                <div className="login-input-wrap">
                  <span className="login-input-icon">
                    <TicketIcon />
                  </span>
                  <input
                    className="login-input"
                    type="text"
                    placeholder="请输入您的准考证号"
                    value={ticketNo}
                    onChange={(e) => setTicketNo(e.target.value)}
                    autoFocus
                    autoComplete="off"
                  />
                </div>
              </div>

              <CaptchaField
                key={captchaKey}
                onCaptchaIdChange={setCaptchaId}
                value={captchaCode}
                onChange={setCaptchaCode}
                disabled={loading}
              />

              <button className="login-submit" type="submit" disabled={loading || (waiting && examAccess?.openTimestamp > Date.now())}>
                {loading ? '验 证 中...' : '进 入 考 试'}
              </button>
            </form>

            <QuickNav
              items={[
                { key: 'ticket', label: '查看准考证', icon: '🎫', onClick: () => setShowTicket(true) },
                { key: 'score', label: '成绩查询', icon: '📊', to: '/score' },
                { key: 'status', label: '考试状态', icon: '📋', to: '/status' },
                { key: 'help', label: '帮助', icon: '❓', to: '/help' }
              ]}
            />

            <div className="login-form-tip">
              登录即表示您已阅读并同意遵守本次考核纪律与相关规定
              <br />
              技术支持：<a href="https://tmxkcy.xyz" target="_blank" rel="noreferrer">tmxkcy.xyz</a>
            </div>
          </div>
        </div>
      </main>

      <footer className="login-footer">
        <div>
          © 2026 天马行空创意团队 版权所有
          <span className="login-footer-divider">|</span>
          <Link to="/admin">管理后台</Link>
          <span className="login-footer-divider">|</span>
          <Link to="/score">成绩查询</Link>
          <span className="login-footer-divider">|</span>
          <Link to="/help">帮助</Link>
        </div>
        <div style={{ marginTop: 4 }}>
          建议使用 Chrome、Edge 等现代浏览器访问本系统
        </div>
      </footer>

      <CandidateTicketModal open={showTicket} ticketNo={ticketNo} onClose={() => setShowTicket(false)} />
    </div>
  );
}
