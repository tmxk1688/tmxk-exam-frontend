import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { practicalApi, loadPracticalToken } from '../api';
import AppHeader from '../components/AppHeader';
import SignaturePad from '../components/SignaturePad';
import PageActions from '../components/PageActions';

export default function ExamClosure() {
  const navigate = useNavigate();
  const token = loadPracticalToken();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [signature, setSignature] = useState(null);
  const [adjustedPosition, setAdjustedPosition] = useState('');
  const [positionNote, setPositionNote] = useState('');
  const [agree, setAgree] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) {
      navigate('/practical');
      return;
    }
    practicalApi.getClosureStatus(token)
      .then((data) => {
        setStatus(data);
        if (data.closureCompleted) setDone(true);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token, navigate]);

  const handleSubmit = async () => {
    if (!agree) {
      setError('请先勾选确认岗位调剂书');
      return;
    }
    if (!signature) {
      setError('请完成手写签字');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await practicalApi.submitClosure(token, {
        signature,
        adjustedPosition,
        positionNote,
        agree: true
      });
      setDone(true);
      const s = await practicalApi.getClosureStatus(token);
      setStatus(s);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="app-page">
        <AppHeader title="考后确认" subtitle="加载中..." />
        <div className="loading-state">加载中...</div>
      </div>
    );
  }

  if (!status?.practicalSubmitted) {
    return (
      <div className="app-page">
        <AppHeader title="考后确认" subtitle="请先提交实操" />
        <div className="app-container-narrow">
          <div className="card empty-state">
            <p>请先完成实操作品上传并确认提交，再进行签字确认。</p>
            <Link to="/practical" className="btn btn-primary mt-16">去上传实操</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page">
      <AppHeader title="考后确认" subtitle="手写签字 · 岗位调剂确认" />

      <div className="app-toolbar">
        <div className="app-toolbar-inner">
          考试结束后请手写签字并确认《成员考试岗位调剂书》，阅卷完成后可打印成绩单
        </div>
      </div>

      <div className="app-container-narrow">
        {error && <div className="alert alert-error">{error}</div>}

        {done || status?.closureCompleted ? (
          <div className="card text-center">
            <div className="result-icon">✓</div>
            <h2 style={{ fontSize: '20px', marginBottom: 8 }}>考后确认已完成</h2>
            <p style={{ color: '#666', fontSize: '14px', marginBottom: 16 }}>
              {status?.practicalScored
                ? '阅卷已完成，您现在可以打印考试成绩单。'
                : '请等待管理员完成实操阅卷评分，完成后即可打印成绩单。'}
            </p>
            <PageActions>
              {status?.canPrint && (
                <Link to="/transcript" className="btn btn-primary btn-sm">打印成绩单</Link>
              )}
              <Link to="/score" className="btn btn-secondary btn-sm">成绩查询</Link>
              <Link to="/status" className="btn btn-secondary btn-sm">考试状态</Link>
            </PageActions>
          </div>
        ) : (
          <>
            <div className="card">
              <div className="section-title">成员考试岗位调剂书</div>
              <pre className="closure-doc">{status?.positionAdjustmentText}</pre>
              <div className="form-group mt-16">
                <label className="form-label">确认岗位（可填调剂后岗位，留空则按原报考岗位）</label>
                <input
                  className="form-input"
                  value={adjustedPosition}
                  onChange={(e) => setAdjustedPosition(e.target.value)}
                  placeholder="如：新媒体运营 / 视觉设计"
                />
              </div>
              <div className="form-group">
                <label className="form-label">调剂说明（可选）</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={positionNote}
                  onChange={(e) => setPositionNote(e.target.value)}
                  placeholder="如有岗位调剂请简要说明"
                />
              </div>
              <label className="confirm-agree">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                我已阅读并确认《成员考试岗位调剂书》内容，签字后生效
              </label>
            </div>

            <div className="card mt-24">
              <div className="section-title">手写签字</div>
              <SignaturePad onChange={setSignature} />
            </div>

            <button
              type="button"
              className="btn btn-primary btn-block mt-24"
              disabled={submitting}
              onClick={handleSubmit}
            >
              {submitting ? '提交中...' : '确认签字并提交'}
            </button>
          </>
        )}
      </div>

      <footer className="app-footer">© 2026 天马行空创意团队 · 考试云系统</footer>
    </div>
  );
}
