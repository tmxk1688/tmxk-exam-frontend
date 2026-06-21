const PREFERENCES_KEY = 'tmxk_exam_preferences';

const SESSION_KEYS = [
  'examToken',
  'examRecord',
  'examCandidate',
  'examResult',
  'practicalToken',
  'adminToken',
  'adminUser'
];

function estimateBytes(str) {
  if (!str) return 0;
  try {
    return new Blob([str]).size;
  } catch {
    return String(str).length * 2;
  }
}

export function getBrowserCacheStats() {
  let sessionCount = 0;
  let sessionBytes = 0;
  for (const key of SESSION_KEYS) {
    const val = sessionStorage.getItem(key);
    if (val != null) {
      sessionCount += 1;
      sessionBytes += estimateBytes(val);
    }
  }

  let localCount = 0;
  let localBytes = 0;
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (!key || key === PREFERENCES_KEY) continue;
    const val = localStorage.getItem(key);
    localCount += 1;
    localBytes += estimateBytes(key) + estimateBytes(val);
  }

  return {
    session: { count: sessionCount, bytes: sessionBytes },
    local: { count: localCount, bytes: localBytes },
    totalBytes: sessionBytes + localBytes
  };
}

export function formatBrowserBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function clearBrowserCache({ keepPreferences = true, keepAdminSession = false } = {}) {
  const removed = { session: [], local: [] };

  for (const key of SESSION_KEYS) {
    if (keepAdminSession && (key === 'adminToken' || key === 'adminUser')) continue;
    if (sessionStorage.getItem(key) != null) {
      sessionStorage.removeItem(key);
      removed.session.push(key);
    }
  }

  const keysToRemove = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (!key) continue;
    if (keepPreferences && key === PREFERENCES_KEY) continue;
    keysToRemove.push(key);
  }
  keysToRemove.forEach((key) => {
    localStorage.removeItem(key);
    removed.local.push(key);
  });

  return removed;
}
