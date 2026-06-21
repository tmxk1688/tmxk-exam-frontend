export const QUESTION_TYPES = ['single', 'multiple', 'judge', 'fill', 'essay', 'combo', 'practical'];

export const TYPE_LABELS = {
  single: '单选',
  multiple: '多选',
  judge: '判断',
  fill: '填空',
  essay: '问答',
  combo: '组合',
  practical: '实操'
};

export const TYPE_OPTIONS = QUESTION_TYPES.map((value) => ({
  value,
  label: `${TYPE_LABELS[value]}题`
}));

export function formatTypeLabel(type) {
  return TYPE_LABELS[type] || type;
}

export function countFillBlanks(content) {
  const matches = String(content || '').match(/_{2,}|（\s*）|\(\s*\)|【\s*】|\[\s*\]/g);
  return Math.max(1, matches?.length || 1);
}

export function formatAnswerDisplay(type, value) {
  if (value == null || value === '') return '—';
  if (type === 'judge') return value === 'true' ? '√ 正确' : '× 错误';
  if (type === 'multiple') {
    return String(value).split(',').filter(Boolean).join('、');
  }
  if (type === 'fill') {
    try {
      const arr = JSON.parse(value);
      if (Array.isArray(arr)) return arr.join(' | ');
    } catch { /* plain text */ }
  }
  if (type === 'essay') return String(value).slice(0, 80) + (String(value).length > 80 ? '…' : '');
  if (type === 'combo') {
    try {
      const obj = typeof value === 'object' ? value : JSON.parse(value);
      return Object.values(obj).filter(Boolean).join('；') || '—';
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export const EMPTY_SINGLE_OPTIONS = [
  { key: 'A', text: '' },
  { key: 'B', text: '' },
  { key: 'C', text: '' },
  { key: 'D', text: '' }
];

export function defaultQuestionForm(type = 'single') {
  return {
    type,
    content: '',
    options: [...EMPTY_SINGLE_OPTIONS.map((o) => ({ ...o }))],
    answer: type === 'judge' ? 'true' : type === 'multiple' ? '' : 'A',
    score: 2,
    subQuestions: [],
    requirements: '',
    uploadHint: ''
  };
}

export function hydrateQuestionForm(initial) {
  if (!initial) return defaultQuestionForm();
  const options = initial.options;
  const isOptionArray = Array.isArray(options);
  let answer = initial.answer ?? '';
  if (initial.type === 'fill' && typeof answer === 'string' && answer.startsWith('[')) {
    try {
      answer = JSON.parse(answer).join('|');
    } catch { /* keep raw */ }
  }
  return {
    ...initial,
    answer,
    options: isOptionArray && options.length ? options : [...EMPTY_SINGLE_OPTIONS.map((o) => ({ ...o }))],
    subQuestions: options?.subQuestions || initial.subQuestions || [],
    requirements: Array.isArray(options?.requirements)
      ? options.requirements.join('\n')
      : (options?.requirements || initial.requirements || ''),
    uploadHint: options?.uploadHint || initial.uploadHint || ''
  };
}

export function buildQuestionPayload(form) {
  const payload = {
    type: form.type,
    content: form.content.trim(),
    score: Number(form.score) || 2,
    answer: form.answer
  };

  if (form.type === 'single' || form.type === 'multiple') {
    payload.options = form.options.filter((o) => o.text?.trim());
    payload.answer = form.type === 'multiple'
      ? String(form.answer || '').split(/[,，、\s]+/).filter(Boolean).sort().join(',')
      : form.answer;
  } else if (form.type === 'fill') {
    payload.answer = String(form.answer || '').split(/[|；;\n]/).map((s) => s.trim()).filter(Boolean);
  } else if (form.type === 'combo') {
    payload.subQuestions = form.subQuestions;
  } else if (form.type === 'practical') {
    payload.requirements = String(form.requirements || '').split('\n').map((s) => s.trim()).filter(Boolean);
    payload.uploadHint = form.uploadHint?.trim() || '';
  }

  return payload;
}

export function groupQuestionsByType(questions) {
  const groups = [];
  let currentType = null;
  questions.forEach((q, idx) => {
    if (q.type !== currentType) {
      currentType = q.type;
      groups.push({ type: q.type, label: TYPE_LABELS[q.type], start: idx, items: [] });
    }
    groups[groups.length - 1].items.push({ ...q, index: idx });
  });
  return groups;
}
