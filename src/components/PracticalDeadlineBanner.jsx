import { useEffect, useState } from 'react';

function buildInfo(deadlineInfo) {
  if (!deadlineInfo?.hasDeadline) return null;
  return deadlineInfo;
}

export default function PracticalDeadlineBanner({ deadlineInfo, uploadEnabled = true, className = '' }) {
  const [info, setInfo] = useState(() => buildInfo(deadlineInfo));

  useEffect(() => {
    setInfo(buildInfo(deadlineInfo));
  }, [deadlineInfo]);

  useEffect(() => {
    if (!info?.hasDeadline || info.expired) return undefined;
    const timer = setInterval(() => {
      if (!deadlineInfo?.deadlineTimestamp) return;
      const remainingMs = deadlineInfo.deadlineTimestamp - Date.now();
      setInfo({
        ...deadlineInfo,
        remainingMs: Math.max(0, remainingMs),
        expired: remainingMs <= 0,
        urgent: remainingMs > 0 && remainingMs < 3600000,
        remainingText: remainingMs <= 0 ? '已截止' : deadlineInfo.remainingText
      });
    }, 60000);
    return () => clearInterval(timer);
  }, [deadlineInfo, info?.hasDeadline, info?.expired]);

  if (!info?.hasDeadline) return null;

  let cls = 'alert alert-info';
  if (!uploadEnabled) cls = 'alert alert-warning';
  else if (info.expired) cls = 'alert alert-error';
  else if (info.urgent) cls = 'alert alert-warning deadline-urgent';

  return (
    <div className={`practical-deadline-banner ${cls} ${className}`.trim()} style={{ marginBottom: 16 }}>
      <strong>实操上传截止提醒</strong>
      <p style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.7 }}>
        {info.message}
        {!uploadEnabled && '（当前上传通道已关闭）'}
      </p>
    </div>
  );
}
