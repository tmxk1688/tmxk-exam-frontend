import { useCallback, useEffect, useRef, useState } from 'react';
import { adminApi } from '../api';
import {
  TYPE_OPTIONS,
  TYPE_LABELS,
  formatTypeLabel,
  formatAnswerDisplay,
  defaultQuestionForm,
  hydrateQuestionForm,
  buildQuestionPayload,
  EMPTY_SINGLE_OPTIONS,
  countFillBlanks
} from '../utils/questionTypes';

function QuestionModal({ open, initial, onClose, onSave }) {
  const [form, setForm] = useState(defaultQuestionForm());

  useEffect(() => {
    if (open) setForm(hydrateQuestionForm(initial?.id ? initial : null));
  }, [open, initial]);

  if (!open) return null;

  const updateOption = (idx, text) => {
    const options = [...form.options];
    options[idx] = { ...options[idx], text };
    setForm({ ...form, options });
  };

  const handleTypeChange = (type) => {
    setForm({
      ...defaultQuestionForm(type),
      content: form.content,
      score: form.score
    });
  };

  const handleSave = () => {
    if (!form.content.trim()) return;
    onSave(buildQuestionPayload(form));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <h3>{initial?.id ? '编辑试题' : '在线录题'}</h3>
        <div className="form-group">
          <label className="form-label">题型</label>
          <select className="form-input" value={form.type} onChange={(e) => handleTypeChange(e.target.value)}>
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">题目内容</label>
          <textarea
            className="form-input"
            rows={3}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder={form.type === 'fill' ? '使用 ___ 或（  ）表示填空位置' : ''}
          />
        </div>

        {(form.type === 'single' || form.type === 'multiple') && (
          <>
            <div className="form-group">
              <label className="form-label">选项</label>
              {form.options.map((opt, idx) => (
                <div key={opt.key} className="qb-option-row">
                  <span className="qb-option-key">{opt.key}</span>
                  <input
                    className="form-input"
                    value={opt.text}
                    onChange={(e) => updateOption(idx, e.target.value)}
                    placeholder={`选项 ${opt.key}`}
                  />
                </div>
              ))}
            </div>
            <div className="form-group">
              <label className="form-label">正确答案</label>
              {form.type === 'multiple' ? (
                <input
                  className="form-input"
                  value={form.answer || ''}
                  onChange={(e) => setForm({ ...form, answer: e.target.value })}
                  placeholder="如 A,C,D"
                />
              ) : (
                <select className="form-input" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })}>
                  {form.options.map((o) => (
                    <option key={o.key} value={o.key}>{o.key}</option>
                  ))}
                </select>
              )}
            </div>
          </>
        )}

        {form.type === 'judge' && (
          <div className="form-group">
            <label className="form-label">正确答案</label>
            <select className="form-input" value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })}>
              <option value="true">正确</option>
              <option value="false">错误</option>
            </select>
          </div>
        )}

        {form.type === 'fill' && (
          <div className="form-group">
            <label className="form-label">参考答案（{countFillBlanks(form.content)} 空，用 | 分隔）</label>
            <input
              className="form-input"
              value={form.answer || ''}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              placeholder="答案1|答案2"
            />
          </div>
        )}

        {form.type === 'essay' && (
          <div className="form-group">
            <label className="form-label">参考答案（供阅卷参考）</label>
            <textarea
              className="form-input"
              rows={3}
              value={form.answer || ''}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
            />
          </div>
        )}

        {form.type === 'practical' && (
          <>
            <div className="form-group">
              <label className="form-label">任务要求（每行一条）</label>
              <textarea
                className="form-input"
                rows={4}
                value={form.requirements}
                onChange={(e) => setForm({ ...form, requirements: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">上传说明</label>
              <input
                className="form-input"
                value={form.uploadHint}
                onChange={(e) => setForm({ ...form, uploadHint: e.target.value })}
              />
            </div>
          </>
        )}

        {form.type === 'combo' && (
          <div className="form-group">
            <label className="form-label">子题 JSON（高级）</label>
            <textarea
              className="form-input"
              rows={5}
              value={JSON.stringify(form.subQuestions || [], null, 2)}
              onChange={(e) => {
                try {
                  setForm({ ...form, subQuestions: JSON.parse(e.target.value) });
                } catch { /* ignore while typing */ }
              }}
              placeholder='[{"type":"single","content":"子题1","score":2,"options":[...],"answer":"A"}]'
            />
            <p className="qb-hint">组合题建议使用 AI 录题自动识别，或 Excel 导入。</p>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">分值</label>
          <input
            className="form-input"
            type="number"
            min="0"
            step="0.5"
            value={form.score}
            onChange={(e) => setForm({ ...form, score: e.target.value })}
          />
        </div>
        <div className="flex gap-16 mt-16">
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>取消</button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleSave}>保存</button>
        </div>
      </div>
    </div>
  );
}

function AiImportModal({ open, paperId, token, onClose, onImported, onMessage }) {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState('input');

  useEffect(() => {
    if (open) {
      setText('');
      setPreview([]);
      setErrors([]);
      setStep('input');
    }
  }, [open]);

  if (!open) return null;

  const handleParse = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const data = await adminApi.aiParseQuestions(token, paperId, text);
      setPreview(data.questions || []);
      setErrors(data.errors || []);
      setStep('preview');
      onMessage(data.message);
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    setLoading(true);
    try {
      const data = await adminApi.aiImportQuestions(token, paperId, { questions: preview });
      onMessage(data.message);
      onImported();
      onClose();
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <h3>AI 智能录题</h3>
        <p className="qb-hint">
          直接粘贴题目文本，系统自动识别题型、选项与答案，告别反复修改格式。支持单选、多选、判断、填空、问答、组合、实操。
        </p>
        {step === 'input' ? (
          <>
            <div className="form-group">
              <label className="form-label">题目文本</label>
              <textarea
                className="form-input"
                rows={12}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`【单选题】示例题目（2分）\nA. 选项一\nB. 选项二\nC. 选项三\nD. 选项四\n答案：A\n\n【判断题】地球是圆的\n答案：正确`}
              />
            </div>
            <div className="flex gap-16 mt-16">
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={onClose}>取消</button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={loading} onClick={handleParse}>
                {loading ? '识别中...' : '智能识别'}
              </button>
            </div>
          </>
        ) : (
          <>
            <p style={{ marginBottom: 12 }}>识别到 <strong>{preview.length}</strong> 道题目</p>
            {errors.length > 0 && (
              <div className="alert alert-warning" style={{ textAlign: 'left', marginBottom: 12 }}>
                {errors.slice(0, 3).join('；')}
              </div>
            )}
            <div className="table-wrap" style={{ maxHeight: 280, overflow: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>题型</th>
                    <th>题目</th>
                    <th>分值</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((q, idx) => (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>{formatTypeLabel(q.type)}</td>
                      <td className="qb-q-content">{q.content}</td>
                      <td>{q.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex gap-16 mt-16">
              <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setStep('input')}>返回编辑</button>
              <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={loading || !preview.length} onClick={handleImport}>
                {loading ? '导入中...' : `确认导入 ${preview.length} 题`}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function countByType(questions) {
  const counts = {};
  for (const q of questions || []) {
    counts[q.type] = (counts[q.type] || 0) + 1;
  }
  return counts;
}

function formatTypeStats(counts) {
  return Object.entries(counts)
    .map(([type, n]) => `${TYPE_LABELS[type] || type} ${n}`)
    .join(' / ') || '暂无';
}

export default function QuestionsManagePanel({ token, onMessage }) {
  const [papers, setPapers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [paper, setPaper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [subTab, setSubTab] = useState('questions');
  const [questionModal, setQuestionModal] = useState(null);
  const [aiModal, setAiModal] = useState(false);
  const [paperForm, setPaperForm] = useState(null);
  const [practicalForm, setPracticalForm] = useState(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  const didInitSelect = useRef(false);

  const loadPapers = useCallback(async () => {
    if (!token) return [];
    setLoading(true);
    try {
      const list = await adminApi.getPapers(token);
      setPapers(list);
      if (!didInitSelect.current && list.length > 0) {
        didInitSelect.current = true;
        setSelectedId(list.find((p) => p.isActive)?.id ?? list[0].id);
      }
      return list;
    } catch (err) {
      onMessage(err.message, 'error');
      return [];
    } finally {
      setLoading(false);
    }
  }, [token, onMessage]);

  const loadPaper = useCallback(async (id) => {
    if (!token || !id) return;
    try {
      const data = await adminApi.getPaper(token, id);
      setPaper(data);
      setPaperForm({
        title: data.title,
        subtitle: data.subtitle,
        brandTitle: data.brandTitle || '天马行空创意团队 · 考试云系统',
        bannerTagline: data.bannerTagline || '在线闭卷笔试 · 云端实操归档 · 统一评分',
        positions: (data.positions || []).join('\n'),
        positionAdjustmentText: data.positionAdjustmentText || '',
        durationMinutes: data.durationMinutes,
        rules: (data.rules || []).join('\n'),
        questionMode: data.questionMode || 'fixed',
        randomSingleCount: data.randomSingleCount ?? 15,
        randomJudgeCount: data.randomJudgeCount ?? 5,
        shuffleOptions: !!data.shuffleOptions
      });
      const ps = data.practicalSection || {};
      setPracticalForm({
        title: ps.title || '',
        uploadHint: ps.uploadHint || '',
        task1Title: ps.tasks?.[0]?.title || '',
        task1Req: (ps.tasks?.[0]?.requirements || []).join('\n'),
        task2Title: ps.tasks?.[1]?.title || '',
        task2Req: (ps.tasks?.[1]?.requirements || []).join('\n')
      });
    } catch (err) {
      onMessage(err.message, 'error');
    }
  }, [token, onMessage]);

  useEffect(() => { loadPapers(); }, [loadPapers]);
  useEffect(() => { if (selectedId) loadPaper(selectedId); }, [selectedId, loadPaper]);

  const handleCreate = async () => {
    try {
      const { paper: created } = await adminApi.createPaper(token, {
        title: `新试卷 ${new Date().toLocaleDateString('zh-CN')}`
      });
      onMessage('试卷已创建');
      await loadPapers();
      setSelectedId(created.id);
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const handleSeed = async () => {
    try {
      const { paper: created } = await adminApi.seedDefaultPaper(token);
      onMessage('已导入内置默认试卷');
      await loadPapers();
      setSelectedId(created.id);
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const handleActivate = async () => {
    if (!paper) return;
    if (!window.confirm(`确定将「${paper.title}」设为当前考试用卷？`)) return;
    try {
      await adminApi.activatePaper(token, paper.id);
      onMessage('已设为当前考试用卷');
      await loadPapers();
      await loadPaper(paper.id);
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const handleDuplicate = async () => {
    if (!paper) return;
    try {
      const { paper: dup } = await adminApi.duplicatePaper(token, paper.id);
      onMessage('试卷已复制');
      await loadPapers();
      setSelectedId(dup.id);
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const handleDeletePaper = async () => {
    if (!paper) return;
    if (!window.confirm(`确定删除试卷「${paper.title}」？`)) return;
    try {
      await adminApi.deletePaper(token, paper.id);
      onMessage('试卷已删除');
      setSelectedId(null);
      setPaper(null);
      await loadPapers();
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const buildPracticalSection = () => {
    const base = paper?.practicalSection || {};
    const tasks = base.tasks ? [...base.tasks] : [];
    while (tasks.length < 2) tasks.push({ id: tasks.length + 1, folderKey: tasks.length === 0 ? 'ai_materials' : 'poster_works', maxScore: 30, title: '', requirements: [] });
    tasks[0] = { ...tasks[0], title: practicalForm.task1Title, requirements: practicalForm.task1Req.split('\n').map((s) => s.trim()).filter(Boolean) };
    tasks[1] = { ...tasks[1], title: practicalForm.task2Title, requirements: practicalForm.task2Req.split('\n').map((s) => s.trim()).filter(Boolean) };
    return { ...base, title: practicalForm.title, uploadHint: practicalForm.uploadHint, tasks };
  };

  const handleSavePaper = async () => {
    if (!paper || !paperForm) return;
    setSaving(true);
    try {
      const rules = paperForm.rules.split('\n').map((s) => s.trim()).filter(Boolean);
      const positions = paperForm.positions.split('\n').map((s) => s.trim()).filter(Boolean);
      const { paper: updated } = await adminApi.updatePaper(token, paper.id, {
        title: paperForm.title,
        subtitle: paperForm.subtitle,
        brandTitle: paperForm.brandTitle,
        bannerTagline: paperForm.bannerTagline,
        positions,
        positionAdjustmentText: paperForm.positionAdjustmentText,
        durationMinutes: paperForm.durationMinutes,
        rules,
        questionMode: paperForm.questionMode,
        randomSingleCount: paperForm.randomSingleCount,
        randomJudgeCount: paperForm.randomJudgeCount,
        shuffleOptions: paperForm.shuffleOptions,
        practicalSection: buildPracticalSection()
      });
      setPaper(updated);
      onMessage('试卷信息已保存');
      await loadPapers();
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveQuestion = async (data) => {
    try {
      if (questionModal?.id) {
        await adminApi.updateQuestion(token, paper.id, questionModal.id, data);
        onMessage('试题已更新');
      } else {
        await adminApi.addQuestion(token, paper.id, data);
        onMessage('试题已添加');
      }
      setQuestionModal(null);
      await loadPaper(paper.id);
      await loadPapers();
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const handleDeleteQuestion = async (q) => {
    if (!window.confirm('确定删除该试题？')) return;
    try {
      await adminApi.deleteQuestion(token, paper.id, q.id);
      onMessage('试题已删除');
      await loadPaper(paper.id);
      await loadPapers();
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const handleDownloadTemplate = async () => {
    if (!paper) return;
    try {
      await adminApi.downloadQuestionTemplate(token, paper.id);
    } catch (err) {
      onMessage(err.message, 'error');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !paper) return;
    setImporting(true);
    try {
      const { message } = await adminApi.importQuestions(token, paper.id, file);
      onMessage(message);
      await loadPaper(paper.id);
      await loadPapers();
    } catch (err) {
      onMessage(err.message, 'error');
    } finally {
      setImporting(false);
    }
  };

  const typeCounts = countByType(paper?.questions);
  const singleCount = typeCounts.single || 0;
  const judgeCount = typeCounts.judge || 0;
  const poolStats = paper?.poolStats || { singleTotal: 0, judgeTotal: 0 };

  if (loading && papers.length === 0) {
    return <div className="card empty-state">加载题库...</div>;
  }

  return (
    <div className="qb-layout">
      <div className="card qb-paper-list">
        <div className="section-title">试卷列表</div>
        <div className="qb-paper-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCreate}>新建</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSeed}>导入默认卷</button>
        </div>
        <ul className="qb-paper-items">
          {papers.map((p) => (
            <li key={p.id} className={`qb-paper-item ${selectedId === p.id ? 'active' : ''}`} onClick={() => setSelectedId(p.id)}>
              <div className="qb-paper-item-title">
                {p.isActive && <span className="badge badge-success">启用中</span>}
                {p.title}
              </div>
              <div className="qb-paper-item-meta">{p.questionCount} 题 · 客观 {p.objectiveMax} 分</div>
            </li>
          ))}
        </ul>
      </div>

      <div className="qb-main">
        {!paper ? (
          <div className="card empty-state">请选择或创建试卷</div>
        ) : (
          <>
            <div className="card qb-paper-toolbar">
              <div>
                <h3 className="qb-paper-name">{paper.title}</h3>
                <p className="qb-paper-sub">
                  客观题 {paper.objectiveMax} 分 + 实操 60 分 = 总分 {paper.totalMax} 分
                  {paper.questionMode === 'random' ? ` · 随机抽题（单选池 ${poolStats.singleTotal} / 判断池 ${poolStats.judgeTotal}）` : ''}
                  {paper.shuffleOptions ? ' · 选项打乱' : ''}
                  {paper.isActive ? ' · 当前考试用卷' : ''}
                </p>
              </div>
              <div className="qb-toolbar-actions">
                {!paper.isActive && (
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleActivate}>设为考试用卷</button>
                )}
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleDuplicate}>复制</button>
                {!paper.isActive && (
                  <button type="button" className="btn btn-danger btn-sm" onClick={handleDeletePaper}>删除</button>
                )}
              </div>
            </div>

            <div className="tabs qb-subtabs">
              <button type="button" className={`tab ${subTab === 'meta' ? 'active' : ''}`} onClick={() => setSubTab('meta')}>试卷信息</button>
              <button type="button" className={`tab ${subTab === 'questions' ? 'active' : ''}`} onClick={() => setSubTab('questions')}>客观题库</button>
              <button type="button" className={`tab ${subTab === 'practical' ? 'active' : ''}`} onClick={() => setSubTab('practical')}>实操说明</button>
            </div>

            {subTab === 'meta' && paperForm && (
              <div className="card">
                <p className="qb-hint" style={{ marginBottom: 16 }}>以下信息会显示在考生首页、考前确认与考试页。</p>
                <div className="form-group">
                  <label className="form-label">系统品牌名</label>
                  <input className="form-input" value={paperForm.brandTitle} onChange={(e) => setPaperForm({ ...paperForm, brandTitle: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">试卷名称</label>
                  <input className="form-input" value={paperForm.title} onChange={(e) => setPaperForm({ ...paperForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">副标题</label>
                  <input className="form-input" value={paperForm.subtitle} onChange={(e) => setPaperForm({ ...paperForm, subtitle: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">横幅说明语</label>
                  <input className="form-input" value={paperForm.bannerTagline} onChange={(e) => setPaperForm({ ...paperForm, bannerTagline: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">适用岗位（每行一个）</label>
                  <textarea className="form-input" rows={3} value={paperForm.positions} onChange={(e) => setPaperForm({ ...paperForm, positions: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">考试时长（分钟）</label>
                  <input className="form-input" type="number" min="1" value={paperForm.durationMinutes} onChange={(e) => setPaperForm({ ...paperForm, durationMinutes: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">考试须知（每行一条）</label>
                  <textarea className="form-input" rows={5} value={paperForm.rules} onChange={(e) => setPaperForm({ ...paperForm, rules: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">岗位调剂书正文</label>
                  <textarea className="form-input" rows={8} value={paperForm.positionAdjustmentText} onChange={(e) => setPaperForm({ ...paperForm, positionAdjustmentText: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">出题方式</label>
                  <select className="form-input" value={paperForm.questionMode} onChange={(e) => setPaperForm({ ...paperForm, questionMode: e.target.value })}>
                    <option value="fixed">固定试卷</option>
                    <option value="random">随机抽题</option>
                  </select>
                </div>
                {paperForm.questionMode === 'random' && (
                  <div className="qb-random-settings">
                    <div className="form-group">
                      <label className="form-label">抽取单选题数（共 {singleCount} 题）</label>
                      <input className="form-input" type="number" min="0" max={singleCount} value={paperForm.randomSingleCount} onChange={(e) => setPaperForm({ ...paperForm, randomSingleCount: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">抽取判断题数（共 {judgeCount} 题）</label>
                      <input className="form-input" type="number" min="0" max={judgeCount} value={paperForm.randomJudgeCount} onChange={(e) => setPaperForm({ ...paperForm, randomJudgeCount: e.target.value })} />
                    </div>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label checkbox-label">
                    <input type="checkbox" checked={!!paperForm.shuffleOptions} onChange={(e) => setPaperForm({ ...paperForm, shuffleOptions: e.target.checked })} />
                    <span>单选/多选选项打乱</span>
                  </label>
                </div>
                <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSavePaper}>
                  {saving ? '保存中...' : '保存试卷信息'}
                </button>
              </div>
            )}

            {subTab === 'questions' && (
              <div className="card">
                <div className="qb-import-banner">
                  <strong>7 种题型</strong>：单选、多选、判断、填空、问答、组合、实操 &nbsp;|&nbsp;
                  <strong>4 种录题</strong>：在线录题 · AI 录题 · Excel · Word
                </div>
                <div className="toolbar">
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setQuestionModal({})}>在线录题</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => setAiModal(true)}>AI 录题</button>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadTemplate}>Excel 模板</button>
                  <button type="button" className="btn btn-secondary btn-sm" disabled={importing} onClick={() => fileInputRef.current?.click()}>
                    {importing ? '导入中...' : 'Excel / Word 导入'}
                  </button>
                  <input ref={fileInputRef} type="file" accept=".xlsx,.xls,.csv,.docx" style={{ display: 'none' }} onChange={handleImportFile} />
                  <span style={{ fontSize: 13, color: '#888' }}>
                    共 {paper.questions.length} 题（{formatTypeStats(typeCounts)}），满分 {paper.objectiveMax} 分
                  </span>
                </div>
                <p className="qb-hint" style={{ marginTop: 8 }}>
                  AI 录题可直接粘贴任意格式题目文本，自动识别题型与答案；Excel/Word 批量导入支持全部 7 种题型。
                </p>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>题型</th>
                        <th>题目</th>
                        <th>分值</th>
                        <th>答案</th>
                        <th>操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {paper.questions.map((q, idx) => (
                        <tr key={q.id}>
                          <td>{idx + 1}</td>
                          <td>{formatTypeLabel(q.type)}</td>
                          <td className="qb-q-content">{q.content}</td>
                          <td>{q.score}</td>
                          <td><code>{formatAnswerDisplay(q.type, q.answer)}</code></td>
                          <td>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setQuestionModal(q)}>编辑</button>
                            <button type="button" className="btn btn-danger btn-sm" style={{ marginLeft: 6 }} onClick={() => handleDeleteQuestion(q)}>删除</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {subTab === 'practical' && practicalForm && (
              <div className="card">
                <div className="form-group">
                  <label className="form-label">实操部分标题</label>
                  <input className="form-input" value={practicalForm.title} onChange={(e) => setPracticalForm({ ...practicalForm, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">上传提示</label>
                  <textarea className="form-input" rows={2} value={practicalForm.uploadHint} onChange={(e) => setPracticalForm({ ...practicalForm, uploadHint: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">第1题标题</label>
                  <input className="form-input" value={practicalForm.task1Title} onChange={(e) => setPracticalForm({ ...practicalForm, task1Title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">第1题要求（每行一条）</label>
                  <textarea className="form-input" rows={4} value={practicalForm.task1Req} onChange={(e) => setPracticalForm({ ...practicalForm, task1Req: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">第2题标题</label>
                  <input className="form-input" value={practicalForm.task2Title} onChange={(e) => setPracticalForm({ ...practicalForm, task2Title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">第2题要求（每行一条）</label>
                  <textarea className="form-input" rows={4} value={practicalForm.task2Req} onChange={(e) => setPracticalForm({ ...practicalForm, task2Req: e.target.value })} />
                </div>
                <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSavePaper}>
                  {saving ? '保存中...' : '保存实操说明'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <QuestionModal open={questionModal !== null} initial={questionModal?.id ? questionModal : null} onClose={() => setQuestionModal(null)} onSave={handleSaveQuestion} />
      <AiImportModal
        open={aiModal}
        paperId={paper?.id}
        token={token}
        onClose={() => setAiModal(false)}
        onImported={async () => { await loadPaper(paper.id); await loadPapers(); }}
        onMessage={onMessage}
      />
    </div>
  );
}
