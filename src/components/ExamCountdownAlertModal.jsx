import { useUserPreferences } from '../context/UserPreferences';

export default function ExamCountdownAlertModal({ alert, onDismiss }) {
  const { t } = useUserPreferences();
  if (!alert) return null;

  return (
    <div className="modal-overlay" onClick={onDismiss}>
      <div className="modal exam-countdown-modal" onClick={(e) => e.stopPropagation()}>
        <div className="exam-countdown-modal-icon">⏱</div>
        <h3 style={{ fontSize: 18, marginBottom: 12, textAlign: 'center' }}>{alert.message}</h3>
        <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={onDismiss}>
          {t('exam.alertOk')}
        </button>
      </div>
    </div>
  );
}
