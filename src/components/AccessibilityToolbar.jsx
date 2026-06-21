import { useState } from 'react';
import { useUserPreferences } from '../context/UserPreferences';

export default function AccessibilityToolbar() {
  const { locale, fontSize, setLocale, setFontSize, t } = useUserPreferences();
  const [open, setOpen] = useState(false);

  return (
    <div className="accessibility-toolbar">
      <button
        type="button"
        className="accessibility-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={t('access.fontSize')}
      >
        Aa
      </button>
      {open && (
        <div className="accessibility-panel">
          <div className="accessibility-section">
            <span className="accessibility-label">{t('access.fontSize')}</span>
            <div className="accessibility-options">
              {['normal', 'large', 'xlarge'].map((size) => (
                <button
                  key={size}
                  type="button"
                  className={`accessibility-option ${fontSize === size ? 'active' : ''}`}
                  onClick={() => {
                    setFontSize(size);
                    setOpen(false);
                  }}
                >
                  {t(`access.font${size === 'normal' ? 'Normal' : size === 'large' ? 'Large' : 'XLarge'}`)}
                </button>
              ))}
            </div>
          </div>
          <div className="accessibility-section">
            <span className="accessibility-label">{t('access.language')}</span>
            <div className="accessibility-options">
              <button
                type="button"
                className={`accessibility-option ${locale === 'zh' ? 'active' : ''}`}
                onClick={() => setLocale('zh')}
              >
                {t('access.zh')}
              </button>
              <button
                type="button"
                className={`accessibility-option ${locale === 'en' ? 'active' : ''}`}
                onClick={() => setLocale('en')}
              >
                {t('access.en')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
