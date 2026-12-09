import { loadTask } from '../extension/storage.js';
import { isRunFinished } from '../extension/publisher.js';
const listeners = new Set();
let run = null;
const local = {
  async get(key) {
    return { [key]: JSON.parse(localStorage.getItem('preview:' + key) || 'null') };
  },
  async set(values) {
    for (const [key, value] of Object.entries(values))
      localStorage.setItem('preview:' + key, JSON.stringify(value));
  },
};
function emit() {
  for (const listener of listeners)
    listener({ action: 'RUN_UPDATE', run: structuredClone(run) }, { id: 'preview-extension' });
}
globalThis.chrome = {
  storage: { local },
  runtime: {
    id: 'preview-extension',
    getURL(path) {
      return location.origin + '/extension/' + path;
    },
    onMessage: {
      addListener(listener) {
        listeners.add(listener);
      },
    },
    async sendMessage(message) {
      if (message.action === 'GET_RUN') return { run };
      if (message.action === 'CHECK_PUBLISH_AVAILABLE')
        return { status: isRunFinished(run) ? 'available' : 'busy' };
      if (message.action === 'OPEN_PLATFORM') return { status: 'success' };
      if (message.action === 'CANCEL_PUBLISH') {
        run.cancelled = true;
        Object.values(run.tabs).forEach((state) => {
          state.status = 'cancelled';
        });
        emit();
        return { status: 'success' };
      }
      if (message.action === 'START_PUBLISH') {
        const task = await loadTask(message.runId);
        run = {
          runId: task.runId,
          autoPublish: task.autoPublish,
          tabs: Object.fromEntries(
            task.platforms.map((id, index) => [
              id,
              { tabId: index + 1, title: task.platformContent[id].title, status: 'uploading' },
            ]),
          ),
          logs: [{ at: Date.now(), text: '预览中正在模拟上传和填写。', platform: '' }],
        };
        emit();
        setTimeout(() => {
          if (run.cancelled) return;
          Object.values(run.tabs).forEach((state) => {
            state.status = 'form_filled';
          });
          emit();
        }, 750);
        if (task.autoPublish)
          setTimeout(() => {
            if (run.cancelled) return;
            Object.values(run.tabs).forEach((state) => {
              state.status = 'published';
            });
            emit();
          }, 1400);
        return { status: 'success' };
      }
      throw Error('Unknown preview action');
    },
  },
};
await import('../extension/sidepanel/app.js');
