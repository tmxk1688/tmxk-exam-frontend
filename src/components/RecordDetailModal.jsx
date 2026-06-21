import { useState, useEffect } from 'react';
import { adminApi } from '../api';
import { formatTypeLabel, formatAnswerDisplay } from '../utils/questionTypes';

function formatAnswer(type, value) {
  if (value == null || value === '') return '未作答';
  return formatAnswerDisplay(type, value);
}

function formatCorrect(type, value) {
  return formatAnswerDisplay(type, value);
}

export default function RecordDetailModal({ open, recordId, token, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !recordId) return;
    setLoading(true);
    setError('');
    adminApi.getRecordDetail(token, recordId)
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [open, recordId, token]);

  if (!open) return null;

  const record = data?.record;
  const analysis = data?.analysis;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex-between mb-16">
          <h3>成绩详情 · 答卷查看</h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>关闭</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {loading && <p style={{ color: '#999' }}>加载中...</p>}

        {record && analysis && (
          <>
            <div className="detail-summary">
              <div><strong>{record.name}</strong> · {record.ticketNo}</div>
              <div>客观题得分：<strong style={{ color: 'var(--primary)' }}>{record.objectiveScore}</strong> / {analysis.maxScore} 分</div>
              <div style={{ fontSize: '13px', color: '#666' }}>
                交卷时间：{record.submittedAt || '—'}
                {record.durationSeconds ? ` · 用时 ${Math.floor(record.durationSeconds / 60)} 分钟` : ''}
              </div>
            </div>

            <div className="table-wrap mt-16">
              <table>
                <thead>
                  <tr>
                    <th>题号</th>
                    <th>题型</th>
                    <th>题目</th>
                    <th>考生答案</th>
                    <th>正确答案</th>
                    <th>得分</th>
                  </tr>
                </thead>
                <tbody>
                  {analysis.details.map((d, idx) => (
                    <tr key={d.questionId} className={d.correct ? 'row-correct' : 'row-wrong'}>
                      <td>{idx + 1}</td>
                      <td>{formatTypeLabel(d.type)}</td>
                      <td className="td-content">{d.content}</td>
                      <td>{formatAnswer(d.type, d.userAnswer)}</td>
                      <td>{formatCorrect(d.type, d.correctAnswer)}</td>
                      <td>
                        <span className={d.correct ? 'badge badge-submitted' : 'badge badge-pending'}>
                          {d.score}/{d.maxScore}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
