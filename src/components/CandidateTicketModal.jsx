import { useState } from 'react';
import { examApi } from '../api';
import CaptchaField from './CaptchaField';
import ExamTicketCard from './ExamTicketCard';

export default function CandidateTicketModal({ open, ticketNo, onClose }) {
  const [captchaId, setCaptchaId] = useState('');
  const [captchaCode, setCaptchaCode] = useState('');
  const [captchaKey, setCaptchaKey] = useState(0);
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleLoad = async () => {
    if (!ticketNo.trim()) {
      setError('请先在登录框输入准考证号');
      return;
    }
    if (!captchaCode.trim()) {
      setError('请输入验证码');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await examApi.ticketPreview(ticketNo.trim(), captchaId, captchaCode.trim());
      setCandidate(data.candidate);
    } catch (err) {
      setError(err.message);
      setCandidate(null);
      setCaptchaKey((k) => k + 1);
      setCaptchaCode('');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setCandidate(null);
    setError('');
    setCaptchaCode('');
    setCaptchaKey((k) => k + 1);
    onClose();
  };

  const handlePrint = () => window.print();

  return (
    <div className="modal-overlay ticket-print-overlay" onClick={handleClose}>
      <div className="modal modal-ticket" onClick={(e) => e.stopPropagation()}>
        <div className="no-print flex-between mb-16">
          <h3>准考证预览</h3>
          <div className="flex gap-16">
            {candidate && (
              <button type="button" className="btn btn-primary btn-sm" onClick={handlePrint}>
                打印准考证
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleClose}>关闭</button>
          </div>
        </div>

        {!candidate && (
          <div className="no-print" style={{ marginBottom: 16 }}>
            <p style={{ fontSize: '13px', color: '#666', marginBottom: 12 }}>
              准考证号：<strong>{ticketNo || '（请先在登录页填写）'}</strong>
            </p>
            {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}
            <CaptchaField
              key={captchaKey}
              onCaptchaIdChange={setCaptchaId}
              value={captchaCode}
              onChange={setCaptchaCode}
              disabled={loading}
            />
            <button className="btn btn-primary mt-16" onClick={handleLoad} disabled={loading}>
              {loading ? '加载中...' : '查看准考证'}
            </button>
          </div>
        )}

        {candidate && (
          <div className="print-area">
            <ExamTicketCard candidate={candidate} />
          </div>
        )}
      </div>
    </div>
  );
}
