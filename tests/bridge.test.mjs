import test from 'node:test';
import assert from 'node:assert/strict';
import { executeScriptInMainWorld } from '../extension/platform-automation.js';

test('the actual MAIN helper blocks a generic publish target in manual mode', async () => {
  let clicked = 0;
  const button = {
    tagName: 'BUTTON',
    textContent: '发布',
    isConnected: true,
    removeAttribute() {},
    closest() {
      return null;
    },
    focus() {},
    scrollIntoView() {},
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 100, height: 40 };
    },
    dispatchEvent() {},
    click() {
      clicked++;
    },
  };
  const old = {
    chrome: globalThis.chrome,
    document: globalThis.document,
    window: globalThis.window,
  };
  globalThis.document = {
    querySelector() {
      return button;
    },
  };
  globalThis.window = { screenX: 0, screenY: 0 };
  let target;
  globalThis.chrome = {
    scripting: {
      async executeScript(options) {
        target = options.target;
        await options.func(...options.args);
        return [];
      },
    },
  };
  try {
    await executeScriptInMainWorld(123, 'XHS_CLICK_TARGET', 'publish-button', false, 'doc-a');
    assert.equal(clicked, 0);
    assert.deepEqual(target.documentIds, ['doc-a']);
    await executeScriptInMainWorld(123, 'XHS_CLICK_TARGET', 'publish-button', true, 'doc-a');
    assert.ok(clicked > 0);
  } finally {
    Object.assign(globalThis, old);
  }
});
