import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { examApi, storeExamResult } from '../api';
import CaptchaField from '../components/CaptchaField';
import PageShell from '../components/PageShell';
import PageActions from '../components/PageActions';
import MaterialLibraryPanel from '../components/MaterialLibraryPanel';
import AnnouncementBoard from '../components/AnnouncementBoard';

export default function ScoreQuery() {
  const [ticketNo, setTicketNo] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [examInfo, setExamInfo] = useState(null);

  useEffect(() => {
    examApi.getAccess().then((data) => setExamInfo(data.examInfo)).catch(() => {});
  }, []);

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
      const data = await examApi.scoreQuery(ticketNo.trim(), captchaId, captchaCode.trim());
      storeExamResult(data);
      setResult(data);
    } catch (err) {
      setError(err.message);
      refreshCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const info = result?.totalScoreInfo || {};
  const totalMax = info.totalMax || 100;
  const practicalScored = !!info.practicalScored;
  const pendingText = info.practicalPendingText || '未评分请等待';

  const totalMaxDefault = examInfo?.totalScore ?? 100;

  return (
    <PageShell
      title="成绩查询"
      subtitle={examInfo?.subtitle || examInfo?.title || '在线考试'}
      heroTitle="查询考试成绩"
      heroDesc={`凭准考证号查询试卷总分（满分 ${totalMaxDefault} 分），含客观题与实操题分项成绩`}
      actions={
        <>
          <Link to="/help" className="btn btn-secondary btn-sm">帮助</Link>
          <Link to="/" className="btn btn-secondary btn-sm">返回登录</Link>
        </>
      }
    >
      <AnnouncementBoard className="mb-24" />

      <div className="card">
        <div className="card-head">
          <div className="section-title">凭准考证号查询</div>
          <p className="page-desc">第二部分未评分时将显示「未评分请等待」，评分完成后重新查询即可看到总分。</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {!result ? (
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
              {loading ? '查询中...' : '查询成绩'}
            </button>
          </form>
        ) : (
          <>
            <div className="score-result-panel">
              <p className="score-result-candidate">{result.candidate?.name}</p>
              <p className="score-result-ticket">
                准考证号 {result.candidate?.ticketNo || result.candidate?.ticket_no}
              </p>
              <p className="score-result-label">试卷总分（满分 {totalMax} 分）</p>

              {practicalScored ? (
                <div className="score-display">
                  {info.totalScore}
                  <span className="score-display-max"> / {totalMax}</span>
                </div>
              ) : (
                <div className="score-display score-display-pending">
                  <span className="text-warning">{pendingText}</span>
                  <span className="score-display-max"> / {totalMax}</span>
                </div>
              )}

              <div className="score-breakdown">
                <div className="score-breakdown-item">
                  <span>第一部分 · 客观题</span>
                  <strong>{info.objective ?? result.score} / {info.objectiveMax || 40} 分</strong>
                </div>
                <div className="score-breakdown-item">
                  <span>第二部分 · 实操题</span>
                  <strong>
                    {practicalScored
                      ? `${info.practicalScore} / ${info.practicalMax || 60} 分`
                      : pendingText}
                  </strong>
                </div>
              </div>

              {!practicalScored && (
                <div className="alert alert-warning mt-16" style={{ textAlign: 'left' }}>
                  实操题尚未评分，请耐心等待考核结束。管理员评分完成后请重新查询查看总分。
                </div>
              )}

              <div className="score-meta-row">
                <span>交卷时间：{result.submittedAt || '—'}</span>
                <span>查询时间：{result.queriedAt || '—'}</span>
              </div>
            </div>

            <PageActions>
              <Link to="/transcript" className="btn btn-primary btn-sm">打印成绩单</Link>
              <Link to="/closure" className="btn btn-secondary btn-sm">考后确认</Link>
              <Link to="/score/detail" className="btn btn-primary btn-sm">成绩详情</Link>
              <Link to="/status" className="btn btn-secondary btn-sm">考试状态</Link>
              <Link to="/practical" className="btn btn-secondary btn-sm">云端实操</Link>
              <Link to="/result" className="btn btn-secondary btn-sm">完整结果</Link>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setResult(null)}>
                重新查询
              </button>
            </PageActions>
          </>
        )}
      </div>

      <MaterialLibraryPanel variant="teaser" className="mt-24" />
    </PageShell>
  );
}
