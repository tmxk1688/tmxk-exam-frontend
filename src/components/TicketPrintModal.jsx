import { useState, useEffect } from 'react';
import { adminApi } from '../api';
import ExamTicketCard from './ExamTicketCard';

export default function TicketPrintModal({ open, candidateId, token, onClose }) {
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !candidateId) return;
    setLoading(true);
    adminApi.getCandidate(token, candidateId)
      .then(setCandidate)
      .catch(() => setCandidate(null))
      .finally(() => setLoading(false));
  }, [open, candidateId, token]);

  if (!open) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-overlay ticket-print-overlay" onClick={onClose}>
      <div className="modal modal-ticket" onClick={(e) => e.stopPropagation()}>
        <div className="no-print flex-between mb-16">
          <h3>准考证预览</h3>
          <div className="flex gap-16">
            <button type="button" className="btn btn-primary btn-sm" onClick={handlePrint} disabled={!candidate}>
              打印准考证
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>关闭</button>
          </div>
        </div>

        {loading && <p style={{ color: '#999' }}>加载中...</p>}
        {!loading && candidate && (
          <div className="print-area">
            <ExamTicketCard candidate={candidate} />
          </div>
        )}
      </div>
    </div>
  );
}
