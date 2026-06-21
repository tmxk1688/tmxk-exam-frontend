import {
  TYPE_LABELS,
  countFillBlanks,
  formatAnswerDisplay
} from '../utils/questionTypes';

function parseFillAnswer(raw) {
  if (Array.isArray(raw)) return raw;
  if (raw == null || raw === '') return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch { /* string */ }
  return [String(raw)];
}

export default function ExamQuestionCard({
  question,
  answer,
  onSelect,
  onFillChange,
  onEssayChange,
  onComboChange,
  onToggleMark,
  marked
}) {
  const q = question;
  const qid = String(q.id);
  const typeLabel = TYPE_LABELS[q.type] || q.type;

  const renderBody = () => {
    if (q.type === 'single') {
      return (
        <div className="options-list">
          {(q.options || []).map((opt) => (
            <div
              key={opt.key}
              className={`option-item ${answer === opt.key ? 'selected' : ''}`}
              onClick={() => onSelect(q.id, opt.key)}
            >
              <span className="option-key">{opt.key}</span>
              <span>{opt.text}</span>
            </div>
          ))}
        </div>
      );
    }

    if (q.type === 'multiple') {
      const selected = new Set(String(answer || '').split(',').filter(Boolean));
      const toggle = (key) => {
        const next = new Set(selected);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        onSelect(q.id, [...next].sort().join(','));
      };
      return (
        <div className="options-list">
          {(q.options || []).map((opt) => (
            <div
              key={opt.key}
              className={`option-item ${selected.has(opt.key) ? 'selected' : ''}`}
              onClick={() => toggle(opt.key)}
            >
              <span className="option-key">{opt.key}</span>
              <span>{opt.text}</span>
            </div>
          ))}
          <p className="keyboard-hint">多选题：点击选项可多选</p>
        </div>
      );
    }

    if (q.type === 'judge') {
      return (
        <div className="judge-options">
          <div
            className={`judge-btn ${answer === 'true' ? 'selected-true' : ''}`}
            onClick={() => onSelect(q.id, 'true')}
          >
            √ 正确
          </div>
          <div
            className={`judge-btn ${answer === 'false' ? 'selected-false' : ''}`}
            onClick={() => onSelect(q.id, 'false')}
          >
            × 错误
          </div>
        </div>
      );
    }

    if (q.type === 'fill') {
      const blankCount = countFillBlanks(q.content);
      const values = parseFillAnswer(answer);
      while (values.length < blankCount) values.push('');
      return (
        <div className="fill-blanks">
          {Array.from({ length: blankCount }).map((_, idx) => (
            <div key={idx} className="fill-blank-row">
              <label className="form-label">空 {idx + 1}</label>
              <input
                className="form-input"
                value={values[idx] || ''}
                onChange={(e) => {
                  const next = [...values];
                  next[idx] = e.target.value;
                  onFillChange(q.id, next);
                }}
                placeholder={`请填写第 ${idx + 1} 空`}
              />
            </div>
          ))}
        </div>
      );
    }

    if (q.type === 'essay') {
      return (
        <textarea
          className="form-input essay-input"
          rows={6}
          value={answer || ''}
          onChange={(e) => onEssayChange(q.id, e.target.value)}
          placeholder="请输入你的答案..."
        />
      );
    }

    if (q.type === 'combo') {
      const subQuestions = q.options?.subQuestions || [];
      const comboAnswers = typeof answer === 'object' && answer ? answer : {};
      return (
        <div className="combo-questions">
          {subQuestions.map((sub, idx) => (
            <div key={idx} className="combo-sub-question">
              <div className="combo-sub-title">
                ({idx + 1}) 【{TYPE_LABELS[sub.type]}】{sub.content}
                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>（{sub.score}分）</span>
              </div>
              {sub.type === 'single' && (
                <div className="options-list">
                  {(sub.options || []).map((opt) => (
                    <div
                      key={opt.key}
                      className={`option-item ${comboAnswers[String(idx)] === opt.key ? 'selected' : ''}`}
                      onClick={() => onComboChange(q.id, idx, opt.key, comboAnswers)}
                    >
                      <span className="option-key">{opt.key}</span>
                      <span>{opt.text}</span>
                    </div>
                  ))}
                </div>
              )}
              {sub.type === 'judge' && (
                <div className="judge-options">
                  <div
                    className={`judge-btn ${comboAnswers[String(idx)] === 'true' ? 'selected-true' : ''}`}
                    onClick={() => onComboChange(q.id, idx, 'true', comboAnswers)}
                  >
                    √ 正确
                  </div>
                  <div
                    className={`judge-btn ${comboAnswers[String(idx)] === 'false' ? 'selected-false' : ''}`}
                    onClick={() => onComboChange(q.id, idx, 'false', comboAnswers)}
                  >
                    × 错误
                  </div>
                </div>
              )}
              {(sub.type === 'fill' || sub.type === 'essay') && (
                <input
                  className="form-input"
                  value={comboAnswers[String(idx)] || ''}
                  onChange={(e) => onComboChange(q.id, idx, e.target.value, comboAnswers)}
                  placeholder="请输入答案"
                />
              )}
            </div>
          ))}
        </div>
      );
    }

    if (q.type === 'practical') {
      const requirements = q.options?.requirements || [];
      return (
        <div className="practical-question-info">
          {requirements.length > 0 && (
            <ul className="practical-req-list">
              {requirements.map((req, idx) => (
                <li key={idx}>{req}</li>
              ))}
            </ul>
          )}
          {q.options?.uploadHint && (
            <p className="qb-hint">{q.options.uploadHint}</p>
          )}
          <p className="qb-hint">此题为实操说明题，客观题交卷后请进入「云端实操工作台」上传作品。</p>
        </div>
      );
    }

    return null;
  };

  const isAnswered = () => {
    if (answer == null || answer === '') return false;
    if (q.type === 'fill' && Array.isArray(answer)) return answer.some((v) => String(v).trim());
    if (q.type === 'combo' && typeof answer === 'object') return Object.keys(answer).length > 0;
    return true;
  };

  return (
    <div className="question-card exam-no-copy" id={`q-${q.id}`} onCopy={(e) => e.preventDefault()}>
      <div className="question-content">
        <span className="question-num">{question.index + 1}</span>
        【{typeLabel}题】{q.content}
        <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>（{q.score}分）</span>
      </div>

      {renderBody()}

      <div className="question-actions">
        <button
          type="button"
          className={`btn btn-sm ${marked ? 'btn-warning' : 'btn-secondary'}`}
          onClick={() => onToggleMark(q.id)}
        >
          {marked ? '取消标记' : '标记此题'}
        </button>
        {q.type === 'single' && (
          <span className="keyboard-hint">快捷键：A / B / C / D</span>
        )}
        {isAnswered() && q.type === 'essay' && (
          <span className="keyboard-hint">问答题需人工阅卷</span>
        )}
      </div>
    </div>
  );
}

export { formatAnswerDisplay };
