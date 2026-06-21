import { useState, useEffect, useCallback, useRef } from 'react';
import { captchaApi } from '../api';

function ShieldIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M23 4v6h-6M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  );
}

export default function CaptchaField({ onCaptchaIdChange, value, onChange, disabled }) {
  const [imageSrc, setImageSrc] = useState('');
  const [loading, setLoading] = useState(true);
  const onCaptchaIdChangeRef = useRef(onCaptchaIdChange);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onCaptchaIdChangeRef.current = onCaptchaIdChange;
    onChangeRef.current = onChange;
  });

  const loadCaptcha = useCallback(async () => {
    setLoading(true);
    setImageSrc('');
    try {
      const data = await captchaApi.get();
      onCaptchaIdChangeRef.current(data.captchaId);
      setImageSrc(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(data.svg)}`);
      onChangeRef.current('');
    } catch {
      setImageSrc('');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCaptcha();
  }, [loadCaptcha]);

  return (
    <div className="login-field">
      <label className="login-field-label">
        <span>*</span>验证码
        <span className="login-captcha-hint">（5位字母或数字，不含易混淆字符）</span>
      </label>
      <div className="login-captcha-row">
        <div
          className="login-captcha-image"
          onClick={loadCaptcha}
          title="点击刷新验证码"
        >
          {loading && !imageSrc && (
            <span className="login-captcha-loading">加载中...</span>
          )}
          {imageSrc && (
            <img src={imageSrc} alt="验证码" className="login-captcha-img" draggable={false} />
          )}
          {!loading && !imageSrc && (
            <span className="login-captcha-loading">加载失败，点击重试</span>
          )}
        </div>
        <button
          type="button"
          className="login-captcha-refresh"
          onClick={loadCaptcha}
          disabled={disabled || loading}
          title="换一张"
        >
          <RefreshIcon />
        </button>
      </div>
      <div className="login-input-wrap" style={{ marginTop: 10 }}>
        <span className="login-input-icon">
          <ShieldIcon />
        </span>
        <input
          className="login-input"
          type="text"
          placeholder="请输入图中验证码"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          maxLength={8}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
