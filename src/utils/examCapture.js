export async function captureExamPageScreenshot(selector = '.exam-page-main') {
  try {
    const el = document.querySelector(selector) || document.getElementById('root');
    if (!el) return null;
    const { default: html2canvas } = await import('html2canvas');
    const canvas = await html2canvas(el, {
      scale: 0.7,
      logging: false,
      useCORS: true,
      backgroundColor: '#ffffff'
    });
    return canvas.toDataURL('image/jpeg', 0.72);
  } catch {
    return null;
  }
}

export async function buildSubmitCaptures(getProctorCaptures) {
  const [examPageScreenshot, proctor] = await Promise.all([
    captureExamPageScreenshot(),
    Promise.resolve(getProctorCaptures?.() || {})
  ]);
  return {
    examPageScreenshot,
    proctorScreen: proctor.proctorScreen || null,
    proctorCamera: proctor.proctorCamera || null
  };
}
