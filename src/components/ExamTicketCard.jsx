export default function ExamTicketCard({ candidate }) {
  if (!candidate) return null;

  const rows = [
    { label: '姓　　名', value: candidate.name },
    { label: '身份证号', value: candidate.idNumber || '—' },
    { label: '报考职位', value: candidate.position || '—' },
    { label: '准考证号', value: candidate.ticketNo },
    { label: '考点名称', value: candidate.examSite || '—' },
    { label: '考　场　号', value: candidate.examRoom || '—' },
    { label: '座　位　号', value: candidate.seatNo || '—' },
    { label: '考试时间', value: candidate.examTime || '—' }
  ];

  const notices = [
    '考生须携带准考证、身份证，按规定时间到达指定考点参加考试。',
    '考试期间须独立作答，禁止携带手机等电子设备进入座位。',
    '开考10分钟后禁止入场，考试期间不得擅自离场。',
    '客观题在线作答，实操题完成后上传至云端归档文件夹。',
    '交卷后不可重复进入，请确认全部题目作答完毕后再提交。'
  ];

  return (
    <div className="exam-ticket">
      <h2 className="exam-ticket-title">2026年天马行空创意团队AIGC专项考准考证</h2>
      <div className="exam-ticket-body">
        <table className="exam-ticket-table">
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.label}>
                <th>{row.label}</th>
                <td>{row.value}</td>
                {i === 0 && (
                  <td className="exam-ticket-photo-cell" rowSpan={rows.length}>
                    {candidate.avatarUrl ? (
                      <img src={candidate.avatarUrl} alt={candidate.name} className="exam-ticket-photo" />
                    ) : (
                      <div className="exam-ticket-photo-placeholder">
                        <span>照片</span>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="exam-ticket-notice">
        <h3>考生须知</h3>
        <ol>
          {notices.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
