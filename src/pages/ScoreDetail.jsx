import { Link } from 'react-router-dom';
import { loadExamResult } from '../api';
import PageShell from '../components/PageShell';
import ScoreDetailView from '../components/ScoreDetailView';
import AnnouncementBoard from '../components/AnnouncementBoard';
import { useUserPreferences } from '../context/UserPreferences';

export default function ScoreDetail() {
  const { t } = useUserPreferences();
  const data = loadExamResult();

  return (
    <PageShell
      title={t('scoreDetail.title')}
      subtitle={t('scoreDetail.subtitle')}
      heroTitle={t('scoreDetail.title')}
      heroDesc={t('scoreDetail.formula')}
      actions={
        <>
          <Link to="/score" className="btn btn-secondary btn-sm">{t('nav.score')}</Link>
          <Link to="/help" className="btn btn-secondary btn-sm">{t('nav.help')}</Link>
        </>
      }
    >
      <AnnouncementBoard className="mb-24" />
      <div className="card">
        <ScoreDetailView data={data} />
      </div>
    </PageShell>
  );
}
