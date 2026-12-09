// The real form automation runs as a fixed MAIN-world function from platform-automation.js.
(() => {
  let readySent = false;
  let loginReported = false;
  function send(action, payload = {}) {
    chrome.runtime
      .sendMessage({ action, platform: 'weixin_channels', ...payload })
      .catch(() => {});
  }
  function probe() {
    if (readySent) return;
    if (location.pathname.includes('/post/create')) {
      readySent = true;
      return void send('CONTENT_SCRIPT_READY');
    }
    if (loginReported) return;
    const text = document.body?.innerText || '';
    if (/扫码登录|请使用微信扫码|登录视频号助手/.test(text)) {
      loginReported = true;
      send('STATUS_UPDATE', {
        status: 'login_required',
        data: { reason: '请先扫码登录微信视频号助手' },
      });
    }
  }
  probe();
  const observer = new MutationObserver(probe);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  const timer = setInterval(probe, 500);
  setTimeout(() => {
    (clearInterval(timer),
      observer.disconnect(),
      readySent ||
        send('STATUS_UPDATE', {
          status: 'manual_required',
          data: { reason: '未进入视频号发表页面，请检查登录状态和页面地址' },
        }));
  }, 60000);
})();
