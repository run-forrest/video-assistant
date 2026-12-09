import {
  PLATFORMS,
  taskForPlatform,
  validateTask,
  matchesPlatformUrl,
  blobToDataUrl,
} from './model.js';
import { RUN_KEY } from './storage.js';

const FINAL = new Set(['published', 'error', 'manual_required', 'closed', 'cancelled']);
const CLICK_TYPES = new Set([
  'XHS_CLICK_TARGET',
  'XHS_HOVER_TARGET',
  'XHS_CLICK_COVER_BUTTON',
  'XHS_CLICK_UPLOAD_TAB',
  'XHS_CLICK_CONFIRM_BUTTON',
  'XHS_CLICK_PUBLISH_BUTTON',
  'XHS_CLICK_DIALOG_CONFIRM_BUTTON',
]);

export function isRunFinished(run) {
  return (
    !run ||
    run.cancelled ||
    Object.values(run.tabs).every(
      (state) =>
        !state.submissionUnconfirmed &&
        (FINAL.has(state.status) || (!run.autoPublish && state.status === 'form_filled')),
    )
  );
}

export class Publisher {
  constructor({ chrome, store, automation }) {
    this.chrome = chrome;
    this.store = store;
    this.automation = automation;
    this.queue = Promise.resolve();
    this.starting = null;
    this.materials = new Map();
  }

  async state() {
    return (await this.chrome.storage.session.get(RUN_KEY))[RUN_KEY] || null;
  }

  async write(run) {
    await this.chrome.storage.session.set({ [RUN_KEY]: run });
    this.chrome.runtime.sendMessage({ action: 'RUN_UPDATE', run }).catch(() => {});
    return run;
  }

  mutate(work) {
    const promise = this.queue.then(async () => {
      const run = await this.state();
      const result = await work(run);
      if (run) await this.write(run);
      return result;
    });
    this.queue = promise.catch(() => {});
    return promise;
  }

  replace(run) {
    const promise = this.queue.then(() => this.write(run));
    this.queue = promise.catch(() => {});
    return promise;
  }

  isPanel(sender) {
    return (
      sender.id === this.chrome.runtime.id &&
      !sender.tab &&
      sender.url === this.chrome.runtime.getURL('sidepanel/index.html')
    );
  }

  binding(run, sender, { freshDocument = false, allowUnbound = false } = {}) {
    if (
      !run ||
      run.cancelled ||
      sender.id !== this.chrome.runtime.id ||
      sender.frameId !== 0 ||
      !Number.isInteger(sender.tab?.id)
    )
      return null;
    const pair = Object.entries(run.tabs).find(([, state]) => state.tabId === sender.tab.id);
    if (!pair) return null;
    const [platform, state] = pair;
    if (
      !matchesPlatformUrl(platform, sender.url || sender.tab.url, {
        resultPage: Boolean(state.submittedAt),
      })
    )
      return null;
    if (!freshDocument && state.documentId && state.documentId !== sender.documentId) return null;
    if (!freshDocument && !state.documentId && !allowUnbound) return null;
    return { platform, state };
  }

  log(run, platform, text, level = 'info') {
    run.logs.push({ at: Date.now(), platform, text: String(text).slice(0, 1000), level });
    run.logs = run.logs.slice(-150);
  }

  async available() {
    return !this.starting && isRunFinished(await this.state());
  }

  async start(runId) {
    if (this.starting) throw new Error('正在启动任务，请稍候');
    this.starting = this.startInternal(runId);
    try {
      return await this.starting;
    } finally {
      this.starting = null;
    }
  }

  async startInternal(runId) {
    const previous = await this.state();
    if (previous?.runId === runId && !previous.cancelled) return { status: 'success', runId };
    if (!isRunFinished(previous)) throw new Error('当前发布任务尚未结束，请先核对发布页或停止任务');
    const task = validateTask(await this.store.loadTask(runId));
    if (previous && previous.runId !== runId) await this.store.deleteTask(previous.runId);
    const run = {
      runId,
      startedAt: Date.now(),
      autoPublish: task.autoPublish === true,
      scheduleDatetime: task.schedulePublish ? task.scheduleDatetime : '',
      tabs: {},
      logs: [],
      cancelled: false,
    };
    for (const platform of task.platforms)
      run.tabs[platform] = {
        tabId: null,
        status: 'opening',
        documentId: null,
        title: task.platformContent[platform].title,
      };
    this.log(run, '', '正在打开所选平台的发布页面');
    await this.replace(run);
    for (const platform of task.platforms) {
      const latest = await this.state();
      if (latest?.runId !== runId || latest.cancelled) break;
      try {
        const tab = await this.chrome.tabs.create({
          url: PLATFORMS[platform].uploadUrl,
          active: false,
        });
        const keep = await this.mutate((current) => {
          if (current?.runId !== runId || current.cancelled) return false;
          Object.assign(current.tabs[platform], { tabId: tab.id, status: 'waiting' });
          this.log(current, platform, '发布页已打开，正在等待编辑器');
          return true;
        });
        if (!keep) await this.chrome.tabs.remove(tab.id).catch(() => {});
      } catch (error) {
        await this.mutate((current) => {
          if (current?.runId !== runId || current.cancelled) return;
          current.tabs[platform].status = 'error';
          current.tabs[platform].error = error.message;
          this.log(current, platform, '打开发布页失败：' + error.message, 'error');
        });
      }
    }
    return { status: 'success', runId };
  }

  async getMaterials(task) {
    if (!this.materials.has(task.runId))
      this.materials.set(
        task.runId,
        Promise.all([
          blobToDataUrl(task.videoBlob),
          blobToDataUrl(task.coverBlob),
          blobToDataUrl(task.coverBlobHorizontal),
        ]),
      );
    return this.materials.get(task.runId);
  }

  async ready(message, sender) {
    if (this.starting) await this.starting.catch(() => {});
    const run = await this.state();
    const binding = this.binding(run, sender, { freshDocument: true });
    if (
      !binding ||
      binding.platform !== message.platform ||
      !sender.documentId ||
      FINAL.has(binding.state.status)
    )
      return { status: 'ignored' };
    if (binding.state.documentId === sender.documentId && binding.state.dispatched)
      return { status: 'ignored' };
    if (binding.platform !== 'douyin' && binding.state.status === 'form_filled')
      return { status: 'ignored' };
    const task = await this.store.loadTask(run.runId);
    if (!task) throw new Error('发布素材已清理，请重新选择视频');
    const content = taskForPlatform(task, binding.platform);
    const claimed = await this.mutate((current) => {
      const pair = this.binding(current, sender, { freshDocument: true });
      if (
        current?.runId !== run.runId ||
        !pair ||
        FINAL.has(pair.state.status) ||
        (pair.state.documentId === sender.documentId && pair.state.dispatched)
      )
        return false;
      Object.assign(pair.state, {
        documentId: sender.documentId,
        dispatched: true,
        status: pair.state.submittedAt ? 'submitting' : 'uploading',
      });
      this.log(
        current,
        pair.platform,
        pair.state.submittedAt ? '正在核对抖音投稿结果' : '开始上传并填写本平台文案',
      );
      return true;
    });
    if (!claimed) return { status: 'ignored' };
    if (binding.platform === 'douyin' && binding.state.submittedAt) {
      await this.chrome.tabs.sendMessage(
        sender.tab.id,
        {
          action: 'EXECUTE_DOUYIN_RESULT_CHECK',
          data: {
            title: content.title,
            schedulePublish: content.schedulePublish,
            scheduleDatetime: content.scheduleDatetime,
            submittedAt: binding.state.submittedAt,
          },
        },
        { documentId: sender.documentId },
      );
      return { status: 'acknowledged' };
    }
    // Decode only local material; all selected platforms receive this same video.
    const [video, portrait, landscape] = await this.getMaterials(task);
    const prepared = await this.state();
    if (prepared?.runId !== run.runId || !this.binding(prepared, sender))
      return { status: 'ignored' };
    const currentTab = await this.chrome.tabs.get(sender.tab.id);
    if (!matchesPlatformUrl(binding.platform, currentTab.url)) return { status: 'ignored' };
    if (binding.platform === 'weixin_channels') {
      await this.chrome.tabs.update(sender.tab.id, { active: true }).catch(() => {});
      const result = await this.automation.runWeixinPublishViaScripting(
        sender.tab.id,
        {
          videoBlob: video,
          fileName: content.fileName || 'video.mp4',
          fileType: content.fileType || 'video/mp4',
          coverBlob: portrait,
          coverBlobHorizontal: landscape,
          title: content.title,
          description: content.description,
          tags: content.tags,
          autoPublish: content.autoPublish === true,
          autoCollection: false,
          collectionKeyword: '',
          originalDeclaration: 'ask',
          containsAiContent:
            content.platformOptions?.weixin_channels?.containsAiContent === true,
          productId: content.platformOptions?.weixin_channels?.productId ?? '',
          schedulePublish: content.schedulePublish === true,
          scheduleDatetime: content.scheduleDatetime,
        },
        sender.documentId,
      );
      await this.applyWeixinResult(sender, result);
      return { status: 'acknowledged' };
    }
    let injected = false;
    if (binding.platform === 'xiaohongshu') {
      const result = await this.automation.injectXiaohongshuVideoViaMainWorld(
        sender.tab.id,
        video,
        { fileName: content.fileName, fileType: content.fileType },
        sender.documentId,
      );
      if (!result?.success)
        throw new Error('小红书视频上传启动失败：' + (result?.error || result?.step || '未知错误'));
      injected = true;
    }
    // A closed/replaced document must never receive a late task.
    const latest = await this.state();
    if (latest?.runId !== run.runId || !this.binding(latest, sender)) return { status: 'ignored' };
    await this.chrome.scripting.executeScript({
      target: { tabId: sender.tab.id, documentIds: [sender.documentId] },
      func: (data) => {
        globalThis.__syncPublishBlobData = data;
      },
      args: [
        { videoBlob: injected ? null : video, coverBlob: portrait, coverBlobHorizontal: landscape },
      ],
    });
    await this.chrome.tabs.sendMessage(
      sender.tab.id,
      {
        action: 'EXECUTE_PUBLISH',
        data: {
          fileName: content.fileName,
          fileType: content.fileType,
          title: content.title,
          description: content.description,
          tags: content.tags,
          autoPublish: content.autoPublish === true,
          autoCollection: false,
          collectionKeyword: '',
          schedulePublish: content.schedulePublish === true,
          scheduleDatetime: content.scheduleDatetime,
          platformOptions: content.platformOptions,
          videoInjectedInMainWorld: injected,
        },
      },
      { documentId: sender.documentId },
    );
    return { status: 'acknowledged' };
  }

  async applyWeixinResult(sender, result) {
    await this.mutate((run) => {
      const bound = this.binding(run, sender);
      if (!bound || FINAL.has(bound.state.status)) return;
      const { platform, state } = bound;
      const report = result?.report || {};
      delete state.error;
      if (!result?.success) {
        state.status = 'error';
        state.error = result?.error || '视频号发布失败';
        state.submissionUnconfirmed = result?.submissionUnconfirmed === true;
        this.log(run, platform, '视频号发布失败：' + state.error, 'error');
        return;
      }
      if (report.cover === 'done') this.log(run, platform, '视频号封面设置完成');
      else if (report.cover && report.cover !== 'skip')
        this.log(run, platform, '视频号封面未确认：' + report.cover, 'warning');
      if (result.scheduled) this.log(run, platform, '视频号定时时间已设置');
      if (result.manualRequired && !result.published) {
        const waitingForUser = report.originalDeclaration === 'waiting_for_user';
        state.status = 'manual_required';
        state.error = result.manualReason || '请在视频号页面完成确认';
        state.submissionUnconfirmed = result.publishClicked === true && !waitingForUser;
        this.log(run, platform, state.error, 'warning');
        if (report.scheduleCalendarDiagnostics) {
          const diag = report.scheduleCalendarDiagnostics;
          const shortClass = (value) =>
            String(value || '')
              .split(' ')
              .slice(0, 2)
              .join('.');
          const actions = (diag.actions || [])
            .map((item) => `${item.action}:${item.tag}${item.class ? '.' + shortClass(item.class) : ''}`)
            .join('、');
          const panels = (diag.panels || [])
            .map(
              (item) =>
                `${item.tag}${item.class ? '.' + shortClass(item.class) : ''}${item.visible ? '(可见)' : '(隐藏)'}`,
            )
            .join('、');
          this.log(
            run,
            platform,
            `定时诊断：步骤 ${report.scheduleStep || '未知'}；已尝试 ${actions || '无'}；日历面板 ${panels || '无'}`,
            'warning',
          );
        }
        return;
      }
      if (result.published) {
        state.status = 'published';
        state.submissionUnconfirmed = false;
        this.log(run, platform, '平台已确认发布');
        return;
      }
      if (run.autoPublish) {
        state.status = 'manual_required';
        state.error = result.publishClicked
          ? '已点击发表，但未检测到发布完成信号，请核对视频号作品状态'
          : '未找到“发表”按钮，请在视频号发布页手动提交';
        state.submissionUnconfirmed = result.publishClicked === true;
        this.log(run, platform, state.error, 'warning');
        return;
      }
      state.status = 'form_filled';
      state.submissionUnconfirmed = false;
      this.log(run, platform, '视频号文案已填写，请在发布页检查并手动发布');
    });
  }

  async readyFailed(sender, error) {
    await this.mutate((run) => {
      const bound = this.binding(run, sender);
      if (!bound || FINAL.has(bound.state.status)) return;
      Object.assign(bound.state, {
        status: 'error',
        error: error.message,
        submissionUnconfirmed: Boolean(bound.state.submittedAt),
      });
      this.log(run, bound.platform, error.message, 'error');
    });
  }

  async status(message, sender) {
    return this.mutate((run) => {
      const bound = this.binding(run, sender, {
        allowUnbound: message.platform === 'weixin_channels',
      });
      if (!bound || bound.platform !== message.platform || bound.state.status === 'published')
        return { status: 'ignored' };
      const data = message.data || {};
      if (bound.platform === 'douyin') {
        const matches =
          data.title === bound.state.title &&
          (data.scheduleDatetime || '') === (run.scheduleDatetime || '');
        if (message.status === 'submitting') {
          if (!run.autoPublish || !matches) return { status: 'ignored' };
          bound.state.submittedAt ||= Date.now();
          bound.state.status = 'submitting';
          this.log(run, bound.platform, '已开始提交，正在等待平台确认');
          return { submittedAt: bound.state.submittedAt };
        }
        if (
          message.status === 'published' &&
          (!matches ||
            data.submittedAt !== bound.state.submittedAt ||
            data.confirmed !== true ||
            !['publish_notice', 'work_list'].includes(data.evidence))
        )
          return { status: 'ignored' };
        if (data.submissionRejected === true) {
          if (!matches || data.submittedAt !== bound.state.submittedAt)
            return { status: 'ignored' };
          delete bound.state.submittedAt;
        }
      }
      bound.state.status = message.status;
      bound.state.submissionUnconfirmed = data.submissionUnconfirmed === true;
      if (data.error || data.reason) bound.state.error = data.error || data.reason;
      const labels = {
        uploading: '视频正在上传',
        upload_complete: '视频上传完成',
        cover_done: '封面设置完成',
        form_filled: run.autoPublish
          ? '文案已填写，准备提交'
          : '文案已填写，请在发布页检查并手动发布',
        submitting: '正在提交',
        published: '平台已确认发布',
        error: '发布遇到问题',
        manual_required: '需要在发布页核对',
        login_required: '请先在平台登录',
        schedule_configured: '定时时间已设置',
      };
      this.log(
        run,
        bound.platform,
        [labels[message.status] || message.status, data.reason || data.error || '']
          .filter(Boolean)
          .join('：'),
        ['error', 'manual_required', 'login_required'].includes(message.status)
          ? 'warning'
          : 'info',
      );
      return { status: 'acknowledged' };
    });
  }

  async contentAction(message, sender) {
    const run = await this.state();
    const bound = this.binding(run, sender);
    if (!bound || FINAL.has(bound.state.status)) throw new Error('操作不属于当前发布任务');
    if (message.action === 'UPLOAD_DOUYIN_COVER') {
      if (bound.platform !== 'douyin') throw new Error('平台不匹配');
      for (const image of [message.coverDataUrl, message.coverHorizontalDataUrl])
        if (image && !/^data:image\/(png|jpeg|webp);base64,/.test(image))
          throw new Error('无效封面数据');
      return this.automation.uploadDouyinCoverViaScripting(
        sender.tab.id,
        message.coverDataUrl,
        message.coverHorizontalDataUrl,
        sender.documentId,
      );
    }
    if (bound.platform !== 'xiaohongshu') throw new Error('平台不匹配');
    if (message.action === 'GET_XHS_PUBLISH_BUTTON_STATUS')
      return this.automation.getXiaohongshuPublishButtonStatus(sender.tab.id, sender.documentId);
    if (message.action === 'OPEN_COVER_MODAL')
      return this.automation.openCoverModalViaScripting(sender.tab.id, sender.documentId);
    if (message.action === 'UPLOAD_COVER_IMAGE') {
      if (!/^data:image\/(png|jpeg|webp);base64,/.test(message.coverDataUrl || ''))
        throw new Error('无效封面数据');
      return this.automation.uploadCoverImageViaScripting(
        sender.tab.id,
        message.coverDataUrl,
        sender.documentId,
      );
    }
    if (message.action === 'EXECUTE_MAIN_WORLD_SCRIPT') {
      if (
        !CLICK_TYPES.has(message.scriptType) ||
        (message.targetId && !/^[A-Za-z0-9_-]{1,120}$/.test(message.targetId))
      )
        throw new Error('无效页面操作');
      if (
        !run.autoPublish &&
        (['XHS_CLICK_PUBLISH_BUTTON', 'XHS_CLICK_DIALOG_CONFIRM_BUTTON'].includes(
          message.scriptType,
        ) ||
          message.targetId === 'publish-button')
      )
        throw new Error('人工确认模式不能自动点击发布');
      await this.automation.executeScriptInMainWorld(
        sender.tab.id,
        message.scriptType,
        message.targetId,
        run.autoPublish,
        sender.documentId,
      );
      return { status: 'started' };
    }
    throw new Error('不支持的操作');
  }

  async closed(tabId) {
    await this.mutate((run) => {
      if (!run) return;
      const pair = Object.entries(run.tabs).find(([, state]) => state.tabId === tabId);
      if (!pair) return;
      const [platform, state] = pair;
      if (state.status !== 'published') {
        state.status = 'closed';
        state.submissionUnconfirmed = false;
        this.log(run, platform, '发布页已关闭');
      }
    });
    await this.releaseFinished();
  }

  async releaseFinished() {
    const run = await this.state();
    if (run && isRunFinished(run)) {
      this.materials.delete(run.runId);
      await this.store.deleteTask(run.runId);
    }
  }

  async cancel() {
    const run = await this.mutate((run) => {
      if (!run) return null;
      run.cancelled = true;
      this.log(run, '', '任务已停止，正在关闭本次发布页面');
      for (const state of Object.values(run.tabs))
        if (state.status !== 'published') state.status = 'cancelled';
      return structuredClone(run);
    });
    if (!run) return { status: 'success' };
    for (const [platform, state] of Object.entries(run.tabs)) {
      if (!Number.isInteger(state.tabId)) continue;
      try {
        const tab = await this.chrome.tabs.get(state.tabId);
        if (matchesPlatformUrl(platform, tab.url, { resultPage: true }))
          await this.chrome.tabs.remove(state.tabId);
      } catch {}
    }
    await this.store.deleteTask(run.runId);
    this.materials.delete(run.runId);
    return { status: 'success' };
  }
}
