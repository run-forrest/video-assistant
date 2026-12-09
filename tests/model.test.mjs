import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTask,
  validateDraft,
  validateTask,
  taskForPlatform,
  blobToDataUrl,
  matchesPlatformUrl,
} from '../extension/model.js';

const now = Date.now();
const draft = () => ({
  platformContent: {
    kuaishou: {
      enabled: true,
      title: '快手专用标题',
      description: '快手简介第一段\n第二段',
      tags: '快手话题',
    },
    xiaohongshu: {
      enabled: true,
      title: '小红书专用标题',
      description: '小红书独立简介',
      tags: '小红书话题',
    },
    douyin: { enabled: true, title: '抖音专用标题', description: '抖音独立简介', tags: '抖音话题' },
  },
  autoPublish: false,
  schedulePublish: false,
  scheduleDatetime: '',
});
const video = () => new File(['local-video'], 'sample.mp4', { type: 'video/mp4' });

test('one video carries distinct text and tags for all three adapters', () => {
  const value = draft();
  const file = video();
  const task = createTask(value, { videoBlob: file }, now);
  for (const id of task.platforms) {
    const data = taskForPlatform(task, id);
    assert.equal(data.title, value.platformContent[id].title);
    assert.equal(data.description, value.platformContent[id].description);
    assert.equal(data.tags, value.platformContent[id].tags);
    assert.equal(data.videoBlob, file);
    assert.deepEqual(data.platforms, [id]);
  }
  assert.equal(task.title, undefined);
  assert.equal(task.description, undefined);
});
test('disabled empty platforms do not block submission or receive a task', () => {
  const value = draft();
  value.platformContent.xiaohongshu = { enabled: false, title: '', description: '' };
  assert.deepEqual(validateDraft(value, true, now), {});
  const task = createTask(value, { videoBlob: video() }, now);
  assert.deepEqual(task.platforms, ['kuaishou', 'douyin']);
  assert.throws(() => taskForPlatform(task, 'xiaohongshu'));
});
test('missing one platform description never falls back to another', () => {
  const value = draft();
  value.platformContent.douyin.description = '';
  assert.ok(validateDraft(value, true, now).douyin);
  assert.throws(() => createTask(value, { videoBlob: video() }, now), /抖音/);
});
test('platform title limits reject oversized input without truncation', () => {
  const value = draft();
  value.platformContent.xiaohongshu.title = '字'.repeat(21);
  assert.throws(() => createTask(value, { videoBlob: video() }, now), /20/);
  value.platformContent.xiaohongshu.title = '字'.repeat(20);
  value.platformContent.douyin.title = '字'.repeat(31);
  assert.throws(() => createTask(value, { videoBlob: video() }, now), /30/);
});
test('Kuaishou validates combined title, body and tags', () => {
  const value = draft();
  value.platformContent.kuaishou.description = '字'.repeat(990);
  assert.ok(validateDraft(value, true, now).kuaishou);
});
test('scheduled task validates the date and keeps per-platform data', () => {
  const value = draft();
  value.schedulePublish = true;
  value.scheduleDatetime = new Date(now + 3 * 3600000).toISOString();
  const task = createTask(value, { videoBlob: video() }, now);
  assert.equal(validateTask(task, now), task);
  value.scheduleDatetime = new Date(now - 3600000).toISOString();
  assert.throws(() => createTask(value, { videoBlob: video() }, now), /2 小时/);
});
test('worker rejects unsupported platforms and invalid local cover payloads', () => {
  const task = createTask(draft(), { videoBlob: video() }, now);
  task.platforms.push('youtube');
  assert.throws(() => validateTask(task, now), /无效发布平台/);
  const coverTask = createTask(
    draft(),
    { videoBlob: video(), coverBlob: new Blob(['<svg/>'], { type: 'image/svg+xml' }) },
    now,
  );
  assert.throws(() => validateTask(coverTask, now), /封面/);
});
test('large local Blob conversion preserves bytes across chunk boundaries', async () => {
  const bytes = Uint8Array.from({ length: 2 * 1024 * 1024 + 13 }, (_, index) => index % 251);
  const result = await blobToDataUrl(new Blob([bytes], { type: 'video/mp4' }));
  assert.ok(result.startsWith('data:video/mp4;base64,'));
  assert.deepEqual(Buffer.from(result.split(',')[1], 'base64'), Buffer.from(bytes));
});
test('URL guards reject deceptive hosts, HTTP and unrelated creator routes', () => {
  assert.equal(
    matchesPlatformUrl('douyin', 'https://creator.douyin.com/creator-micro/content/upload?x=1'),
    true,
  );
  assert.equal(
    matchesPlatformUrl(
      'douyin',
      'https://creator.douyin.com.evil.test/creator-micro/content/upload',
    ),
    false,
  );
  assert.equal(
    matchesPlatformUrl('douyin', 'http://creator.douyin.com/creator-micro/content/upload'),
    false,
  );
  assert.equal(
    matchesPlatformUrl('douyin', 'https://creator.douyin.com/creator-micro/home'),
    false,
  );
  assert.equal(
    matchesPlatformUrl('douyin', 'https://creator.douyin.com/creator-micro/content/manage', {
      resultPage: true,
    }),
    true,
  );
});
