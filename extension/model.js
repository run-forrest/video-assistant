export const PLATFORMS = Object.freeze({
  kuaishou: {
    name: '快手',
    titleLimit: null,
    descriptionLimit: 1000,
    origin: 'https://cp.kuaishou.com',
    uploadUrl: 'https://cp.kuaishou.com/article/publish/video',
  },
  xiaohongshu: {
    name: '小红书',
    titleLimit: 20,
    descriptionLimit: 1000,
    origin: 'https://creator.xiaohongshu.com',
    uploadUrl: 'https://creator.xiaohongshu.com/publish/publish',
  },
  douyin: {
    name: '抖音',
    titleLimit: 30,
    descriptionLimit: 1000,
    origin: 'https://creator.douyin.com',
    uploadUrl: 'https://creator.douyin.com/creator-micro/content/upload',
  },
  weixin_channels: {
    name: '视频号',
    titleLimit: 16,
    descriptionLimit: 1000,
    origin: 'https://channels.weixin.qq.com',
    uploadUrl: 'https://channels.weixin.qq.com/platform/post/create',
  },
});

export function normalizeTags(value) {
  return [
    ...new Set(
      String(value || '')
        .split(/[,，\n]+/)
        .map((tag) => tag.trim().replace(/^#+/, ''))
        .filter(Boolean),
    ),
  ];
}

export function validateContent(platform, content) {
  const definition = PLATFORMS[platform];
  if (!definition) return ['不支持的发布平台'];
  const title = String(content?.title || '').trim();
  const description = String(content?.description || '').trim();
  const tags = normalizeTags(content?.tags);
  const errors = [];
  if (!title) errors.push('请填写标题');
  if (!description) errors.push('请填写简介');
  if (definition.titleLimit && title.length > definition.titleLimit)
    errors.push(`标题不能超过 ${definition.titleLimit} 个字符`);
  if (/[<>]/.test(tags.join(''))) errors.push('话题中不能包含 < 或 >');
  if (tags.length > (platform === 'kuaishou' ? 4 : 10))
    errors.push(`最多填写 ${platform === 'kuaishou' ? 4 : 10} 个话题`);
  if (tags.some((tag) => tag.length > 20)) errors.push('每个话题不能超过 20 个字符');
  const body =
    platform === 'kuaishou' ? [title, description].filter(Boolean).join('\n') : description;
  const tagText = tags.length ? '\n' + tags.map((tag) => '#' + tag).join(' ') + ' ' : '';
  if ((body + tagText).length > definition.descriptionLimit)
    errors.push(
      platform === 'kuaishou'
        ? '标题、简介与话题合计不能超过 1000 个字符'
        : '简介与话题合计不能超过 1000 个字符',
    );
  return errors;
}

export function validateDraft(draft, hasVideo, now = Date.now()) {
  const errors = {};
  const selected = Object.keys(PLATFORMS).filter((id) => draft.platformContent?.[id]?.enabled);
  if (!hasVideo) errors.video = ['请选择一个非空视频文件'];
  if (!selected.length) errors.platforms = ['至少选择一个发布平台'];
  for (const id of selected) {
    const messages = validateContent(id, draft.platformContent[id]);
    if (messages.length) errors[id] = messages;
  }
  if (draft.schedulePublish) {
    const value = new Date(draft.scheduleDatetime).getTime();
    if (!Number.isFinite(value) || value < now + 120 * 60_000 || value > now + 30 * 86_400_000)
      errors.schedule = ['定时时间须在 2 小时后至 30 天内'];
  }
  return errors;
}

export function createTask(draft, files, now = Date.now()) {
  const errors = validateDraft(draft, Boolean(files.videoBlob?.size), now);
  if (Object.keys(errors).length)
    throw new Error(
      Object.entries(errors)
        .map(([id, values]) => `${PLATFORMS[id]?.name || ''}${values.join('；')}`)
        .join('\n'),
    );
  const platforms = Object.keys(PLATFORMS).filter((id) => draft.platformContent[id]?.enabled);
  return {
    runId: crypto.randomUUID(),
    createdAt: now,
    platforms,
    videoBlob: files.videoBlob,
    fileName: files.videoBlob.name || 'video.mp4',
    fileType: files.videoBlob.type || 'video/mp4',
    coverBlob: files.coverBlob || null,
    coverBlobHorizontal: files.coverBlobHorizontal || null,
    autoPublish: draft.autoPublish === true,
    autoCollection: false,
    collectionKeyword: '',
    schedulePublish: draft.schedulePublish === true,
    scheduleDatetime: draft.schedulePublish ? draft.scheduleDatetime : '',
    platformContent: Object.fromEntries(
      platforms.map((id) => [
        id,
        {
          title: draft.platformContent[id].title.trim(),
          description: draft.platformContent[id].description.trim(),
          tags: normalizeTags(draft.platformContent[id].tags).join(','),
        },
      ]),
    ),
    platformOptions: {
      douyin: { products: [] },
      xiaohongshu: { originalDeclaration: draft.xiaohongshuOriginal === true, productNames: [] },
      weixin_channels: { containsAiContent: false, productId: '' },
    },
  };
}

export function validateTask(task, now = Date.now()) {
  if (!task || typeof task.runId !== 'string' || !/^[a-f0-9-]{36}$/i.test(task.runId))
    throw new Error('无效任务编号');
  if (
    !Array.isArray(task.platforms) ||
    !task.platforms.length ||
    new Set(task.platforms).size !== task.platforms.length ||
    task.platforms.some((id) => !PLATFORMS[id])
  )
    throw new Error('无效发布平台');
  if (!(task.videoBlob instanceof Blob) || !task.videoBlob.size) throw new Error('无效视频文件');
  if (
    !Number.isFinite(task.createdAt) ||
    task.createdAt > now + 60_000 ||
    now - task.createdAt > 86_400_000
  )
    throw new Error('任务已过期，请重新选择视频');
  for (const id of task.platforms) {
    const errors = validateContent(id, task.platformContent?.[id]);
    if (errors.length) throw new Error(`${PLATFORMS[id].name}：${errors.join('；')}`);
  }
  for (const cover of [task.coverBlob, task.coverBlobHorizontal]) {
    if (
      cover &&
      (!(cover instanceof Blob) ||
        !/^image\/(png|jpeg|webp)$/.test(cover.type) ||
        cover.size > 10 * 1024 * 1024)
    )
      throw new Error('封面须为 10 MB 以内的 PNG、JPEG 或 WebP 图片');
  }
  if (task.schedulePublish) {
    const date = new Date(task.scheduleDatetime).getTime();
    if (!Number.isFinite(date) || date < now + 120 * 60_000 || date > now + 30 * 86_400_000)
      throw new Error('定时时间须在 2 小时后至 30 天内');
  }
  return task;
}

export function taskForPlatform(task, platform) {
  if (!PLATFORMS[platform] || !task.platforms?.includes(platform))
    throw new Error('平台不属于当前任务');
  const content = task.platformContent?.[platform];
  const errors = validateContent(platform, content);
  if (errors.length) throw new Error(`${PLATFORMS[platform].name}：${errors.join('；')}`);
  return { ...task, ...content, platforms: [platform] };
}

export function matchesPlatformUrl(platform, url, { resultPage = false } = {}) {
  try {
    const parsed = new URL(url);
    if (parsed.origin !== PLATFORMS[platform]?.origin) return false;
    if (platform === 'douyin')
      return (
        /^\/creator-micro\/content\/(upload|post)(?:\/|$)/.test(parsed.pathname) ||
        (resultPage && /^\/creator-micro\/content\/manage\/?$/.test(parsed.pathname))
      );
    if (platform === 'xiaohongshu') return /^\/publish\//.test(parsed.pathname);
    // 视频号会在登录页、创作页与发布页之间跳转，来源域名已校验，路径不再收紧。
    if (platform === 'weixin_channels') return true;
    return /^\/article\/publish\//.test(parsed.pathname);
  } catch {
    return false;
  }
}

export async function blobToDataUrl(blob) {
  if (!blob) return null;
  if (!(blob instanceof Blob)) throw new Error('无效文件数据');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 32768)
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(binary)}`;
}
