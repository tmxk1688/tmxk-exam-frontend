import { Link } from 'react-router-dom';
import PageShell from '../components/PageShell';
import PageActions from '../components/PageActions';
import AnnouncementBoard from '../components/AnnouncementBoard';
import MaterialLibraryPanel from '../components/MaterialLibraryPanel';
import { FAQ_ITEMS } from '../i18n/translations';
import { useUserPreferences } from '../context/UserPreferences';

export default function Help() {
  const { locale, t } = useUserPreferences();
  const faq = FAQ_ITEMS[locale] || FAQ_ITEMS.zh;

  return (
    <PageShell
      title={t('help.title')}
      subtitle={t('help.subtitle')}
      heroTitle={t('help.title')}
      heroDesc={locale === 'en'
        ? 'Common questions about login, materials, practical upload and score query'
        : '登录、素材下载、实操上传与成绩查询等常见问题解答'}
      actions={
        <Link to="/" className="btn btn-secondary btn-sm">{t('nav.home')}</Link>
      }
    >
      <div className="help-grid">
        <AnnouncementBoard className="mb-0" />

        <div className="card">
          <div className="card-head">
            <div className="section-title">常见问题</div>
            <p className="page-desc">点击问题展开查看详细说明</p>
          </div>
          <div className="faq-list">
            {faq.map((item, i) => (
              <details key={i} className="faq-item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>

        <div className="card" id="materials">
          <div className="section-title">考生素材包</div>
          <p className="page-desc">官方配套素材，含 LOGO、参考图、背景等，可预览后单独下载或打包下载</p>
          <MaterialLibraryPanel variant="embedded" showTitle={false} />
        </div>

        <PageActions>
          <Link to="/score" className="btn btn-primary btn-sm">{t('nav.score')}</Link>
          <Link to="/status" className="btn btn-secondary btn-sm">{t('nav.status')}</Link>
          <Link to="/" className="btn btn-secondary btn-sm">{t('nav.home')}</Link>
        </PageActions>
      </div>
    </PageShell>
  );
}
