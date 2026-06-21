import { useState } from 'react';
import { Link } from 'react-router-dom';
import { examApi } from '../api';
import CaptchaField from '../components/CaptchaField';
import PageShell from '../components/PageShell';
import PageActions from '../components/PageActions';
import AnnouncementBoard from '../components/AnnouncementBoard';
import PracticalDeadlineBanner from '../components/PracticalDeadlineBanner';

function StepIcon({ done }) {
  return (
    <span className={`status-step-icon ${done ? 'done' : 'pending'}`}>
      {done ? '✓' : '○'}
    </span>
  );
}

export default function ExamStatus() {
  const [ticketNo, setTicketNo] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  const refreshCaptcha = () => {
    setCaptchaKey((k) => k + 1);
    setCaptchaCode('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!ticketNo.trim() || !captchaCode.trim()) {
      setError('请填写准考证号和验证码');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await examApi.statusOverview(ticketNo.trim(), captchaId, captchaCode.trim());
      setData(result);
    } catch (err) {
      setError(err.message);
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const total = data?.totalScoreInfo;

  return (
    <PageShell
      title="考试状态总览"
      subtitle="一站式查看考试进度与成绩"
      heroTitle="考试进度一览"
      heroDesc="汇总客观题、实操上传、评分与总分进度，清晰了解当前进行到哪一步"
      actions={
        <>
          <Link to="/help" className="btn btn-secondary btn-sm">帮助</Link>
          <Link to="/score" className="btn btn-secondary btn-sm">成绩查询</Link>
        </>
      }
    >
      <AnnouncementBoard className="mb-24" />

      <div className="card">
        <div className="card-head">
          <div className="section-title">凭准考证号查询</div>
          <p className="page-desc">输入准考证号与验证码，查看完整考试进度</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {!data ? (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">准考证号</label>
              <input
                className="form-input"
                value={ticketNo}
                onChange={(e) => setTicketNo(e.target.value)}
                placeholder="请输入准考证号"
                autoComplete="off"
              />
            </div>
            <CaptchaField
              key={captchaKey}
              onCaptchaIdChange={setCaptchaId}
              value={captchaCode}
              onChange={setCaptchaCode}
              disabled={loading}
            />
            <button className="btn btn-primary mt-16" type="submit" disabled={loading} style={{ width: '100%' }}>
              {loading ? '查询中...' : '查询状态'}
            </button>
          </form>
        ) : (
          <>
            <div className="score-detail-head">
              <div>
                <h2 className="score-detail-name">{data.candidate?.name}</h2>
                <p className="score-detail-ticket">
                  准考证号 {data.candidate?.ticketNo} · 查询时间 {data.queriedAt}
                </p>
              </div>
              {total?.practicalScored && (
                <div className="practical-score-badge">
                  总分 {total.totalScore} / {total.totalMax}
                </div>
              )}
            </div>

            <PracticalDeadlineBanner
              deadlineInfo={data.practicalDeadline}
              uploadEnabled={data.uploadEnabled}
            />

            <div className="status-cards">
              <div className="status-card">
                <div className="status-card-label">第一部分 · 客观题</div>
                <div className="status-card-value">{data.objective?.label}</div>
                {data.objective?.status === 'submitted' && (
                  <div className="status-card-sub">
                    得分 {data.objective.score} / {data.objective.maxScore} · 交卷 {data.objective.submittedAt}
                  </div>
                )}
              </div>
              <div className="status-card">
                <div className="status-card-label">第二部分 · 实操题</div>
                <div className="status-card-value">{data.practical?.label}</div>
                {data.objective?.status === 'submitted' && (
                  <div className="status-card-sub">
                    已上传 {data.practical?.fileCount || 0} 个文件
                    {data.practical?.finalizedAt && ` · 提交于 ${data.practical.finalizedAt}`}
                    {data.practical?.practicalScored && ` · 得分 ${data.practical.practicalScore} / ${data.practical.practicalMax}`}
                  </div>
                )}
              </div>
              <div className="status-card">
                <div className="status-card-label">试卷总分（100分）</div>
                <div className="status-card-value">
                  {total?.practicalScored
                    ? `${total.totalScore} / ${total.totalMax} 分`
                    : (data.objective?.status === 'submitted' ? '未评分请等待' : '—')}
                </div>
                {data.objective?.status === 'submitted' && !total?.practicalScored && (
                  <div className="status-card-sub">第二部分评分完成后可查看总分</div>
                )}
              </div>
            </div>

            <div className="card-inner-panel status-steps-panel">
              <div className="section-title">进度指引</div>
              <ul className="status-steps">
                {data.nextSteps?.map((step) => (
                  <li key={step.key} className={step.done ? 'done' : 'pending'}>
                    <StepIcon done={step.done} />
                    <div className="status-step-body">
                      <span>{step.label}</span>
                      {step.path && (
                        <Link to={step.path} className="btn btn-secondary btn-sm status-step-action">
                          {step.action}
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <PageActions>
              <Link to="/score/detail" className="btn btn-primary btn-sm">成绩详情</Link>
              <Link to="/score" className="btn btn-secondary btn-sm">成绩查询</Link>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setData(null)}>
                重新查询
              </button>
            </PageActions>
          </>
        )}
      </div>
    </PageShell>
  );
}
