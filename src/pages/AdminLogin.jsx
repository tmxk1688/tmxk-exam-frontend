import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { adminApi } from '../api';
import CaptchaField from '../components/CaptchaField';
import './Login.css';

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const refreshCaptcha = () => {
    setCaptchaKey((k) => k + 1);
    setCaptchaCode('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!captchaCode.trim()) {
      setError('请输入验证码');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await adminApi.login(username, password, captchaId, captchaCode.trim());
      sessionStorage.setItem('adminToken', data.token);
      sessionStorage.setItem('adminUser', data.username);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message);
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <header className="login-header">
        <div className="login-header-inner">
          <div className="login-brand">
            <img src="/logo.png" alt="天马行空创意团队" className="login-brand-logo" />
            <div className="login-brand-text">
              <h1>天马行空创意团队 · 考试云系统</h1>
              <p>管理后台登录</p>
            </div>
          </div>
          <Link to="/" className="login-header-link">
            返回考生入口
          </Link>
        </div>
      </header>

      <section className="login-banner">
        <div className="login-banner-inner">
          <h2 className="login-banner-title">考试管理后台</h2>
          <p className="login-banner-sub">考生信息管理 · 成绩查询 · 考试数据统计</p>
        </div>
      </section>

      <main className="login-main" style={{ gridTemplateColumns: '1fr', maxWidth: 480, paddingTop: 48 }}>
        <div className="login-form-panel">
          <div className="login-form-head">
            <h2>管理员登录</h2>
            <p>ADMINISTRATOR LOGIN</p>
          </div>
          <div className="login-form-body">
            {error && (
              <div className="login-error">
                <span>!</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="login-field">
                <label className="login-field-label">
                  <span>*</span>用户名
                </label>
                <div className="login-input-wrap">
                  <span className="login-input-icon"><UserIcon /></span>
                  <input
                    className="login-input"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="请输入管理员用户名"
                    autoFocus
                  />
                </div>
              </div>
              <div className="login-field">
                <label className="login-field-label">
                  <span>*</span>密码
                </label>
                <div className="login-input-wrap">
                  <span className="login-input-icon"><LockIcon /></span>
                  <input
                    className="login-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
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
              <button className="login-submit" type="submit" disabled={loading}>
                {loading ? '登 录 中...' : '登 录'}
              </button>
            </form>

            <div className="login-form-tip">
              <Link to="/">← 返回考生登录入口</Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="login-footer">
        © 2026 天马行空创意团队 · 考试云系统管理后台
      </footer>
    </div>
  );
}
