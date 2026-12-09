import test from 'node:test';
import assert from 'node:assert/strict';
import { Publisher, isRunFinished } from '../extension/publisher.js';
import { createTask, PLATFORMS } from '../extension/model.js';
import { RUN_KEY } from '../extension/storage.js';

function fixture({ autoPublish = false, schedulePublish = false } = {}) {
  const now = Date.now();
  const copy = {
    platformContent: Object.fromEntries(
      Object.keys(PLATFORMS).map((id) => [
        id,
        { enabled: true, title: id.slice(0, 6) + ' title', description: id + ' body', tags: id },
      ]),
    ),
    autoPublish,
    schedulePublish,
    scheduleDatetime: new Date(now + 3 * 3600000).toISOString(),
  };
  const task = createTask(
    copy,
    { videoBlob: new File(['same-video'], 'v.mp4', { type: 'video/mp4' }) },
    now,
  );
  const session = {};
  const tabs = new Map();
  const messages = [];
  const injections = [];
  const calls = [];
  let nextId = 100;
  const chrome = {
    runtime: {
      id: 'extension-id',
      getURL: (path) => 'chrome-extension://extension-id/' + path,
      async sendMessage() {
        return {};
      },
    },
    storage: {
      session: {
        async get(key) {
          return { [key]: structuredClone(session[key]) };
        },
        async set(value) {
          Object.assign(session, structuredClone(value));
        },
      },
    },
    tabs: {
      async create({ url }) {
        const tab = { id: nextId++, url };
        tabs.set(tab.id, tab);
        return tab;
      },
      async get(id) {
        if (!tabs.has(id)) throw Error('missing tab');
        return tabs.get(id);
      },
      async remove(id) {
        tabs.delete(id);
      },
      async update(id, props) {
        const tab = tabs.get(id);
        if (!tab) throw Error('missing tab');
        Object.assign(tab, props);
        return tab;
      },
      async sendMessage(tabId, message, options) {
        messages.push({ tabId, message, options });
        return {};
      },
    },
    scripting: {
      async executeScript(options) {
        injections.push(options);
        return [];
      },
    },
  };
  const tasks = new Map([[task.runId, task]]);
  const store = {
    async loadTask(id) {
      return tasks.get(id);
    },
    async deleteTask(id) {
      tasks.delete(id);
    },
  };
  const automation = {
    async injectXiaohongshuVideoViaMainWorld(...args) {
      calls.push({ kind: 'xhs-upload', args });
      return { success: true };
    },
    async executeScriptInMainWorld(...args) {
      calls.push({ kind: 'xhs-click', args });
    },
    async getXiaohongshuPublishButtonStatus() {
      return { found: true, disabled: false };
    },
    async openCoverModalViaScripting() {
      return { success: true };
    },
    async uploadCoverImageViaScripting() {
      return { success: true };
    },
    async uploadDouyinCoverViaScripting() {
      return { success: true };
    },
    async runWeixinPublishViaScripting(...args) {
      calls.push({ kind: 'wx-publish', args });
      return { success: true, report: { cover: 'skip' } };
    },
  };
  const publisher = new Publisher({ chrome, store, automation });
  const sender = async (platform, documentId = 'document-' + platform) => {
    const run = await publisher.state();
    return {
      id: chrome.runtime.id,
      frameId: 0,
      documentId,
      tab: { id: run.tabs[platform].tabId, url: PLATFORMS[platform].uploadUrl },
      url: PLATFORMS[platform].uploadUrl,
    };
  };
  return {
    publisher,
    chrome,
    task,
    tasks,
    session,
    tabs,
    messages,
    injections,
    calls,
    sender,
    automation,
  };
}

test('end-to-end dispatch and restart preserve independent text payloads', async () => {
  const f = fixture();
  await f.publisher.start(f.task.runId);
  for (const id of f.task.platforms) await f.publisher.ready({ platform: id }, await f.sender(id));
  assert.equal(f.messages.length, 3);
  for (const entry of f.messages) {
    const id = f.task.platforms.find(
      (id) => PLATFORMS[id].uploadUrl === f.tabs.get(entry.tabId).url,
    );
    assert.equal(entry.message.data.title, f.task.platformContent[id].title);
    assert.equal(entry.message.data.description, f.task.platformContent[id].description);
    assert.equal(entry.message.data.tags, f.task.platformContent[id].tags);
    assert.equal(entry.message.data.autoPublish, false);
  }
  const weixin = f.calls.find((call) => call.kind === 'wx-publish');
  assert.equal(weixin.args[1].title, f.task.platformContent.weixin_channels.title);
  assert.equal(weixin.args[1].description, f.task.platformContent.weixin_channels.description);
  assert.equal(f.injections[0].args[0].videoBlob, f.injections[2].args[0].videoBlob);
  assert.equal(
    f.calls.find((c) => c.kind === 'xhs-upload').args[1],
    f.injections[0].args[0].videoBlob,
  );
  const restart = new Publisher({
    chrome: f.chrome,
    store: {
      async loadTask(id) {
        return f.tasks.get(id);
      },
      async deleteTask(id) {
        f.tasks.delete(id);
      },
    },
    automation: f.automation,
  });
  await restart.ready({ platform: 'douyin' }, await f.sender('douyin'));
  assert.equal(f.messages.length, 3, 'same document must not upload twice after worker restart');
});
test('content requests from another tab, origin, frame or extension cannot reach automation', async () => {
  const f = fixture();
  await f.publisher.start(f.task.runId);
  const sender = await f.sender('xiaohongshu');
  for (const bad of [
    { ...sender, id: 'other-extension' },
    { ...sender, frameId: 1 },
    { ...sender, tab: { ...sender.tab, id: 999 } },
    { ...sender, url: 'https://evil.test/publish/publish' },
  ]) {
    assert.equal((await f.publisher.ready({ platform: 'xiaohongshu' }, bad)).status, 'ignored');
  }
  assert.equal(f.injections.length, 0);
  assert.equal(f.calls.length, 0);
});
test('manual mode permits cover setup and blocks all publish bridge commands', async () => {
  const f = fixture();
  await f.publisher.start(f.task.runId);
  const sender = await f.sender('xiaohongshu');
  await f.publisher.ready({ platform: 'xiaohongshu' }, sender);
  for (const scriptType of ['XHS_CLICK_PUBLISH_BUTTON', 'XHS_CLICK_DIALOG_CONFIRM_BUTTON'])
    await assert.rejects(
      () =>
        f.publisher.contentAction(
          { action: 'EXECUTE_MAIN_WORLD_SCRIPT', scriptType, targetId: 'publish-button' },
          sender,
        ),
      /人工确认/,
    );
  await f.publisher.contentAction(
    {
      action: 'EXECUTE_MAIN_WORLD_SCRIPT',
      scriptType: 'XHS_CLICK_COVER_BUTTON',
      targetId: 'cover-button',
    },
    sender,
  );
  assert.equal(f.calls.find((c) => c.kind === 'xhs-click').args[3], false);
});
test('auto mode validates fixed actions and excludes selector injection', async () => {
  const f = fixture({ autoPublish: true });
  await f.publisher.start(f.task.runId);
  const sender = await f.sender('xiaohongshu');
  await f.publisher.ready({ platform: 'xiaohongshu' }, sender);
  await assert.rejects(
    () =>
      f.publisher.contentAction(
        { action: 'EXECUTE_MAIN_WORLD_SCRIPT', scriptType: 'eval', targetId: 'x' },
        sender,
      ),
    /无效/,
  );
  await assert.rejects(
    () =>
      f.publisher.contentAction(
        {
          action: 'EXECUTE_MAIN_WORLD_SCRIPT',
          scriptType: 'XHS_CLICK_TARGET',
          targetId: 'x"] button',
        },
        sender,
      ),
    /无效/,
  );
  await f.publisher.contentAction(
    {
      action: 'EXECUTE_MAIN_WORLD_SCRIPT',
      scriptType: 'XHS_CLICK_PUBLISH_BUTTON',
      targetId: 'publish-button',
    },
    sender,
  );
  assert.equal(f.calls.at(-1).args[3], true);
});
test('Douyin confirmation uses its own title, schedule and submission timestamp', async () => {
  const f = fixture({ autoPublish: true, schedulePublish: true });
  await f.publisher.start(f.task.runId);
  let sender = await f.sender('douyin');
  await f.publisher.ready({ platform: 'douyin' }, sender);
  const data = {
    title: f.task.platformContent.douyin.title,
    scheduleDatetime: f.task.scheduleDatetime,
  };
  const submitted = await f.publisher.status(
    { platform: 'douyin', status: 'submitting', data },
    sender,
  );
  assert.ok(submitted.submittedAt);
  const other = {
    ...data,
    title: f.task.platformContent.xiaohongshu.title,
    submittedAt: submitted.submittedAt,
    confirmed: true,
    evidence: 'work_list',
  };
  assert.equal(
    (await f.publisher.status({ platform: 'douyin', status: 'published', data: other }, sender))
      .status,
    'ignored',
  );
  sender = {
    ...sender,
    documentId: 'douyin-result-document',
    url: PLATFORMS.douyin.origin + '/creator-micro/content/manage',
  };
  await f.publisher.ready({ platform: 'douyin' }, sender);
  const request = f.messages.at(-1);
  assert.equal(request.message.action, 'EXECUTE_DOUYIN_RESULT_CHECK');
  assert.equal(request.message.data.title, data.title);
  assert.equal(request.message.data.scheduleDatetime, data.scheduleDatetime);
  const confirmed = {
    ...data,
    submittedAt: submitted.submittedAt,
    confirmed: true,
    evidence: 'work_list',
  };
  await f.publisher.status({ platform: 'douyin', status: 'published', data: confirmed }, sender);
  assert.equal((await f.publisher.state()).tabs.douyin.status, 'published');
});
test('closing a page and starting a second task cannot accept stale status', async () => {
  const f = fixture();
  await f.publisher.start(f.task.runId);
  const sender = await f.sender('kuaishou');
  await f.publisher.ready({ platform: 'kuaishou' }, sender);
  await f.publisher.cancel();
  await assert.rejects(
    () => f.publisher.contentAction({ action: 'OPEN_COVER_MODAL' }, sender),
    /当前发布任务/,
  );
  assert.equal(f.tabs.size, 0);
  assert.equal(f.tasks.size, 0);
  assert.equal(isRunFinished(await f.publisher.state()), true);
});
test('cancel during XHS upload preparation blocks late publish dispatch', async () => {
  const f = fixture();
  let release;
  let entered;
  const started = new Promise((resolve) => (entered = resolve));
  f.automation.injectXiaohongshuVideoViaMainWorld = async () => {
    entered();
    await new Promise((resolve) => (release = resolve));
    return { success: true };
  };
  await f.publisher.start(f.task.runId);
  const pending = f.publisher.ready({ platform: 'xiaohongshu' }, await f.sender('xiaohongshu'));
  await started;
  await f.publisher.cancel();
  release();
  await pending;
  assert.equal(f.messages.length, 0);
  assert.equal(f.injections.length, 0);
});
test('unconfirmed submission stays busy instead of silently starting a duplicate', async () => {
  const f = fixture({ autoPublish: true });
  await f.publisher.start(f.task.runId);
  for (const id of f.task.platforms) {
    const sender = await f.sender(id);
    await f.publisher.ready({ platform: id }, sender);
    await f.publisher.status(
      {
        platform: id,
        status: 'manual_required',
        data: { submissionUnconfirmed: true, reason: '未确认投稿' },
      },
      sender,
    );
  }
  assert.equal(await f.publisher.available(), false);
  await f.publisher.start(f.task.runId);
  assert.equal(f.tabs.size, 4);
  await assert.rejects(() => f.publisher.start(crypto.randomUUID()), /尚未结束/);
});
test('only the packaged sidepanel has control-role privileges', () => {
  const f = fixture();
  assert.equal(
    f.publisher.isPanel({
      id: 'extension-id',
      url: 'chrome-extension://extension-id/sidepanel/index.html',
    }),
    true,
  );
  assert.equal(
    f.publisher.isPanel({
      id: 'extension-id',
      url: 'chrome-extension://extension-id/sidepanel/index.html',
      tab: { id: 1 },
    }),
    false,
  );
  assert.equal(
    f.publisher.isPanel({
      id: 'other-extension',
      url: 'chrome-extension://extension-id/sidepanel/index.html',
    }),
    false,
  );
});

test('replaying the same start request does not open another four pages', async () => {
  const f = fixture();
  await f.publisher.start(f.task.runId);
  await f.publisher.start(f.task.runId);
  assert.equal(f.tabs.size, 4);
});

test('a later task replaces platform text and rejects the old pages', async () => {
  const f = fixture();
  await f.publisher.start(f.task.runId);
  const oldSender = await f.sender('kuaishou');
  for (const id of f.task.platforms) {
    const sender = await f.sender(id);
    await f.publisher.ready({ platform: id }, sender);
    await f.publisher.status({ platform: id, status: 'form_filled', data: {} }, sender);
  }
  const next = structuredClone(f.task);
  next.runId = crypto.randomUUID();
  next.createdAt = Date.now();
  for (const id of next.platforms) {
    next.platformContent[id].title = '新 ' + id.slice(0, 6);
    next.platformContent[id].description = '新的简介 ' + id;
  }
  f.tasks.set(next.runId, next);
  await f.publisher.start(next.runId);
  assert.equal(
    (await f.publisher.status({ platform: 'kuaishou', status: 'published', data: {} }, oldSender))
      .status,
    'ignored',
  );
  for (const id of next.platforms) {
    assert.equal((await f.publisher.state()).tabs[id].title, next.platformContent[id].title);
    await f.publisher.ready({ platform: id }, await f.sender(id));
  }
  const latest = f.messages.slice(-3);
  for (const item of latest) {
    const id = next.platforms.find((id) => f.tabs.get(item.tabId).url === PLATFORMS[id].uploadUrl);
    assert.equal(item.message.data.description, next.platformContent[id].description);
  }
});
