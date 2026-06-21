const API_BASE = import.meta.env.VITE_API_URL || '';

async function request(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const res = await fetch(`${API_BASE}${url}`, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  let data;
  if (contentType.includes('application/json')) {
    data = await res.json();
  } else {
    const text = await res.text();
    if (!res.ok) {
      throw new Error(text.startsWith('<!DOCTYPE') || text.startsWith('<html')
        ? `服务请求失败（${res.status}），请确认后端已启动且地址正确`
        : text.slice(0, 200) || `请求失败（${res.status}）`);
    }
    throw new Error('服务器返回了非 JSON 响应');
  }
  if (!res.ok) {
    const err = new Error(data.error || '请求失败');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const captchaApi = {
  get: () => request('/captcha')
};

export const examApi = {
  getAccess: () => request('/exam/access'),
  getMaterials: () => request('/exam/materials'),
  getAnnouncements: () => request('/exam/announcements'),
  statusOverview: (ticket_no, captchaId, captchaCode) =>
    request('/exam/status-overview', {
      method: 'POST',
      body: JSON.stringify({ ticket_no, captchaId, captchaCode })
    }),
  ticketPreview: (ticket_no, captchaId, captchaCode) =>
    request('/exam/ticket-preview', {
      method: 'POST',
      body: JSON.stringify({ ticket_no, captchaId, captchaCode })
    }),
  scoreQuery: (ticket_no, captchaId, captchaCode) =>
    request('/exam/score-query', {
      method: 'POST',
      body: JSON.stringify({ ticket_no, captchaId, captchaCode })
    }),
  verify: (ticket_no, captchaId, captchaCode) =>
    request('/exam/verify', { method: 'POST', body: JSON.stringify({ ticket_no, captchaId, captchaCode }) }),
  confirm: (token) =>
    request('/exam/confirm', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: '{}' }),
  getProfile: (token) => request('/exam/profile', { headers: { Authorization: `Bearer ${token}` } }),
  getInfo: (token) => request('/exam/info', { headers: { Authorization: `Bearer ${token}` } }),
  save: (token, answers, markedQuestions) =>
    request('/exam/save', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ answers, markedQuestions })
    }),
  logEvent: (token, type) =>
    request('/exam/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ type })
    }),
  submit: (token, answers, extras = {}) =>
    request('/exam/submit', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ answers, ...extras })
    }),
  transcriptQuery: (ticket_no, captchaId, captchaCode) =>
    request('/exam/transcript-query', {
      method: 'POST',
      body: JSON.stringify({ ticket_no, captchaId, captchaCode })
    }),
  downloadTranscriptPdf: async (downloadToken, filename) => {
    const res = await fetch(`${API_BASE}/exam/transcript-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ downloadToken })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'PDF 导出失败');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || '成绩单.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  status: (token) => request('/exam/status', { headers: { Authorization: `Bearer ${token}` } })
};

export const practicalApi = {
  access: (ticket_no, captchaId, captchaCode) =>
    request('/exam/practical/access', {
      method: 'POST',
      body: JSON.stringify({ ticket_no, captchaId, captchaCode })
    }),
  getInfo: (token) =>
    request('/exam/practical/info', { headers: { Authorization: `Bearer ${token}` } }),
  upload: async (token, folderKey, file) => {
    const form = new FormData();
    form.append('folderKey', folderKey);
    form.append('file', file);
    const res = await fetch(`${API_BASE}/exam/practical/upload?folderKey=${encodeURIComponent(folderKey)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    const contentType = res.headers.get('content-type') || '';
    let data;
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      const text = await res.text();
      if (!res.ok) {
        throw new Error(
          text.startsWith('<!DOCTYPE') || text.startsWith('<html')
            ? `上传失败（${res.status}），请确认后端已启动`
            : text.slice(0, 200) || `上传失败（${res.status}）`
        );
      }
      throw new Error('服务器返回了非 JSON 响应');
    }
    if (!res.ok) throw new Error(data.error || '上传失败');
    return data;
  },
  deleteFile: (token, fileId) =>
    request(`/exam/practical/files/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }),
  finalize: (token) =>
    request('/exam/practical/finalize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: '{}'
    }),
  getClosureStatus: (token) =>
    request('/exam/practical/closure/status', { headers: { Authorization: `Bearer ${token}` } }),
  submitClosure: (token, data) =>
    request('/exam/practical/closure/submit', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  getTranscript: (token) =>
    request('/exam/practical/transcript', { headers: { Authorization: `Bearer ${token}` } }),
  downloadTranscriptPdf: async (token, filename) => {
    const res = await fetch(`${API_BASE}/exam/practical/transcript/pdf`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'PDF 导出失败');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || '成绩单.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};

export const adminApi = {
  login: (username, password, captchaId, captchaCode) =>
    request('/admin/login', { method: 'POST', body: JSON.stringify({ username, password, captchaId, captchaCode }) }),
  getCandidates: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/candidates${qs ? '?' + qs : ''}`, { headers: { Authorization: `Bearer ${token}` } });
  },
  addCandidate: (token, data) => request('/admin/candidates', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data) }),
  updateCandidate: (token, id, data) => request(`/admin/candidates/${id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data) }),
  uploadAvatar: async (token, id, file) => {
    const form = new FormData();
    form.append('avatar', file);
    const res = await fetch(`${API_BASE}/admin/candidates/${id}/avatar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '上传失败');
    return data;
  },
  batchImport: (token, candidates) => request('/admin/candidates/batch', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ candidates }) }),
  deleteCandidate: (token, id) => request(`/admin/candidates/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
  clearAll: (token) => request('/admin/candidates', { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
  getStats: (token) => request('/admin/stats', { headers: { Authorization: `Bearer ${token}` } }),
  getPapers: (token) => request('/admin/papers', { headers: { Authorization: `Bearer ${token}` } }),
  getPaper: (token, id) => request(`/admin/papers/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
  createPaper: (token, data) =>
    request('/admin/papers', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data) }),
  updatePaper: (token, id, data) =>
    request(`/admin/papers/${id}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(data) }),
  activatePaper: (token, id) =>
    request(`/admin/papers/${id}/activate`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: '{}' }),
  duplicatePaper: (token, id) =>
    request(`/admin/papers/${id}/duplicate`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: '{}' }),
  seedDefaultPaper: (token) =>
    request('/admin/papers/seed-default', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: '{}' }),
  deletePaper: (token, id) =>
    request(`/admin/papers/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
  addQuestion: (token, paperId, data) =>
    request(`/admin/papers/${paperId}/questions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  updateQuestion: (token, paperId, questionId, data) =>
    request(`/admin/papers/${paperId}/questions/${questionId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  deleteQuestion: (token, paperId, questionId) =>
    request(`/admin/papers/${paperId}/questions/${questionId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }),
  downloadQuestionTemplate: async (token, paperId) => {
    const res = await fetch(`${API_BASE}/admin/papers/${paperId}/questions/template`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || '下载失败');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '试题导入模板.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  importQuestions: async (token, paperId, file) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}/admin/papers/${paperId}/questions/import`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '导入失败');
    return data;
  },
  aiParseQuestions: (token, paperId, text) =>
    request(`/admin/papers/${paperId}/questions/ai-parse`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text })
    }),
  aiImportQuestions: (token, paperId, data) =>
    request(`/admin/papers/${paperId}/questions/ai-import`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  getDashboardOverview: (token) =>
    request('/admin/dashboard/overview', { headers: { Authorization: `Bearer ${token}` } }),
  getComprehensiveScores: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/scores${qs ? '?' + qs : ''}`, { headers: { Authorization: `Bearer ${token}` } });
  },
  exportComprehensiveScores: async (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/admin/scores/export${qs ? '?' + qs : ''}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || '导出失败');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `综合成绩_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  setScoresLock: (token, locked) =>
    request('/admin/scores/lock', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ locked })
    }),
  getCandidate: (token, id) => request(`/admin/candidates/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
  resetExam: (token, id) => request(`/admin/candidates/${id}/reset`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }),
  getRecordDetail: (token, id) => request(`/admin/records/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
  exportRecords: async (token) => {
    const res = await fetch(`${API_BASE}/admin/records/export`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || '导出失败');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AIGC专项考核成绩_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  getRecords: (token) => request('/admin/records', { headers: { Authorization: `Bearer ${token}` } }),
  deleteRecord: (token, id) =>
    request(`/admin/records/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }),
  getFilterOptions: (token) => request('/admin/candidates/filters', { headers: { Authorization: `Bearer ${token}` } }),
  batchAction: (token, data) =>
    request('/admin/candidates/batch-action', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  getSettings: (token) => request('/admin/settings', { headers: { Authorization: `Bearer ${token}` } }),
  getSystemCache: (token, retainLogDays = 90) => {
    const qs = retainLogDays != null ? `?retainLogDays=${encodeURIComponent(retainLogDays)}` : '';
    return request(`/admin/system/cache${qs}`, { headers: { Authorization: `Bearer ${token}` } });
  },
  clearSystemCache: (token, data) =>
    request('/admin/system/cache/clear', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  updateSettings: (token, data) =>
    request('/admin/settings', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  changePassword: (token, data) =>
    request('/admin/change-password', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  getLogs: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/logs${qs ? '?' + qs : ''}`, { headers: { Authorization: `Bearer ${token}` } });
  },
  getLogActions: (token) => request('/admin/logs/actions', { headers: { Authorization: `Bearer ${token}` } }),
  getProctorLive: (token) => request('/admin/proctor/live', { headers: { Authorization: `Bearer ${token}` } }),
  getProctorEvents: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/proctor/events${qs ? '?' + qs : ''}`, { headers: { Authorization: `Bearer ${token}` } });
  },
  exportProctorReport: async (token) => {
    const res = await fetch(`${API_BASE}/admin/proctor/report/export`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || '导出失败');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `监考报告_${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  uploadFile: async (token, file) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}/admin/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '上传失败');
    return data;
  },
  getMaterials: (token) => request('/admin/materials', { headers: { Authorization: `Bearer ${token}` } }),
  uploadMaterials: async (token, files) => {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    const res = await fetch(`${API_BASE}/admin/materials/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '上传失败');
    return data;
  },
  deleteMaterial: (token, name) =>
    request(`/admin/materials/${encodeURIComponent(name)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }),
  getAnnouncements: (token) => request('/admin/announcements', { headers: { Authorization: `Bearer ${token}` } }),
  addAnnouncement: (token, data) =>
    request('/admin/announcements', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  updateAnnouncement: (token, id, data) =>
    request(`/admin/announcements/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  deleteAnnouncement: (token, id) =>
    request(`/admin/announcements/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }),
  getPracticalSubmissions: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/practical/submissions${qs ? '?' + qs : ''}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  getPracticalDetail: (token, id) =>
    request(`/admin/practical/submissions/${id}`, { headers: { Authorization: `Bearer ${token}` } }),
  scorePractical: (token, id, data) =>
    request(`/admin/practical/submissions/${id}/score`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  deletePracticalSubmission: (token, id) =>
    request(`/admin/practical/submissions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    }),
  batchScorePractical: (token, data) =>
    request('/admin/practical/submissions/batch-score', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  getAbnormalCandidates: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/abnormal-candidates${qs ? '?' + qs : ''}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  abnormalAction: (token, data) =>
    request('/admin/abnormal-candidates/action', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    }),
  getTranscripts: (token, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin/transcripts${qs ? '?' + qs : ''}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },
  getTranscript: (token, recordId) =>
    request(`/admin/transcripts/${recordId}`, { headers: { Authorization: `Bearer ${token}` } }),
  downloadTranscriptPdf: async (token, recordId, filename) => {
    const res = await fetch(`${API_BASE}/admin/transcripts/${recordId}/pdf`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'PDF 导出失败');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || '成绩单.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
  downloadPracticalFile: async (token, fileId, filename) => {
    const res = await fetch(`${API_BASE}/admin/practical/files/${fileId}/download`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || '下载失败');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
};

export function storeExamResult(result) {
  sessionStorage.setItem('examResult', JSON.stringify(result));
  if (result?.practicalToken) {
    sessionStorage.setItem('practicalToken', result.practicalToken);
  }
}

export function loadExamResult() {
  const data = sessionStorage.getItem('examResult');
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function storePracticalToken(token) {
  if (token) sessionStorage.setItem('practicalToken', token);
  else sessionStorage.removeItem('practicalToken');
}

export function loadPracticalToken() {
  return sessionStorage.getItem('practicalToken');
}

export function clearPracticalToken() {
  sessionStorage.removeItem('practicalToken');
}
