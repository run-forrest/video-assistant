import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

for (const platform of ['kuaishou', 'xiaohongshu', 'douyin']) {
  test(`${platform} adapter acknowledges a trusted task before any asynchronous upload work`, async () => {
    let listener;
    const messages = [];
    const context = vm.createContext({
      console: { log() {}, warn() {}, error() {}, debug() {} },
      chrome: {
        runtime: {
          id: 'local-extension',
          onMessage: {
            addListener(value) {
              listener = value;
            },
          },
          async sendMessage(value) {
            messages.push(value);
            return {};
          },
        },
      },
      document: {
        querySelector() {
          return null;
        },
        querySelectorAll() {
          return [];
        },
        getElementById() {
          return null;
        },
      },
      window: {},
      location: { hostname: 'test.invalid', pathname: '/', href: 'https://test.invalid/' },
      globalThis: null,
      setTimeout() {
        return 1;
      },
      clearTimeout() {},
      setInterval() {
        return 1;
      },
      clearInterval() {},
      sessionStorage: {
        getItem() {
          return null;
        },
        setItem() {},
        removeItem() {},
      },
      Blob,
      File,
      URL,
      Promise,
      Date,
      Map,
      Set,
    });
    context.globalThis = context;
    vm.runInContext(
      await readFile(new URL('../extension/content_scripts/common.js', import.meta.url), 'utf8'),
      context,
    );
    vm.runInContext(
      await readFile(
        new URL(
          `../extension/content_scripts/platforms/${platform}/${platform}.js`,
          import.meta.url,
        ),
        'utf8',
      ),
      context,
    );
    assert.equal(typeof listener, 'function');
    let response;
    const result = listener(
      {
        action: 'EXECUTE_PUBLISH',
        data: {
          title: '当前平台标题',
          description: '简介',
          videoBlob: new Blob(['video']),
          tags: '',
          autoPublish: false,
        },
      },
      { id: 'local-extension' },
      (value) => {
        response = value;
      },
    );
    assert.equal(result, undefined, 'listener does not return an unsupported async Promise');
    assert.ok(['accepted', 'received'].includes(response.status));
    response = undefined;
    listener({ action: 'EXECUTE_PUBLISH', data: {} }, { id: 'other-extension' }, (value) => {
      response = value;
    });
    assert.equal(response, undefined);
  });
}
