import { useRef } from 'react';
import { Link } from 'react-router-dom';

function formatPrintDate() {
  return new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

const WATERMARK_POSITIONS = [
  { top: '8%', left: '5%' },
  { top: '8%', left: '38%' },
  { top: '8%', left: '71%' },
  { top: '32%', left: '20%' },
  { top: '32%', left: '53%' },
  { top: '56%', left: '5%' },
  { top: '56%', left: '38%' },
  { top: '56%', left: '71%' },
  { top: '80%', left: '20%' },
  { top: '80%', left: '53%' }
];

function ScoreTranscriptView({ transcript, showPrintBtn = true, onExportPdf, exportingPdf = false }) {
  const printRef = useRef(null);

  const handlePrint = () => {
    window.print();
  };

  if (!transcript) return null;

  const siteInfo = [transcript.examSite, transcript.examRoom, transcript.seatNo].filter(Boolean).join(' · ') || '—';
  const examTime = transcript.examTime || transcript.submittedAt || '—';
  const confirmedPosition = transcript.adjustedPosition || transcript.position || '—';
  const watermarkMain = transcript.watermarkText || '天马行空创意团队 · 正式成绩单';
  const watermarkSub = transcript.transcriptNo || transcript.verificationCode || '禁止伪造';

  const scoreRows = [
    {
      subject: '客观基础题',
      max: transcript.objectiveMax,
      score: transcript.objectiveScore ?? '—',
      note: '在线闭卷笔试'
    },
    {
      subject: '实操综合题',
      max: transcript.practicalMax,
      score: transcript.practicalScored ? transcript.practicalScore : '待评',
      note: transcript.practicalScored ? (transcript.practicalComment || '已评分') : '等待阅卷'
    }
  ];

  const evidenceItems = [
    transcript.signatureUrl && { key: 'sig', label: '考生手写签字', url: transcript.signatureUrl },
    transcript.examPageScreenshotUrl && { key: 'exam', label: '考试页面截图', url: transcript.examPageScreenshotUrl },
    ...(transcript.proctorCaptures || []).map((cap, idx) => ({
      key: cap.path || `cap-${idx}`,
      label: cap.label || '考试过程拍摄',
      url: cap.url
    }))
  ].filter(Boolean);

  return (
    <div className="transcript-page">
      {showPrintBtn && (
        <div className="transcript-toolbar no-print">
          <button type="button" className="btn btn-primary btn-sm" onClick={handlePrint}>打印成绩单</button>
          {onExportPdf && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={exportingPdf}
              onClick={onExportPdf}
            >
              {exportingPdf ? '导出中...' : '导出 PDF'}
            </button>
          )}
          <Link to="/" className="btn btn-secondary btn-sm">返回首页</Link>
        </div>
      )}

      <div className="transcript-sheet print-area" ref={printRef}>
        <div className="transcript-doc-frame">
          <div className="transcript-doc-inner">
            <div className="transcript-watermark-layer" aria-hidden="true">
              {WATERMARK_POSITIONS.map((pos, idx) => (
                <div
                  key={idx}
                  className="transcript-watermark-item"
                  style={{ top: pos.top, left: pos.left }}
                >
                  <span>{watermarkMain}</span>
                  <span className="transcript-watermark-sub">{watermarkSub}</span>
                </div>
              ))}
            </div>

            <div className="transcript-doc-content">
              <div className="transcript-doc-id-bar">
                <span>成绩单编号：<strong>{transcript.transcriptNo || '待签发'}</strong></span>
                <span>档案编号：<strong>{transcript.archiveNo || '—'}</strong></span>
                <span>核验码：<strong className="transcript-verify-code">{transcript.verificationCode || '—'}</strong></span>
              </div>

              <header className="transcript-doc-header">
                <p className="transcript-org-name">天马行空创意团队 · 考试云系统</p>
                <h1 className="transcript-doc-title">{transcript.title || '考试成绩单'}</h1>
                <div className="transcript-doc-title-rule" aria-hidden="true" />
                <p className="transcript-exam-name">{transcript.examName}</p>
                {transcript.examSubtitle && (
                  <p className="transcript-sub">{transcript.examSubtitle}</p>
                )}
              </header>

              <div className="transcript-doc-meta">
                <span>准考证号：<strong>{transcript.ticketNo}</strong></span>
                {transcript.transcriptIssuedAt && (
                  <span>签发时间：{transcript.transcriptIssuedAt}</span>
                )}
                <span>打印日期：{formatPrintDate()}</span>
              </div>

              <table className="transcript-formal-table">
                <tbody>
                  <tr>
                    <td rowSpan={4} className="transcript-photo-cell">
                      <div className="transcript-photo-box">
                        {transcript.avatarUrl ? (
                          <img src={transcript.avatarUrl} alt={transcript.name} />
                        ) : (
                          <div className="transcript-avatar-placeholder">{transcript.name?.[0] || '?'}</div>
                        )}
                        <span className="transcript-photo-caption">考生照片</span>
                      </div>
                    </td>
                    <th>姓　　名</th>
                    <td className="transcript-emphasis">{transcript.name}</td>
                    <th>身份证号</th>
                    <td>{transcript.idNumber || '—'}</td>
                  </tr>
                  <tr>
                    <th>报考职位</th>
                    <td>{transcript.position || '—'}</td>
                    <th>确认岗位</th>
                    <td>{confirmedPosition}</td>
                  </tr>
                  <tr>
                    <th>考试时间</th>
                    <td colSpan={3}>{examTime}</td>
                  </tr>
                  <tr>
                    <th>考点信息</th>
                    <td colSpan={3}>{siteInfo}</td>
                  </tr>
                </tbody>
              </table>

              <div className="transcript-section-head">
                <span className="transcript-section-index">壹</span>
                <span>成绩明细</span>
              </div>
              <table className="transcript-score-table">
                <thead>
                  <tr>
                    <th>科目</th>
                    <th>满分</th>
                    <th>得分</th>
                    <th>备注</th>
                  </tr>
                </thead>
                <tbody>
                  {scoreRows.map((row) => (
                    <tr key={row.subject}>
                      <td>{row.subject}</td>
                      <td>{row.max}</td>
                      <td className="transcript-score-num">{row.score}</td>
                      <td>{row.note}</td>
                    </tr>
                  ))}
                </tbody>
                {transcript.practicalScored && (
                  <tfoot>
                    <tr className="transcript-total-row">
                      <td>合　　计</td>
                      <td>{transcript.totalMax}</td>
                      <td className="transcript-score-num transcript-total-score">{transcript.totalScore}</td>
                      <td>—</td>
                    </tr>
                  </tfoot>
                )}
              </table>

              <div className="transcript-section-head">
                <span className="transcript-section-index">贰</span>
                <span>存档信息</span>
              </div>
              <table className="transcript-archive-table">
                <tbody>
                  <tr>
                    <th>档案类别</th>
                    <td colSpan={3}>{transcript.archiveCategory || '考试成绩单及考试过程电子档案'}</td>
                  </tr>
                  <tr>
                    <th>成绩单编号</th>
                    <td><code>{transcript.transcriptNo || '待签发'}</code></td>
                    <th>档案编号</th>
                    <td><code>{transcript.archiveNo || '—'}</code></td>
                  </tr>
                  <tr>
                    <th>核验码</th>
                    <td><code className="transcript-verify-code">{transcript.verificationCode || '—'}</code></td>
                    <th>保管期限</th>
                    <td>{transcript.archiveRetention || '长期保存（不少于10年）'}</td>
                  </tr>
                  <tr>
                    <th>存档路径</th>
                    <td colSpan={3}><code>{transcript.archivePath || '—'}</code></td>
                  </tr>
                  <tr>
                    <th>存档内容</th>
                    <td colSpan={3}>{(transcript.archiveItems || []).join(' · ') || '—'}</td>
                  </tr>
                  <tr>
                    <th>记录编号</th>
                    <td>REC-{String(transcript.recordId).padStart(6, '0')}</td>
                    <th>系统标识</th>
                    <td>TMXK-EXAM-CLOUD</td>
                  </tr>
                </tbody>
              </table>

              {evidenceItems.length > 0 && (
                <>
                  <div className="transcript-section-head">
                    <span className="transcript-section-index">叁</span>
                    <span>考试过程存档</span>
                  </div>
                  <div className="transcript-evidence-grid">
                    {evidenceItems.map((item) => (
                      <div key={item.key} className="transcript-evidence-item">
                        <div className="transcript-evidence-label">{item.label}</div>
                        <img src={item.url} alt={item.label} />
                      </div>
                    ))}
                  </div>
                </>
              )}

              <footer className="transcript-doc-footer">
                <div className="transcript-doc-timeline">
                  <p>交卷时间：{transcript.submittedAt || '—'}</p>
                  {transcript.closureCompletedAt && <p>考后确认：{transcript.closureCompletedAt}</p>}
                  {transcript.scoredAt && <p>评分时间：{transcript.scoredAt}</p>}
                  {transcript.transcriptIssuedAt && <p>成绩单签发：{transcript.transcriptIssuedAt}</p>}
                </div>
                <div className="transcript-seal-area">
                  <div className="transcript-seal-ring">
                    <span>成绩专用章</span>
                  </div>
                </div>
              </footer>

              <p className="transcript-official-note">
                本成绩单由考试系统自动生成，内容与系统存档一致。成绩单编号与核验码可用于真伪核验，打印后请妥善保管，涂改无效。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ScoreTranscriptView;
