import { useEffect, useState } from 'react';
import { examApi } from '../api';

export default function AnnouncementBoard({ compact = false, className = '' }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    examApi.getAnnouncements()
      .then(setItems)
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !items.length) return null;

  return (
    <div className={`announcement-board ${compact ? 'compact' : ''} ${className}`.trim()}>
      <div className="announcement-board-head">
        <span className="announcement-board-icon">📢</span>
        <span className="announcement-board-title">考场公告</span>
      </div>
      <div className="announcement-list">
        {items.map((item) => (
          <div key={item.id} className={`announcement-item ${item.pinned ? 'pinned' : ''}`}>
            {item.pinned && <span className="announcement-pin">置顶</span>}
            {item.title && <div className="announcement-item-title">{item.title}</div>}
            <div className="announcement-item-content">{item.content}</div>
            {item.updatedAt && (
              <div className="announcement-item-time">更新于 {item.updatedAt}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
