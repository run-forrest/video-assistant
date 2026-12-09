import { PLATFORMS, validateDraft, createTask, normalizeTags } from '../model.js';
import { DRAFT_KEY, saveTask, deleteTask } from '../storage.js';
import { isRunFinished } from '../publisher.js';

const byId = (id) => document.getElementById(id);
const files = { videoBlob: null, coverBlob: null, coverBlobHorizontal: null };
const fields = {};
const touched = new Set();
const previewUrls = new Map();
let currentRun = null;
let starting = false;
let savingTimer;
const statusLabels = {
  opening: '打开中',
  waiting: '等待编辑器',
  uploading: '上传中',
  upload_complete: '已上传',
  processing: '处理中',
  cover_done: '封面已设置',
  cover_progress: '设置封面',
  form_filled: '待人工确认',
  submitting: '提交中',
  published: '已发布',
  error: '遇到问题',
  manual_required: '请核对',
  cancelled: '已停止',
  closed: '页面已关闭',
  login_required: '等待登录',
  schedule_configured: '定时已设置',
};

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function notice(text, kind = 'error') {
  byId('notice').textContent = text;
  byId('notice').dataset.kind = kind;
  byId('notice').hidden = !text;
}

async function command(message) {
  const response = await chrome.runtime.sendMessage(message);
  if (!response) throw new Error('后台没有响应，请重新加载扩展后重试');
  if (response.error) {
    const error = new Error(response.error);
    error.rejectedByBackground = true;
    throw error;
  }
  return response;
}

function draft() {
  return {
    platformContent: Object.fromEntries(
      Object.entries(fields).map(([id, row]) => [
        id,
        {
          enabled: row.enabled.checked,
          title: row.title.value,
          description: row.description.value,
          tags: row.tags.value,
        },
      ]),
    ),
    autoPublish: document.querySelector('input[name="publish-mode"]:checked').value === 'auto',
    schedulePublish: byId('schedule-toggle').checked,
    scheduleDatetime: byId('schedule-datetime').value,
    xiaohongshuOriginal: byId('xhs-original').checked,
  };
}

function saveDraft() {
  clearTimeout(savingTimer);
  savingTimer = setTimeout(
    () =>
      chrome.storage.local
        .set({ [DRAFT_KEY]: draft() })
        .catch((error) => notice('文案保存失败：' + error.message)),
    300,
  );
}

function update() {
  const value = draft();
  const errors = validateDraft(value, Boolean(files.videoBlob?.size));
  const selected = Object.keys(PLATFORMS).filter((id) => value.platformContent[id].enabled);
  const busy = starting || !isRunFinished(currentRun);
  byId('selected-count').textContent = `已选择 ${selected.length} 个平台`;
  for (const [id, row] of Object.entries(fields)) {
    const content = value.platformContent[id];
    const tags = normalizeTags(content.tags);
    const combinedLength =
      (id === 'kuaishou'
        ? [content.title, content.description].filter(Boolean).join('\n')
        : content.description
      ).length + (tags.length ? '\n' + tags.map((tag) => '#' + tag).join(' ') + ' ' : '').length;
    row.card.classList.toggle('is-disabled', !content.enabled);
    row.fieldset.disabled = !content.enabled || busy;
    row.enabled.disabled = busy;
    row.titleCounter.textContent = PLATFORMS[id].titleLimit
      ? `${content.title.length}/${PLATFORMS[id].titleLimit}`
      : `${content.title.length} 字`;
    row.descriptionCounter.textContent =
      id === 'kuaishou' ? `合计 ${combinedLength}/1000` : `${combinedLength}/1000`;
    row.titleCounter.classList.toggle(
      'is-error',
      Boolean(PLATFORMS[id].titleLimit && content.title.length > PLATFORMS[id].titleLimit),
    );
    row.descriptionCounter.classList.toggle('is-error', combinedLength > 1000);
    row.error.textContent = content.enabled && touched.has(id) ? (errors[id] || []).join('；') : '';
    row.error.hidden = !row.error.textContent;
    row.title.setAttribute(
      'aria-invalid',
      String(
        content.enabled &&
          touched.has(id) &&
          (!content.title.trim() ||
            (PLATFORMS[id].titleLimit && content.title.trim().length > PLATFORMS[id].titleLimit)),
      ),
    );
    row.description.setAttribute(
      'aria-invalid',
      String(
        content.enabled &&
          touched.has(id) &&
          (!content.description.trim() || combinedLength > 1000),
      ),
    );
  }
  byId('schedule-fields').hidden = !value.schedulePublish;
  byId('original-option').hidden = !selected.includes('xiaohongshu');
  for (const id of [
    'video-input',
    'portrait-input',
    'landscape-input',
    'remove-video',
    'remove-portrait',
    'remove-landscape',
    'schedule-toggle',
    'schedule-datetime',
    'xhs-original',
  ])
    byId(id).disabled = busy;
  document.querySelectorAll('input[name="publish-mode"]').forEach((input) => {
    input.disabled = busy;
  });
  byId('publish-button').disabled = busy || Object.keys(errors).length > 0;
  byId('publish-button').replaceChildren(
    document.createTextNode(
      starting
        ? '正在启动…'
        : busy
          ? '任务正在进行…'
          : `${value.autoPublish ? '发布到' : '填写到'} ${selected.length} 个平台`,
    ),
    node('span', '', '↗'),
  );
  byId('stop-button').hidden = isRunFinished(currentRun);
  byId('stop-button').disabled = starting;
  byId('form-status').textContent = busy
    ? '请保持发布页面打开，完成情况会显示在下方。'
    : errors.schedule
      ? errors.schedule[0]
      : Object.keys(errors).length
        ? '选择视频，并填写已选平台的标题与简介。'
        : value.autoPublish
          ? '各平台会各自使用对应文案，完成后自动发布。'
          : '上传和填写完成后，请到各平台页面检查并手动发布。';
}

function descriptionSuffix(tagsValue) {
  const tags = normalizeTags(tagsValue);
  return tags.length ? '\n' + tags.map((tag) => '#' + tag).join(' ') + ' ' : '';
}

function copyDescriptionToAll(sourceId) {
  const text = fields[sourceId].description.value.trim();
  if (!text) {
    notice('本平台简介为空，无法复制到其他渠道', 'info');
    return;
  }
  const truncated = [];
  let copied = 0;
  for (const [id, row] of Object.entries(fields)) {
    if (id === sourceId) continue;
    const prefix =
      id === 'kuaishou' && row.title.value.trim() ? row.title.value.trim() + '\n' : '';
    const suffix = descriptionSuffix(row.tags.value);
    const available = Math.max(
      0,
      PLATFORMS[id].descriptionLimit - prefix.length - suffix.length,
    );
    const value = text.length > available ? text.slice(0, available) : text;
    if (value !== text) truncated.push(PLATFORMS[id].name);
    row.description.value = value;
    touched.add(id);
    copied += 1;
  }
  update();
  saveDraft();
  notice(
    `已复制到其他 ${copied} 个渠道${truncated.length ? `；${truncated.join('、')}按上限截断` : ''}`,
    'info',
  );
}

function makeEditor(id, definition) {
  const card = node('article', 'platform-card');
  card.dataset.platform = id;
  const head = node('div', 'platform-head');
  const icon = node(
    'span',
    'platform-icon',
    id === 'douyin'
      ? '♪'
      : id === 'kuaishou'
        ? '快'
        : id === 'weixin_channels'
          ? '视'
          : '红',
  );
  icon.setAttribute('aria-hidden', 'true');
  const label = node('label', 'platform-select');
  const enabled = node('input');
  enabled.type = 'checkbox';
  enabled.checked = true;
  enabled.id = `${id}-enabled`;
  label.htmlFor = enabled.id;
  label.append(enabled, document.createTextNode(definition.name));
  const login = node('button', '', '打开后台 ↗');
  login.type = 'button';
  login.setAttribute('aria-label', `打开${definition.name}后台`);
  login.addEventListener('click', () =>
    command({ action: 'OPEN_PLATFORM', platform: id }).catch((error) => notice(error.message)),
  );
  head.append(icon, label, login);
  const fieldset = node('fieldset', 'platform-fields');
  const buildField = (key, title, multiline, placeholder) => {
    const group = node('div', 'field-group');
    const fieldLabel = node('label', 'field-label', title);
    fieldLabel.htmlFor = `${id}-${key}`;
    const counter = node('span', 'counter');
    if (key !== 'tags') fieldLabel.append(counter);
    const input = node(multiline ? 'textarea' : 'input');
    if (!multiline) input.type = 'text';
    input.id = `${id}-${key}`;
    input.placeholder = placeholder;
    input.autocomplete = 'off';
    input.addEventListener('input', () => {
      touched.add(id);
      update();
      saveDraft();
    });
    group.append(fieldLabel, input);
    fieldset.append(group);
    return { input, counter, group };
  };
  const title = buildField('title', '标题', false, `${definition.name}的独立标题`);
  const description = buildField(
    'description',
    '简介',
    true,
    `填写${definition.name}的简介，支持换行`,
  );
  const copyButton = node('button', 'copy-all-button', '复制到所有渠道');
  copyButton.type = 'button';
  copyButton.title = `把${definition.name}的简介复制到其他渠道`;
  copyButton.setAttribute('aria-label', copyButton.title);
  copyButton.addEventListener('click', () => copyDescriptionToAll(id));
  const descriptionLabel = description.input.previousElementSibling;
  const labelRow = node('div', 'field-label-row');
  labelRow.append(descriptionLabel, copyButton);
  description.group.insertBefore(labelRow, description.input);
  if (id === 'kuaishou')
    description.group.append(node('p', 'field-hint', '快手会把本平台标题与简介一起填入作品描述。'));
  if (id === 'weixin_channels')
    description.group.append(
      node('p', 'field-hint', '视频号会把话题以 #话题 追加到简介；短标题最多 16 个字符。'),
    );
  const tags = buildField('tags', '话题（选填）', false, '多个话题用逗号分隔');
  const error = node('p', 'field-error');
  error.hidden = true;
  error.id = `${id}-error`;
  error.setAttribute('role', 'status');
  title.input.setAttribute('aria-describedby', error.id);
  description.input.setAttribute('aria-describedby', error.id);
  fieldset.append(error);
  card.append(head, fieldset);
  enabled.addEventListener('change', () => {
    update();
    saveDraft();
  });
  fields[id] = {
    card,
    enabled,
    fieldset,
    title: title.input,
    description: description.input,
    tags: tags.input,
    titleCounter: title.counter,
    descriptionCounter: description.counter,
    error,
  };
  return card;
}

function formatBytes(bytes) {
  return bytes < 1024 * 1024
    ? `${(bytes / 1024).toFixed(1)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function selectVideo(file) {
  if (
    !file ||
    !file.size ||
    (!/^video\//.test(file.type) && !/\.(mp4|mov|webm|mkv|avi)$/i.test(file.name))
  ) {
    notice('请选择一个非空视频文件');
    return;
  }
  files.videoBlob = file;
  byId('video-name').textContent = file.name;
  byId('video-meta').textContent = formatBytes(file.size) + ' · 各平台共用这个视频';
  byId('remove-video').hidden = false;
  notice('');
  update();
}

function selectCover(file, horizontal) {
  if (
    !file ||
    !/^image\/(png|jpeg|webp)$/.test(file.type) ||
    !file.size ||
    file.size > 10 * 1024 * 1024
  ) {
    notice('封面须为 10 MB 以内的 PNG、JPEG 或 WebP 图片');
    return;
  }
  const key = horizontal ? 'coverBlobHorizontal' : 'coverBlob';
  const name = horizontal ? 'landscape' : 'portrait';
  if (previewUrls.has(key)) URL.revokeObjectURL(previewUrls.get(key));
  const url = URL.createObjectURL(file);
  previewUrls.set(key, url);
  files[key] = file;
  byId(`${name}-preview`).src = url;
  byId(`${name}-preview`).hidden = false;
  byId(`remove-${name}`).hidden = false;
  notice('');
  update();
}

function renderRun(run) {
  currentRun = run;
  byId('progress-section').hidden = !run;
  if (!run) {
    update();
    return;
  }
  byId('progress-summary').textContent = isRunFinished(run) ? '任务已结束' : '任务进行中';
  byId('platform-progress').replaceChildren();
  for (const [id, state] of Object.entries(run.tabs)) {
    const row = node('div', 'progress-row');
    const info = node('div', 'progress-info');
    info.append(node('strong', '', PLATFORMS[id].name), node('p', '', state.title));
    if (state.error) info.append(node('p', '', state.error));
    const status = node(
      'span',
      'status-pill',
      state.status === 'form_filled' && run.autoPublish
        ? '准备提交'
        : statusLabels[state.status] || '处理中',
    );
    status.dataset.status = state.status;
    row.append(info, status);
    byId('platform-progress').append(row);
  }
  byId('logs').replaceChildren();
  for (const entry of run.logs || []) {
    const time = new Date(entry.at).toLocaleTimeString('zh-CN', { hour12: false });
    const log = node('li', '', `${time} ${PLATFORMS[entry.platform]?.name || ''} ${entry.text}`);
    log.dataset.level = entry.level;
    byId('logs').append(log);
  }
  update();
}

async function restoreDraft() {
  const saved = (await chrome.storage.local.get(DRAFT_KEY))[DRAFT_KEY];
  if (!saved) return;
  for (const [id, row] of Object.entries(fields)) {
    const value = saved.platformContent?.[id];
    if (!value) continue;
    row.enabled.checked = value.enabled !== false;
    row.title.value = String(value.title || '');
    row.description.value = String(value.description || '');
    row.tags.value = String(value.tags || '');
  }
  document.querySelector(
    `input[name="publish-mode"][value="${saved.autoPublish === true ? 'auto' : 'manual'}"]`,
  ).checked = true;
  byId('schedule-toggle').checked = saved.schedulePublish === true;
  byId('schedule-datetime').value = String(saved.scheduleDatetime || '');
  byId('xhs-original').checked = saved.xiaohongshuOriginal === true;
}

async function start() {
  if (starting || !isRunFinished(currentRun)) return;
  for (const id of Object.keys(fields)) touched.add(id);
  update();
  let task;
  try {
    task = createTask(draft(), files);
    starting = true;
    notice('');
    update();
    const check = await command({ action: 'CHECK_PUBLISH_AVAILABLE' });
    if (check.status !== 'available') throw new Error('已有发布任务进行中，请先查看下方任务状态');
    await saveTask(task);
    const response = await command({ action: 'START_PUBLISH', runId: task.runId });
    if (response.status !== 'success')
      throw new Error('启动状态未确认，请先核对任务记录，避免重复提交');
    renderRun((await command({ action: 'GET_RUN' })).run);
  } catch (error) {
    if (task && error.rejectedByBackground) await deleteTask(task.runId).catch(() => {});
    // A lost response may still have started the task: ask the worker for its
    // authoritative state instead of retrying a non-idempotent publish request.
    try {
      renderRun((await command({ action: 'GET_RUN' })).run);
    } catch {}
    notice(error.message);
  } finally {
    starting = false;
    update();
  }
}

for (const [id, definition] of Object.entries(PLATFORMS))
  byId('platform-editors').append(makeEditor(id, definition));
byId('publish-form').addEventListener('submit', (event) => {
  event.preventDefault();
  start();
});
byId('video-input').addEventListener('change', (event) => selectVideo(event.target.files[0]));
const dropZone = document.querySelector('.upload-zone');
for (const type of ['dragenter', 'dragover'])
  dropZone.addEventListener(type, (event) => {
    event.preventDefault();
    if (!byId('video-input').disabled) dropZone.classList.add('dragover');
  });
for (const type of ['dragleave', 'drop'])
  dropZone.addEventListener(type, (event) => {
    event.preventDefault();
    dropZone.classList.remove('dragover');
    if (type === 'drop' && !byId('video-input').disabled) selectVideo(event.dataTransfer.files[0]);
  });
byId('remove-video').addEventListener('click', () => {
  files.videoBlob = null;
  byId('video-input').value = '';
  byId('video-name').textContent = '点击选择，或拖入一个视频';
  byId('video-meta').textContent = '支持 MP4、MOV、WebM 等视频格式';
  byId('remove-video').hidden = true;
  update();
});
for (const name of ['portrait', 'landscape']) {
  byId(`${name}-input`).addEventListener('change', (event) =>
    selectCover(event.target.files[0], name === 'landscape'),
  );
  byId(`remove-${name}`).addEventListener('click', () => {
    const key = name === 'landscape' ? 'coverBlobHorizontal' : 'coverBlob';
    URL.revokeObjectURL(previewUrls.get(key));
    previewUrls.delete(key);
    files[key] = null;
    byId(`${name}-preview`).removeAttribute('src');
    byId(`${name}-preview`).hidden = true;
    byId(`${name}-input`).value = '';
    byId(`remove-${name}`).hidden = true;
    update();
  });
}
for (const input of document.querySelectorAll(
  'input[name="publish-mode"], #schedule-toggle, #schedule-datetime, #xhs-original',
))
  input.addEventListener('change', () => {
    update();
    saveDraft();
  });
byId('stop-button').addEventListener('click', async () => {
  try {
    await command({ action: 'CANCEL_PUBLISH' });
    renderRun((await command({ action: 'GET_RUN' })).run);
  } catch (error) {
    notice(error.message);
  }
});
chrome.runtime.onMessage.addListener((message, sender) => {
  if (sender.id === chrome.runtime.id && message.action === 'RUN_UPDATE') renderRun(message.run);
});
window.addEventListener('pagehide', () => {
  clearTimeout(savingTimer);
  chrome.storage.local.set({ [DRAFT_KEY]: draft() }).catch(() => {});
  for (const url of previewUrls.values()) URL.revokeObjectURL(url);
});
try {
  await restoreDraft();
  renderRun((await command({ action: 'GET_RUN' })).run);
} catch (error) {
  notice(error.message);
}
update();
