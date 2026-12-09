import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
if (process.env.TRI_VIDEO_TEST_MODULES)
  require(resolve(process.env.TRI_VIDEO_TEST_MODULES, 'fake-indexeddb/auto'));
else require('fake-indexeddb/auto');
const { saveTask, loadTask, deleteTask, clearTasks, pruneExpiredTasks } =
  await import('../extension/storage.js');
test('IndexedDB keeps the shared Blob and platform metadata together and removes completed material', async () => {
  await clearTasks();
  const task = {
    runId: 'storage-test',
    videoBlob: new Blob(['same-video'], { type: 'video/mp4' }),
    platformContent: {
      douyin: { title: 'dy', description: 'dy-body' },
      xiaohongshu: { title: 'xhs', description: 'xhs-body' },
      kuaishou: { title: 'ks', description: 'ks-body' },
    },
  };
  await saveTask(task);
  const restored = await loadTask(task.runId);
  assert.equal(await restored.videoBlob.text(), 'same-video');
  assert.deepEqual(restored.platformContent, task.platformContent);
  await deleteTask(task.runId);
  assert.equal(await loadTask(task.runId), undefined);
});
test('orphaned old video material is removed without racing a freshly prepared task', async () => {
  await clearTasks();
  const now = Date.now();
  await saveTask({ runId: 'old', createdAt: now - 2 * 86400000, videoBlob: new Blob(['old']) });
  await saveTask({ runId: 'new', createdAt: now, videoBlob: new Blob(['new']) });
  await saveTask({
    runId: 'active',
    createdAt: now - 2 * 86400000,
    videoBlob: new Blob(['active']),
  });
  await pruneExpiredTasks('active', now);
  assert.equal(await loadTask('old'), undefined);
  assert.ok(await loadTask('new'));
  assert.ok(await loadTask('active'));
  await clearTasks();
});
