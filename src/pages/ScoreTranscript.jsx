import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { examApi, practicalApi, loadPracticalToken } from '../api';
import AppHeader from '../components/AppHeader';
import CaptchaField from '../components/CaptchaField';
import ScoreTranscriptView from '../components/ScoreTranscriptView';

export default function ScoreTranscript() {
  const practicalToken = loadPracticalToken();
  const [transcript, setTranscript] = useState(null);
  const [loading, setLoading] = useState(!!practicalToken);
  const [error, setError] = useState('');
  const [ticketNo, setTicketNo] = useState('');
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [querying, setQuerying] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [downloadToken, setDownloadToken] = useState('');

  useEffect(() => {
    if (!practicalToken) return;
    practicalApi.getTranscript(practicalToken)
      .then((data) => setTranscript(data.transcript))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [practicalToken]);

  const handleQuery = async (e) => {
    e.preventDefault();
    if (!ticketNo.trim() || !captchaCode.trim()) {
      setError('请填写准考证号和验证码');
      return;
    }
    setQuerying(true);
    setError('');
    try {
      const data = await examApi.transcriptQuery(ticketNo.trim(), captchaId, captchaCode.trim());
      setTranscript(data.transcript);
      setDownloadToken(data.downloadToken || '');
    } catch (err) {
      setError(err.message);
      setCaptchaKey((k) => k + 1);
      setCaptchaCode('');
    } finally {
      setQuerying(false);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    setError('');
    try {
      const filename = `${transcript.name || '考生'}_成绩单.pdf`;
      if (practicalToken) {
        await practicalApi.downloadTranscriptPdf(practicalToken, filename);
      } else if (downloadToken) {
        await examApi.downloadTranscriptPdf(downloadToken, filename);
      } else {
        setError('请重新查询后再导出 PDF');
        return;
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setExportingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="app-page">
        <AppHeader title="考试成绩单" subtitle="加载中..." />
        <div className="loading-state">加载成绩单...</div>
      </div>
    );
  }

  if (!transcript && !practicalToken) {
    return (
      <div className="app-page">
        <AppHeader title="考试成绩单" subtitle="凭准考证号查询并打印" homeLink="/" />
        <div className="app-container-narrow">
          <div className="card">
            <p style={{ fontSize: 14, color: '#666', marginBottom: 16 }}>
              请先完成考后签字与岗位调剂确认，并等待阅卷评分完成后，方可打印成绩单。
            </p>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleQuery}>
              <div className="form-group">
                <label className="form-label">准考证号</label>
                <input className="form-input" value={ticketNo} onChange={(e) => setTicketNo(e.target.value)} />
              </div>
              <CaptchaField
                key={captchaKey}
                onCaptchaIdChange={setCaptchaId}
                value={captchaCode}
                onChange={setCaptchaCode}
                disabled={querying}
              />
              <button type="submit" className="btn btn-primary btn-block" disabled={querying}>
                {querying ? '查询中...' : '查询成绩单'}
              </button>
            </form>
            <div className="mt-16" style={{ textAlign: 'center' }}>
              <Link to="/closure" className="btn btn-secondary btn-sm">考后确认</Link>
              <Link to="/score" className="btn btn-secondary btn-sm" style={{ marginLeft: 8 }}>成绩查询</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !transcript) {
    return (
      <div className="app-page">
        <AppHeader title="考试成绩单" subtitle="查询失败" />
        <div className="app-container-narrow">
          <div className="alert alert-error">{error}</div>
          <Link to="/transcript" className="btn btn-secondary">重新查询</Link>
        </div>
      </div>
    );
  }

  if (transcript && !transcript.canPrint) {
    return (
      <div className="app-page">
        <AppHeader title="考试成绩单" subtitle={transcript.name} />
        <div className="app-container-narrow">
          <div className="card text-center">
            <h2 style={{ fontSize: '18px', marginBottom: 12 }}>暂不可打印</h2>
            <p style={{ color: '#666' }}>{transcript.printBlockedReason}</p>
            <div className="mt-16">
              {!transcript.closureCompletedAt && (
                <Link to="/closure" className="btn btn-primary btn-sm">去完成考后确认</Link>
              )}
              <Link to="/score" className="btn btn-secondary btn-sm" style={{ marginLeft: 8 }}>成绩查询</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page transcript-print-page">
      <AppHeader title="考试成绩单" subtitle={transcript?.name || ''} homeLink="/" />
      <div className="app-container">
        {error && <div className="alert alert-error no-print">{error}</div>}
        <ScoreTranscriptView
          transcript={transcript}
          onExportPdf={handleExportPdf}
          exportingPdf={exportingPdf}
        />
      </div>
    </div>
  );
}
