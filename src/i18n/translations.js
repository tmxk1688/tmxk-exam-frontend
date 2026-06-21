export const translations = {
  zh: {
    'access.fontSize': '字号',
    'access.fontNormal': '标准',
    'access.fontLarge': '大',
    'access.fontXLarge': '特大',
    'access.language': '语言',
    'access.zh': '中文',
    'access.en': 'EN',
    'nav.home': '返回首页',
    'nav.help': '帮助',
    'nav.score': '成绩查询',
    'nav.status': '考试状态',
    'nav.scoreDetail': '成绩详情',
    'help.title': '帮助与常见问题',
    'help.subtitle': '考试系统使用指南',
    'scoreDetail.title': '成绩详情',
    'scoreDetail.subtitle': '分项成绩与评语',
    'scoreDetail.total': '试卷总分',
    'scoreDetail.objective': '第一部分 · 客观题',
    'scoreDetail.practical': '第二部分 · 实操题',
    'scoreDetail.task1': '实操第1题（AI素材）',
    'scoreDetail.task2': '实操第2题（PS海报）',
    'scoreDetail.comment': '评分评语',
    'scoreDetail.pending': '未评分请等待',
    'scoreDetail.formula': '总分 = 客观题 + 实操题（40 + 60 = 100）',
    'scoreDetail.noData': '暂无成绩数据，请先查询成绩',
    'scoreDetail.goQuery': '去查询成绩',
    'scoreDetail.answerReview': '客观题作答回顾',
    'scoreDetail.submittedAt': '交卷时间',
    'scoreDetail.queriedAt': '查询时间',
    'exam.timeLeft': '剩余',
    'exam.alert10': '距离考试结束还有 10 分钟，请检查未答题与标记题。',
    'exam.alert5': '距离考试结束还有 5 分钟，请尽快完成剩余题目。',
    'exam.alert1': '距离考试结束还有 1 分钟，系统将自动交卷，请立即检查！',
    'exam.alertOk': '我知道了',
    'exam.bar10': '剩余不足 10 分钟，请加快答题进度',
    'exam.bar5': '剩余不足 5 分钟，请尽快完成并准备交卷',
    'exam.bar1': '剩余不足 1 分钟，即将自动交卷！'
  },
  en: {
    'access.fontSize': 'Font',
    'access.fontNormal': 'Normal',
    'access.fontLarge': 'Large',
    'access.fontXLarge': 'XL',
    'access.language': 'Lang',
    'access.zh': '中文',
    'access.en': 'EN',
    'nav.home': 'Home',
    'nav.help': 'Help',
    'nav.score': 'Scores',
    'nav.status': 'Status',
    'nav.scoreDetail': 'Score Details',
    'help.title': 'Help & FAQ',
    'help.subtitle': 'Exam system guide',
    'scoreDetail.title': 'Score Details',
    'scoreDetail.subtitle': 'Breakdown & comments',
    'scoreDetail.total': 'Total Score',
    'scoreDetail.objective': 'Part 1 · Objective',
    'scoreDetail.practical': 'Part 2 · Practical',
    'scoreDetail.task1': 'Task 1 (AI Materials)',
    'scoreDetail.task2': 'Task 2 (PS Poster)',
    'scoreDetail.comment': 'Examiner Comment',
    'scoreDetail.pending': 'Pending grading',
    'scoreDetail.formula': 'Total = Objective + Practical (40 + 60 = 100)',
    'scoreDetail.noData': 'No score data. Please query your score first.',
    'scoreDetail.goQuery': 'Query Score',
    'scoreDetail.answerReview': 'Objective Answer Review',
    'scoreDetail.submittedAt': 'Submitted at',
    'scoreDetail.queriedAt': 'Queried at',
    'exam.timeLeft': 'Left',
    'exam.alert10': '10 minutes remaining. Check unanswered and marked questions.',
    'exam.alert5': '5 minutes remaining. Please finish soon.',
    'exam.alert1': '1 minute remaining. Auto-submit imminent!',
    'exam.alertOk': 'Got it',
    'exam.bar10': 'Less than 10 minutes left — speed up',
    'exam.bar5': 'Less than 5 minutes left — prepare to submit',
    'exam.bar1': 'Less than 1 minute left — auto-submit soon!'
  }
};

export const FAQ_ITEMS = {
  zh: [
    {
      q: '如何下载官方考生素材包？',
      a: '在登录页左侧、考前确认页或成绩查询页底部找到「官方考生素材包」，点击对应文件的「下载」按钮，或「打包下载全部」。'
    },
    {
      q: '实操题需要上传几个文件？',
      a: '两个云端文件夹各上传 1 个文件：【考生号-AI素材专用文件夹】和【考生号-海报作品归档文件夹】，确认后点击「确认提交实操作品」。'
    },
    {
      q: '成绩查询显示「未评分请等待」是什么意思？',
      a: '客观题已自动评分，第二部分实操题需等考核结束后由管理员统一评分。评分完成后重新查询即可看到总分（满分100）。'
    },
    {
      q: '如何查看考试进度？',
      a: '登录页点击「考试状态」，输入准考证号与验证码，可查看客观题、实操上传、评分与总分进度。'
    },
    {
      q: '交卷后还能修改实操作品吗？',
      a: '确认提交实操作品后，考核结束前不可修改。评分前如有特殊情况请联系监考员。'
    },
    {
      q: '考试倒计时到了会自动交卷吗？',
      a: '是的。客观题考试时间到后系统自动交卷。剩余 10/5/1 分钟时会有醒目提醒。'
    },
    {
      q: '如何调节字号或切换英文界面？',
      a: '点击页面右下角的「无障碍」按钮，可选择标准/大/特大字号，以及中文/English 界面。'
    }
  ],
  en: [
    {
      q: 'How to download the official material pack?',
      a: 'Find "Official Material Pack" on the login page, confirm page, or score query page. Download individual files or use "Download all as ZIP".'
    },
    {
      q: 'How many files for the practical section?',
      a: 'Upload 1 file to each cloud folder (AI materials & poster works), then click confirm submit.'
    },
    {
      q: 'What does "Pending grading" mean?',
      a: 'Objective score is ready; practical part is graded after the exam. Re-query to see your total (out of 100).'
    },
    {
      q: 'How to check exam progress?',
      a: 'Click "Exam Status" on the login page and verify with your ticket number.'
    },
    {
      q: 'Can I change practical files after submit?',
      a: 'After confirming submission, files are locked until grading. Contact proctor if needed.'
    },
    {
      q: 'Will the exam auto-submit when time runs out?',
      a: 'Yes. Alerts appear at 10, 5, and 1 minute remaining.'
    },
    {
      q: 'How to change font size or language?',
      a: 'Use the "Accessibility" button at the bottom-right of the page.'
    }
  ]
};
