const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.psd', '.zip', '.gif', '.webp', '.pdf'];

function getExt(name) {
  const idx = String(name || '').lastIndexOf('.');
  return idx >= 0 ? name.slice(idx).toLowerCase() : '';
}

export function validatePracticalFile(file, options = {}) {
  const { maxMb = 50, existingFiles = [], folderName = '文件夹' } = options;

  if (!file) {
    return { ok: false, error: '请选择要上传的文件' };
  }

  const ext = getExt(file.name);
  if (!ALLOWED_EXT.includes(ext)) {
    return {
      ok: false,
      error: `文件「${file.name}」格式不支持，允许：jpg、png、psd、zip、gif、webp、pdf`
    };
  }

  const maxBytes = maxMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      ok: false,
      error: `文件「${file.name}」过大（${formatSize(file.size)}），单文件上限 ${maxMb}MB`
    };
  }

  if (file.size === 0) {
    return { ok: false, error: `文件「${file.name}」为空，请重新选择` };
  }

  if (existingFiles.length >= 1) {
    return {
      ok: true,
      warn: `${folderName}已有文件「${existingFiles[0].originalName}」，上传后将保留多个文件，建议只保留 1 个`
    };
  }

  return { ok: true };
}

export function validatePracticalFinalize(folders = []) {
  if (!folders.length) {
    return { ok: false, error: '暂无上传文件夹信息' };
  }

  const missing = folders.filter((f) => !f.files || f.files.length === 0);
  if (missing.length > 0) {
    return {
      ok: false,
      error: `请在以下文件夹中各上传 1 个文件：${missing.map((f) => f.folderName).join('、')}`,
      missingFolders: missing.map((f) => f.folderName)
    };
  }

  const multi = folders.filter((f) => f.files.length > 1);
  if (multi.length > 0) {
    return {
      ok: true,
      warn: `${multi.map((f) => f.folderName).join('、')} 中有多个文件，建议每个文件夹只保留 1 个成品文件`
    };
  }

  return { ok: true };
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
