import { useState, useEffect } from 'react';

function pad(n) {
  return String(n).padStart(2, '0');
}

export default function ExamCountdown({ openTimestamp, openAt, onReady }) {
  const [left, setLeft] = useState(() => Math.max(0, openTimestamp - Date.now()));

  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(0, openTimestamp - Date.now());
      setLeft(remaining);
      if (remaining <= 0 && onReady) onReady();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [openTimestamp, onReady]);

  const totalSec = Math.ceil(left / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  if (left <= 0) return null;

  return (
    <div className="exam-countdown-box">
      <div className="exam-countdown-title">考试尚未开始</div>
      <div className="exam-countdown-time">
        {h > 0 && <span>{pad(h)}:</span>}
        {pad(m)}:{pad(s)}
      </div>
      <div className="exam-countdown-sub">开放时间：{openAt}</div>
    </div>
  );
}
