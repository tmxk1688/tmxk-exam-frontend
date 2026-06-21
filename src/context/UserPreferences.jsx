import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/translations';

const STORAGE_KEY = 'tmxk_exam_preferences';

const FONT_SCALES = {
  normal: 1,
  large: 1.125,
  xlarge: 1.25
};

const UserPreferencesContext = createContext(null);

function loadStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { locale: 'zh', fontSize: 'normal' };
    const parsed = JSON.parse(raw);
    return {
      locale: parsed.locale === 'en' ? 'en' : 'zh',
      fontSize: ['normal', 'large', 'xlarge'].includes(parsed.fontSize) ? parsed.fontSize : 'normal'
    };
  } catch {
    return { locale: 'zh', fontSize: 'normal' };
  }
}

/** px 写死的样式不会随 html font-size 变化，用 zoom 缩放 #root 才能全局生效 */
export function applyDocumentPrefs(prefs) {
  const html = document.documentElement;
  const appRoot = document.getElementById('root');
  const fontSize = ['normal', 'large', 'xlarge'].includes(prefs.fontSize) ? prefs.fontSize : 'normal';
  const scale = FONT_SCALES[fontSize] || 1;

  html.classList.remove('font-size-normal', 'font-size-large', 'font-size-xlarge');
  html.classList.add(`font-size-${fontSize}`);
  html.lang = prefs.locale === 'en' ? 'en' : 'zh-CN';
  html.style.setProperty('--font-scale', String(scale));

  if (appRoot) {
    if (scale === 1) {
      appRoot.style.zoom = '';
      appRoot.style.width = '';
    } else {
      appRoot.style.zoom = String(scale);
      // 补偿 zoom 放大后的布局宽度，减少横向滚动条
      appRoot.style.width = `${(100 / scale).toFixed(4)}%`;
    }
  }
}

const initialPrefs = loadStored();
applyDocumentPrefs(initialPrefs);

export function UserPreferencesProvider({ children }) {
  const [prefs, setPrefs] = useState(initialPrefs);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    applyDocumentPrefs(prefs);
  }, [prefs]);

  const value = useMemo(() => ({
    locale: prefs.locale,
    fontSize: prefs.fontSize,
    setLocale: (locale) => setPrefs((p) => ({ ...p, locale: locale === 'en' ? 'en' : 'zh' })),
    setFontSize: (fontSize) => setPrefs((p) => ({
      ...p,
      fontSize: ['normal', 'large', 'xlarge'].includes(fontSize) ? fontSize : 'normal'
    })),
    t: (key) => translations[prefs.locale]?.[key] || translations.zh[key] || key
  }), [prefs]);

  return (
    <UserPreferencesContext.Provider value={value}>
      {children}
    </UserPreferencesContext.Provider>
  );
}

export function useUserPreferences() {
  const ctx = useContext(UserPreferencesContext);
  if (!ctx) throw new Error('useUserPreferences must be used within UserPreferencesProvider');
  return ctx;
}
