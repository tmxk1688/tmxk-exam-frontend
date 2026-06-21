import { Link } from 'react-router-dom';
import PageActions from './PageActions';
import { useUserPreferences } from '../context/UserPreferences';

function formatJudgeAnswer(val) {
  if (val === 'true') return '正确';
  if (val === 'false') return '错误';
  return val || '未答';
}

export default function ScoreDetailView({ data, showActions = true }) {
  const { t } = useUserPreferences();

  if (!data) {
    return (
      <div className="empty-state">
        <p>{t('scoreDetail.noData')}</p>
        {showActions && (
          <Link to="/score" className="btn btn-primary btn-sm mt-16">
            {t('scoreDetail.goQuery')}
          </Link>
        )}
      </div>
    );
  }

  const info = data.totalScoreInfo || {};
  const practicalScored = !!info.practicalScored;
  const pendingText = info.practicalPendingText || t('scoreDetail.pending');
  const task1Max = info.task1Max || 30;
  const task2Max = info.task2Max || 30;

  return (
    <>
      <div className="score-detail-head">
        <div>
          <h2 className="score-detail-name">{data.candidate?.name}</h2>
          <p className="score-detail-ticket">
            {data.candidate?.ticketNo || data.candidate?.ticket_no}
          </p>
        </div>
        {practicalScored && (
          <div className="practical-score-badge">
            {info.totalScore} / {info.totalMax || 100}
          </div>
        )}
      </div>

      <div className="score-detail-total card-inner-panel">
        <div className="section-title">{t('scoreDetail.total')}</div>
        {practicalScored ? (
          <div className="score-display">
            {info.totalScore}
            <span className="score-display-max"> / {info.totalMax || 100}</span>
          </div>
        ) : (
          <div className="score-display score-display-pending">
            <span className="text-warning">{pendingText}</span>
            <span className="score-display-max"> / {info.totalMax || 100}</span>
          </div>
        )}
        <p className="score-detail-formula">{t('scoreDetail.formula')}</p>
      </div>

      <div className="score-detail-grid">
        <div className="score-detail-block">
          <h3>{t('scoreDetail.objective')}</h3>
          <p className="score-detail-big">{info.objective ?? data.score} / {info.objectiveMax || 40}</p>
          <p className="score-detail-meta">
            {t('scoreDetail.submittedAt')}：{data.submittedAt || '—'}
          </p>
          {data.durationSeconds != null && (
            <p className="score-detail-meta">
              用时 {Math.floor(data.durationSeconds / 60)} 分钟
            </p>
          )}
        </div>

        <div className="score-detail-block">
          <h3>{t('scoreDetail.practical')}</h3>
          {practicalScored ? (
            <>
              <p className="score-detail-big">{info.practicalScore} / {info.practicalMax || 60}</p>
              <ul className="score-detail-sublist">
                <li>{t('scoreDetail.task1')}：{info.task1Score ?? 0} / {task1Max}</li>
                <li>{t('scoreDetail.task2')}：{info.task2Score ?? 0} / {task2Max}</li>
              </ul>
            </>
          ) : (
            <p className="score-detail-big score-detail-pending">{pendingText}</p>
          )}
        </div>
      </div>

      {practicalScored && info.practicalComment && (
        <div className="card-inner-panel mt-16">
          <div className="section-title">{t('scoreDetail.comment')}</div>
          <p className="score-detail-comment-text">{info.practicalComment}</p>
        </div>
      )}

      {data.answerReview?.details && (
        <div className="card-inner-panel mt-16">
          <div className="section-title">{t('scoreDetail.answerReview')}</div>
          <p className="score-detail-meta" style={{ marginBottom: 12 }}>
            {data.answerReview.score} / {data.answerReview.maxScore}
          </p>
          <div className="answer-review-list">
            {data.answerReview.details.map((item, idx) => (
              <div key={item.questionId} className={`answer-review-item ${item.correct ? 'correct' : 'wrong'}`}>
                <div className="answer-review-head">
                  <span>#{idx + 1}</span>
                  <span className={item.correct ? 'text-success' : 'text-danger'}>
                    {item.correct ? '✓' : '✗'} {item.score}/{item.maxScore}
                  </span>
                </div>
                <p className="answer-review-content">{item.content}</p>
                <p className="answer-review-ans">
                  {item.type === 'judge' ? formatJudgeAnswer(item.userAnswer) : (item.userAnswer || '—')}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {(data.queriedAt || data.submittedAt) && (
        <p className="score-detail-footnote">
          {data.queriedAt && `${t('scoreDetail.queriedAt')}：${data.queriedAt}`}
          {data.queriedAt && data.submittedAt && ' · '}
          {data.submittedAt && `${t('scoreDetail.submittedAt')}：${data.submittedAt}`}
        </p>
      )}

      {showActions && (
        <PageActions>
          <Link to="/score" className="btn btn-secondary btn-sm">{t('nav.score')}</Link>
          <Link to="/status" className="btn btn-secondary btn-sm">{t('nav.status')}</Link>
          <Link to="/help" className="btn btn-secondary btn-sm">{t('nav.help')}</Link>
          <Link to="/" className="btn btn-secondary btn-sm">{t('nav.home')}</Link>
        </PageActions>
      )}
    </>
  );
}
