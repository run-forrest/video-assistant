import { Publisher } from './publisher.js';
import * as store from './storage.js';
import * as automation from './platform-automation.js';
import { PLATFORMS } from './model.js';

const publisher = new Publisher({ chrome, store, automation });
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.warn);
publisher
  .state()
  .then((run) => store.pruneExpiredTasks(run?.runId))
  .catch(console.warn);

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id) return;
  const work = async () => {
    if (publisher.isPanel(sender)) {
      switch (message.action) {
        case 'GET_RUN':
          return { run: await publisher.state() };
        case 'CHECK_PUBLISH_AVAILABLE':
          return { status: (await publisher.available()) ? 'available' : 'busy' };
        case 'START_PUBLISH':
          return publisher.start(message.runId);
        case 'CANCEL_PUBLISH':
          return publisher.cancel();
        case 'OPEN_PLATFORM': {
          if (!PLATFORMS[message.platform]) throw new Error('不支持的发布平台');
          await chrome.tabs.create({ url: PLATFORMS[message.platform].uploadUrl, active: true });
          return { status: 'success' };
        }
        default:
          throw new Error('不支持的侧栏操作');
      }
    }
    if (message.action === 'CONTENT_SCRIPT_READY') {
      // Acknowledge promptly: the original adapters register their message
      // handlers immediately after sending READY and can work for minutes.
      publisher
        .ready(message, sender)
        .catch((error) => publisher.readyFailed(sender, error).catch(console.warn));
      return { status: 'acknowledged' };
    }
    if (message.action === 'STATUS_UPDATE') {
      const result = await publisher.status(message, sender);
      // Keep manual-mode material until platform automation has finished all
      // configuration; no background timer clicks or retries are scheduled.
      return result;
    }
    return publisher.contentAction(message, sender);
  };
  work()
    .then(respond)
    .catch((error) => respond({ error: error.message, success: false }));
  return true;
});

chrome.tabs.onRemoved.addListener((tabId) => publisher.closed(tabId).catch(console.warn));
