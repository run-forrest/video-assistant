!(async function () {
  (console.log('[SyncPublish] Douyin automation script injected.'),
    chrome.runtime.sendMessage({
      action: 'CONTENT_SCRIPT_READY',
      platform: 'douyin',
    }));
  let t = !1;
  function e(t, e = {}) {
    return chrome.runtime.sendMessage({
      action: 'STATUS_UPDATE',
      platform: 'douyin',
      status: t,
      data: e,
    });
  }
  chrome.runtime.onMessage.addListener((s, f, m) => {
    if (f.id !== chrome.runtime.id) return;
    const b = 'EXECUTE_DOUYIN_RESULT_CHECK' === s.action;
    (b || 'EXECUTE_PUBLISH' === s.action) &&
      (t
        ? m?.({ status: 'busy' })
        : ((t = !0),
          m?.({ status: 'received' }),
          (b
            ? a(s.data, s.data.submittedAt, null)
            : (async function (t) {
                (e('start'), (t = resolvePublishBlobs(t)));
                let s = null,
                  f = 0;
                for (; !s && f < 20;) {
                  if (((s = document.querySelector('input[type="file"]')), !s)) {
                    const t = document.querySelectorAll('div');
                    for (const e of t)
                      if (
                        e.textContent.includes('上传视频') ||
                        e.textContent.includes('拖拽视频')
                      ) {
                        s = e;
                        break;
                      }
                  }
                  s || (f++, await wait(1e3));
                }
                if (!s)
                  throw new Error(
                    '未找到视频上传框，请确保已进入抖音视频发布页面且页面已完全加载。',
                  );
                if (
                  (e('uploading', { progress: 0 }),
                  !(await simulateDragAndDrop(s, t.videoBlob, t.fileName, t.fileType)))
                )
                  throw new Error('无法注入视频文件');
                e('uploading', { progress: 10 });
                let m = !1,
                  b = 0,
                  E = 10;
                for (; !m && b < 180;) {
                  (await wait(1e3), b++);
                  const t = document.body.innerText,
                    n =
                      t.match(/(?:已上传|上传中|进度)\s*(\d+)%/i) ||
                      t.match(/(\d+)%\s*(?:已上传|上传中)/i);
                  if (n && n[1]) {
                    const t = parseInt(n[1], 10);
                    t > E && t < 100 && ((E = t), e('uploading', { progress: t }));
                  }
                  const o = T(),
                    r = q();
                  (!n || Number(n[1]) >= 100) &&
                    (o || r || t.includes('上传成功')) &&
                    ((m = !0), e('uploading', { progress: 100 }), e('upload_complete'));
                }
                if (!m) throw new Error('视频上传超时（3分钟限制）或页面没有正常响应。');
                await randomDelay(1e3, 2e3);
                const $ = T();
                $
                  ? (simulateReactInput($, t.title), await randomDelay(500, 1e3))
                  : console.warn('[SyncPublish] Title input not found, skipping title filling.');
                const _ = q();
                if (_) {
                  if (
                    (await (async function (t, e) {
                      t.focus();
                      const n = String(e || '').replace(/\r\n?/g, '\n');
                      try {
                        (document.execCommand('selectAll', !1, null),
                          document.execCommand('delete', !1, null));
                      } catch (e) {
                        t.textContent = '';
                      }
                      const o = n.split('\n');
                      for (let e = 0; e < o.length; e++)
                        (N(t),
                          o[e] && O(t, o[e]),
                          e < o.length - 1 && (N(t), L(t), await wait(40)));
                      try {
                        t.dispatchEvent(
                          new InputEvent('input', {
                            bubbles: !0,
                            inputType: 'insertText',
                            data: n,
                          }),
                        );
                      } catch (e) {
                        t.dispatchEvent(new Event('input', { bubbles: !0 }));
                      }
                      (t.dispatchEvent(new Event('change', { bubbles: !0 })),
                        t.dispatchEvent(new Event('blur', { bubbles: !0 })));
                    })(_, t.description),
                    await wait(500),
                    t.tags)
                  ) {
                    const e = t.tags
                      .split(/[,，]+/)
                      .map((t) => t.trim())
                      .filter((t) => t.length > 0)
                      .map((t) => (t.startsWith('#') ? t.substring(1) : t));
                    (console.log(
                      '[SyncPublish] Start injecting tags one-by-one into Douyin editor:',
                      e,
                    ),
                      N(_),
                      await wait(200),
                      t.description &&
                        t.description.trim().length > 0 &&
                        (L(_), await wait(200), N(_), await wait(150)));
                    for (let t = 0; t < e.length; t++) {
                      const n = e[t];
                      (N(_), await wait(150), O(_, (0 === t ? '' : ' ') + '#' + n), N(_));
                      try {
                        _.dispatchEvent(
                          new InputEvent('input', {
                            bubbles: !0,
                            inputType: 'insertText',
                            data: n,
                          }),
                        );
                      } catch (t) {
                        _.dispatchEvent(new Event('input', { bubbles: !0 }));
                      }
                      (await wait(200),
                        console.log(
                          `[SyncPublish] Waiting for Douyin tag suggestions to settle for #${n}...`,
                        ),
                        (await z(7e3))
                          ? (await wait(300),
                            M()
                              ? (await j(3e3),
                                console.log(`[SyncPublish] Confirmed Douyin tag: #${n}`))
                              : (console.warn(
                                  `[SyncPublish] Suggestion list was present but first item could not be clicked for #${n}; adding trailing space.`,
                                ),
                                O(_, ' ')))
                          : (console.warn(
                              `[SyncPublish] Tag suggestions never finished loading for #${n}; adding trailing space so the raw #tag still stands.`,
                            ),
                            O(_, ' ')),
                        await wait(400));
                    }
                    (await j(3e3), await wait(300));
                  }
                  await randomDelay(500, 1e3);
                }
                if (t.coverBlob || t.coverBlobHorizontal) {
                  showNotificationBanner('正在自动为您设置视频封面...');
                  const n = await ((I = {
                    coverDataUrl: t.coverBlob || null,
                    coverHorizontalDataUrl: t.coverBlobHorizontal || null,
                  }),
                  new Promise((t) => {
                    chrome.runtime.sendMessage({ action: 'UPLOAD_DOUYIN_COVER', ...I }, (e) => {
                      t(
                        e || {
                          success: !1,
                          error: chrome.runtime.lastError?.message || '封面设置未返回结果',
                        },
                      );
                    });
                  }).catch((t) => ({ success: !1, error: t.message })));
                  if (
                    (n.steps?.length &&
                      e('cover_progress', {
                        steps: n.steps,
                        stepsEn: n.stepsEn,
                      }),
                    !0 !== n.success)
                  )
                    return void (function (t) {
                      e('cover_failed', { error: t });
                      const n = `抖音封面未确认（${t}），请在当前页面检查后继续。`;
                      (showNotificationBanner(n, 15e3),
                        e('manual_required', {
                          reason: n,
                          reasonEn: `Douyin could not confirm the cover (${t}). Check it on the publishing page`,
                        }));
                    })(n.error || '封面编辑器未完成保存');
                  e('cover_done', { horizontalDone: !!n.horizontalDone });
                }
                var I;
                if (t.autoCollection)
                  try {
                    (console.log('[SyncPublish] Attempting to automatically select collection...'),
                      showNotificationBanner('正在自动为您设置作品合集...'));
                    const n = (function () {
                      const t = document.querySelectorAll('div, span, p, button, input');
                      for (const e of t) {
                        const t = (e.textContent || e.getAttribute('placeholder') || '').trim();
                        if (
                          ('请选择合集' === t || '选择合集' === t) &&
                          e.getBoundingClientRect().height > 0
                        )
                          return e;
                      }
                      for (const e of t) {
                        const t = (e.textContent || '').trim();
                        if (
                          t.includes('请选择合集') &&
                          t.length < 12 &&
                          e.getBoundingClientRect().height > 0
                        )
                          return e;
                      }
                      const e = ['添加到合集', '作品合集', '添加合集'];
                      for (const n of t) {
                        const t = (n.textContent || '').trim();
                        if (e.includes(t) && n.getBoundingClientRect().height > 0) return n;
                      }
                      return document.querySelector('.collection-selector, [class*="collection"]');
                    })();
                    if (n) {
                      (n.click(), await wait(1500));
                      const o = (function (t) {
                        const e = [
                          '.semi-select-option-list',
                          '[class*="semi-select-option-list"]',
                          '[class*="semi-popover"]',
                          '[class*="dropdown"]',
                          '[class*="popover"]',
                          '[class*="select-dropdown"]',
                          '[class*="menu"]',
                          '[class*="list-container"]',
                          '[class*="select-menu"]',
                          '.select-options',
                        ];
                        let n = null;
                        for (const t of e) {
                          const e = document.querySelector(t);
                          if (e && e.getBoundingClientRect().height > 0) {
                            n = e;
                            break;
                          }
                        }
                        let o = [];
                        if (
                          (n &&
                            (o = Array.from(
                              n.querySelectorAll(
                                '.semi-select-option, li, [class*="option"], [class*="item"]',
                              ),
                            )),
                          0 === o.length)
                        ) {
                          const t = [
                            '.semi-select-option',
                            '[class*="semi-select-option"]',
                            '[class*="collection-item"]',
                            '[class*="dropdown-item"]',
                            '[class*="select-option"]',
                            '[class*="option-item"]',
                            '.select-option',
                          ];
                          for (const e of t) {
                            const t = Array.from(document.querySelectorAll(e)).filter(
                              (t) => t.getBoundingClientRect().height > 0,
                            );
                            if (t.length > 0) {
                              o = t;
                              break;
                            }
                          }
                        }
                        if (0 === o.length) return null;
                        const r = o.filter((t) => t.getBoundingClientRect().height > 0);
                        if (0 === r.length) return null;
                        if (t && t.trim().length > 0) {
                          const e = t.trim().toLowerCase();
                          console.log(
                            `[SyncPublish] Looking for collection matching keyword: "${e}"`,
                          );
                          for (const t of r)
                            if (t.textContent.trim().toLowerCase().includes(e)) {
                              const e = t.textContent.trim();
                              return (
                                console.log(`[SyncPublish] Matched collection item: "${e}"`),
                                t.click(),
                                e
                              );
                            }
                          console.log(
                            `[SyncPublish] Keyword "${e}" did not match any collection. Falling back to the first collection.`,
                          );
                        }
                        const i = r[0],
                          c = i.textContent.trim();
                        return (
                          console.log(
                            `[SyncPublish] Selecting the default first collection item: "${c}"`,
                          ),
                          i.click(),
                          c
                        );
                      })(t.collectionKeyword);
                      o
                        ? (console.log(
                            `[SyncPublish] Successfully selected collection item: "${o}"`,
                          ),
                          e('collection_selected', { name: o }))
                        : (console.warn(
                            '[SyncPublish] Failed to select a collection item from the dropdown.',
                          ),
                          n.click());
                    } else console.warn('[SyncPublish] Add to Collection selector not found.');
                  } catch (t) {
                    console.error('[SyncPublish] Error setting collection:', t);
                  }
                const U = await (async function (t) {
                  try {
                    const n =
                      t.platformOptions &&
                      t.platformOptions.douyin &&
                      t.platformOptions.douyin.products;
                    if (null == n || (Array.isArray(n) && 0 === n.length)) return [];
                    if (!Array.isArray(n)) throw new Error('当前视频的商品分配数据无效。');
                    const o = new Set();
                    for (const t of n) {
                      if (
                        !t ||
                        'string' != typeof t.shareText ||
                        !t.shareText.trim() ||
                        'string' != typeof t.shortTitle ||
                        !t.shortTitle.trim() ||
                        Array.from(t.shortTitle).length > 10
                      )
                        throw new Error('商品分享内容不能为空，且商品短标题须为 1–10 个字符。');
                      if (o.has(t.shareText))
                        throw new Error('当前视频重复分配了同一份商品分享内容。');
                      o.add(t.shareText);
                    }
                    if (w()) throw new Error('页面已有商品编辑弹窗，请先人工确认。');
                    if (y()) throw new Error('页面已有商品错误提示，请先人工确认。');
                    if (A().length || (S() || 0) > 0)
                      throw new Error('页面已有商品，无法确认是否与本次分配一致，请先人工核对。');
                    if (!g()) {
                      const t = h(document, '位置');
                      if (!t) throw new Error('未找到添加标签入口，请先在抖音页面选择“购物车”。');
                      (p(t, '添加标签类型'),
                        p(await v(() => h(document, '购物车'), '购物车选项'), '购物车选项'),
                        await v(g, '商品分享输入框'));
                    }
                    const r = [];
                    r.verifyEmptyCart = !0;
                    let i = 0;
                    for (const [t, o] of n.entries()) {
                      C(r);
                      const c = {
                        index: t + 1,
                        total: n.length,
                        shortTitle: o.shortTitle,
                      };
                      e('product_progress', {
                        ...c,
                        message: `正在添加第 ${t + 1}/${n.length} 个商品：${o.shortTitle}`,
                        messageEn: `Adding product ${t + 1}/${n.length}: ${o.shortTitle}`,
                      });
                      const l = await x(o, r, c);
                      if (!l) {
                        (i++,
                          e('product_skipped', {
                            ...c,
                            reason: '未搜索到对应商品',
                          }));
                        continue;
                      }
                      const s = Array.from(l.root.querySelectorAll('[class*="item-origin-title"]'))
                        .filter(u)
                        .map(d)
                        .filter(Boolean);
                      if (1 !== s.length) throw new Error('无法唯一读取解析出的商品原标题。');
                      const a = s[0];
                      if (
                        (simulateReactInput(l.input, o.shortTitle),
                        await wait(250),
                        l.input.value !== o.shortTitle)
                      )
                        throw new Error('平台截断或修改了商品短标题，请人工检查。');
                      p(h(l.root, '完成编辑', 'button'), '完成商品编辑');
                      const f = {
                        title: a,
                        shortTitle: d({ textContent: o.shortTitle }),
                      };
                      (await v(() => {
                        if (w()) return !1;
                        const t = A();
                        if (t.length > r.length + 1) throw new Error('平台新增了预期之外的商品。');
                        return (
                          t.length === r.length + 1 &&
                          t.some((t) => t.title === f.title && t.shortTitle === f.shortTitle)
                        );
                      }, '商品添加结果'),
                        r.push(f),
                        C(r));
                    }
                    return (
                      C(r),
                      e('products_configured', {
                        count: r.length,
                        skippedCount: i,
                      }),
                      r
                    );
                  } catch (t) {
                    return (k(t), null);
                  }
                })(t);
                if (null !== U) {
                  if (t.schedulePublish)
                    try {
                      await (async function (t) {
                        if (
                          !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(
                            t.scheduleDatetime || '',
                          )
                        )
                          throw new Error('抖音定时发布时间无效，已暂停');
                        if (!c(t)) {
                          let e = R();
                          if (!e) throw new Error('未找到抖音定时发布选项，请检查当前页面');
                          if (!0 !== r(e)) {
                            const t =
                              Array.from(e.querySelectorAll('span')).find(
                                (t) => u(t) && /^(?:定时发布|定时)$/.test(d(t)),
                              ) || e;
                            (t.scrollIntoView({ block: 'nearest' }), t.click());
                          }
                          const n = Date.now() + 1e4;
                          let o;
                          do {
                            if (((e = R()), (o = i(e)), o.length)) break;
                            await wait(250);
                          } while (Date.now() < n);
                          if (!1 === r(e))
                            throw new Error('抖音尚未切换到“定时发布”模式，请检查发布时间选项');
                          if (!o.length) throw new Error('抖音定时发布的日期和时间输入框尚未显示');
                          const [l, s] = t.scheduleDatetime.slice(0, 16).split('T');
                          if (2 === o.length) {
                            B(o[0], l);
                            const t = i(R())[1];
                            if (!t) throw new Error('抖音定时时间输入框已变化，请核对排期');
                            B(t, s);
                          } else B(o[0], l + ' ' + s);
                          await wait(500);
                          const a = Date.now() + 3e3;
                          for (; !c(t) && Date.now() < a;) await wait(250);
                        }
                        if (!c(t))
                          throw new Error(
                            '抖音未保留所选定时发布时间 ' + t.scheduleDatetime.replace('T', ' '),
                          );
                        e('schedule_configured', {
                          datetime: t.scheduleDatetime,
                        });
                      })(t);
                    } catch (t) {
                      return void o(t.message);
                    }
                  if (D(U))
                    if ((e('form_filled'), t.autoPublish)) {
                      (showNotificationBanner('内容已自动填写，正在尝试为您全自动发布作品...'),
                        await randomDelay(2e3, 3e3));
                      const r = Date.now() + 12e4;
                      for (; !P() && Date.now() < r;) {
                        const t = Array.from(l()).find(([t]) => t.matches(n));
                        if (t)
                          return void o('抖音发布页有待处理的弹窗：' + t[1], {
                            reasonEn: 'Check the open Douyin dialog: ' + t[1],
                          });
                        await wait(500);
                      }
                      if (!P())
                        return void o('抖音发布按钮尚不可用，请检查视频上传、处理状态及页面提示', {
                          reasonEn:
                            'The Douyin Publish button is unavailable. Check the upload, processing status and page notices',
                        });
                      if (!D(U)) return;
                      if (t.schedulePublish && !c(t))
                        return void o('发布前页面的定时选项或时间已变化，请核对后重试', {
                          reasonEn: 'The schedule changed before publication. Review it and retry',
                        });
                      const i = {
                          title: t.title || '',
                          scheduleDatetime: t.schedulePublish ? t.scheduleDatetime : '',
                        },
                        s = await e('submitting', i);
                      if ('acknowledged' !== s?.status || !Number.isFinite(s.submittedAt))
                        return void o('后台未确认本次提交，请先核对当前任务及作品列表', {
                          submissionUnconfirmed: !0,
                          reasonEn:
                            'Submission was not acknowledged. Check the current task and the video list',
                        });
                      const u = P();
                      if (!u || (t.schedulePublish && !c(t)))
                        return void o('提交前发布按钮或排期发生变化，尚未点击发布', {
                          ...i,
                          submittedAt: s.submittedAt,
                          submissionRejected: !0,
                          reasonEn:
                            'The Publish button or schedule changed before submission. Publish was not clicked',
                        });
                      const d = l();
                      ((t.publishClicked = !0),
                        u.click(),
                        showNotificationBanner('已点击发布，正在等待抖音确认提交结果…', 0),
                        await a(t, s.submittedAt, d));
                    } else
                      showNotificationBanner(
                        '内容已自动填写，请检查无误后，手动点击页面右下角的“发布”按钮！',
                        0,
                      );
                }
              })(s.data)
          )
            .catch((t) =>
              (function (t, n = !1) {
                (e('error', { error: t, submissionUnconfirmed: n }),
                  showNotificationBanner(`[抖音分发失败]: ${t}`));
              })(t.message, b || !0 === s.data?.publishClicked),
            )
            .finally(() => {
              t = !1;
            })));
  });
  const n = '[role="dialog"], [aria-modal="true"], .semi-modal, .dy-creator-content-modal-body';
  function o(t, n = {}) {
    (e('manual_required', { reason: t, ...n }), showNotificationBanner('⚠️ ' + t, 15e3));
  }
  function r(t) {
    if (!t) return !1;
    const e = t.getAttribute('data-checked') ?? t.getAttribute('aria-checked');
    return 'true' === e || 'false' === e
      ? 'true' === e
      : 'boolean' == typeof t.checked
        ? t.checked
        : null;
  }
  function i(t) {
    if (!1 === r(t)) return [];
    const e = t.closest('[class*="schedule-part-"]') || document,
      n = (function (t) {
        const e = ['text', 'datetime-local'];
        return (
          $(
            t,
            'input[type="datetime-local"], input[placeholder*="日期"][placeholder*="时间"]',
            e,
          ) ||
          $(
            t,
            'input[placeholder*="发布时间"], .semi-datepicker input, [class*="datePicker"] input, [class*="date-picker"] input',
            e,
          )
        );
      })(e);
    if (
      n &&
      ('datetime-local' === n.type ||
        /日期.*时间|时间.*日期/.test(n.getAttribute('placeholder') || ''))
    )
      return [n];
    const o = (function (t) {
        return (
          $(t, 'input[type="date"], input[placeholder*="日期"], input[placeholder*="Date"]', [
            'text',
            'date',
            'datetime-local',
          ]) || $(t, '[class*="date"] input', ['text', 'date', 'datetime-local'])
        );
      })(e),
      i = (function (t) {
        return (
          $(t, 'input[type="time"], input[placeholder*="时间"], input[placeholder*="Time"]', [
            'text',
            'time',
            'datetime-local',
          ]) || $(t, '[class*="time"] input', ['text', 'time', 'datetime-local'])
        );
      })(e);
    if (o && i && o !== i) return [o, i];
    const c = o || i || n;
    return c ? [c] : [];
  }
  function c(t) {
    const e = i(R());
    if (!e.length) return !1;
    const n = e
        .map((t) => t.value.trim())
        .join(' ')
        .replace('T', ' '),
      o = String(t.scheduleDatetime).replace('T', ' ').slice(0, 16);
    return n === o || n === o + ':00';
  }
  function l() {
    const t =
        '[role="alert"], [role="status"], .semi-toast-content, .semi-notification-notice-content, ' +
        n,
      e = new Map();
    for (const n of document.querySelectorAll(t)) {
      if (!u(n) || n.closest?.('#sync-publish-banner, [contenteditable="true"]')) continue;
      const t = (n.innerText || n.textContent || '').trim().replace(/\s+/g, ' ');
      t && t.length <= 400 && e.set(n, t);
    }
    return e;
  }
  function s(t, e) {
    if (
      'creator.douyin.com' !== location.hostname ||
      !/^\/creator-micro\/content\/manage\/?$/.test(location.pathname)
    )
      return !1;
    const n = String(t.title || '')
      .trim()
      .replace(/\s+/g, ' ');
    if (!n) return !1;
    for (const o of document.querySelectorAll('[class*="video-card-info-"]')) {
      if (!u(o)) continue;
      const r = o.querySelector('[class*="info-title-text-"]');
      if (!u(r)) continue;
      const i = d(r);
      if (!(i === n || (i.startsWith(n) && /^(?:\s+#[^\s#]+)+$/.test(i.slice(n.length))))) continue;
      const c = t.schedulePublish ? '定时发布中' : '已发布';
      if (
        !Array.from(o.querySelectorAll('[class*="text-"]')).some(
          (t) => _(t, 'text-') && u(t) && d(t) === c,
        )
      )
        continue;
      const l = o.querySelector('[class*="schedule-time-"]'),
        s = t.schedulePublish
          ? u(l)
            ? [l]
            : []
          : Array.from(o.querySelectorAll('span, div, time')).filter(
              (t) => t !== r && !t.children.length && u(t),
            );
      for (const n of s) {
        const o = d(n),
          r = /^(?:定时\s*[:：]\s*)?(\d{4})年(\d{1,2})月(\d{1,2})日\s+(\d{1,2}):(\d{2})$/.exec(o);
        if (!r) continue;
        const [, i, c, l, s, a] = r,
          u =
            i +
            '-' +
            c.padStart(2, '0') +
            '-' +
            l.padStart(2, '0') +
            'T' +
            s.padStart(2, '0') +
            ':' +
            a;
        if (t.schedulePublish) {
          if (u === String(t.scheduleDatetime).slice(0, 16)) return !0;
        } else {
          const t = Date.parse(u);
          if (Number.isFinite(t) && t >= 6e4 * Math.floor(e / 6e4) && t <= Date.now()) return !0;
        }
      }
    }
    return !1;
  }
  async function a(t, n, r) {
    const i = {
        title: t.title || '',
        scheduleDatetime: t.schedulePublish ? t.scheduleDatetime : '',
        submittedAt: n,
      },
      c = Date.now() + 9e4;
    do {
      let c = '';
      if (r) {
        const t = Array.from(l()).filter(([t, e]) => r.get(t) !== e),
          e = t.find(([, t]) =>
            /^(?:(?:视频|作品|定时)\s*)?(?:发布|提交)(?:失败|未成功|未通过)|^发布被拒绝/.test(t),
          );
        if (e)
          return void o('抖音提示' + e[1], {
            ...i,
            submissionRejected: !0,
            reasonEn: 'Douyin reported: ' + e[1],
          });
        const n = t.find(([, t]) =>
          /请.{0,14}(?:验证|完善|修改|重试)|验证码|风险提示|确认(?:继续)?发布|是否(?:继续)?发布/.test(
            t,
          ),
        );
        if (n)
          return void o('抖音要求处理页面提示：' + n[1], {
            ...i,
            submissionUnconfirmed: !0,
            reasonEn: 'Review this Douyin notice: ' + n[1],
          });
        t.some(([, t]) =>
          /^(?:恭喜[，,！!\s]*)?(?:(?:您的|该)?(?:视频|作品))?(?:定时发布成功|发布成功|已成功发布|提交审核成功|已提交审核)(?:$|[！!。，,\s])/.test(
            t,
          ),
        ) && (c = 'publish_notice');
      }
      if ((!c && s(t, n) && (c = 'work_list'), c)) {
        const t = await e('published', { ...i, confirmed: !0, evidence: c });
        return void ('acknowledged' === t?.status
          ? showNotificationBanner('抖音已确认本次作品提交。')
          : showNotificationBanner('后台未接收本次作品结果，请核对当前任务和抖音作品管理。'));
      }
      await wait(350);
    } while (Date.now() < c);
    o('已点击发布，尚未收到抖音成功提示或在作品管理中核对到本次投稿', {
      ...i,
      submissionUnconfirmed: !0,
      reasonEn:
        'Publish was clicked, but neither a confirmation nor a matching video appeared on Douyin',
    });
  }
  function u(t) {
    if (!t || !1 === t.isConnected) return !1;
    const e = t.getBoundingClientRect(),
      n = window.getComputedStyle(t);
    return e.width > 0 && e.height > 0 && 'none' !== n.display && 'hidden' !== n.visibility;
  }
  function d(t) {
    return ((t && t.textContent) || '').replace(/\s+/g, ' ').trim();
  }
  function f(t, e, n = 'button, [role="button"], span, div, li') {
    const o = Array.from(t.querySelectorAll(n)).filter((t) => u(t) && d(t) === e);
    return o.filter((t) => !Array.from(t.children).some((t) => o.includes(t)));
  }
  function h(t, e, n) {
    const o = f(t, e, n);
    return 1 === o.length ? o[0] : null;
  }
  function m(t) {
    return (
      !t ||
      t.disabled ||
      'true' === t.getAttribute('aria-disabled') ||
      /(?:^|[\s_-])disable(?:d)?(?:$|[\s_-])/.test(t.className || '')
    );
  }
  function p(t, e) {
    if (!u(t) || m(t)) throw new Error(`${e}不可用，请检查抖音商品页面。`);
    (t.scrollIntoView({ block: 'center', inline: 'nearest' }), t.click());
  }
  function g() {
    const t = Array.from(document.querySelectorAll('input[placeholder="粘贴商品链接"]')).filter(u);
    return 1 === t.length ? t[0] : null;
  }
  function w() {
    const t = Array.from(document.querySelectorAll('input[placeholder="请输入商品短标题"]')).filter(
      u,
    );
    if (1 !== t.length) return null;
    const e = t[0];
    for (let t = e.parentElement; t && t !== document.body; t = t.parentElement)
      if (h(t, '完成编辑', 'button') && t.querySelector('[class*="item-origin-title"]'))
        return { root: t, input: e };
    return null;
  }
  function y() {
    const t =
        /未搜索到对应商品|没有搜索到.*商品|不支持添加该链接商品|商品.*(?:已下架|已失效|不可推广|不可添加|数量上限|数量限制)|(?:没有|暂无|无).*推广权限|最多.*(?:个|件)商品|已添加过该商品/,
      e = Array.from(document.querySelectorAll('div, span, p, h1, h2, h3, [role="alert"]'))
        .filter((e) => u(e) && d(e).length < 400 && t.test(d(e)))
        .sort((t, e) => d(t).length - d(e).length);
    return e.length ? d(e[0]) : '';
  }
  function b() {
    const t = f(document, '未搜索到对应商品', 'div, span, p, h1, h2, h3');
    if (1 !== t.length) return null;
    for (let e = t[0].parentElement; e && e !== document.body; e = e.parentElement) {
      if (
        'dialog' !== e.getAttribute('role') &&
        !/(?:^|\s)semi-modal-(?:content|body|confirm-body)(?:\s|$)/.test(e.className || '')
      )
        continue;
      const t = h(e, '确定', 'button');
      if (t) return { root: e, confirm: t };
    }
    return null;
  }
  async function E(t, e) {
    if (w()) throw new Error('未找到商品时同时出现编辑弹窗，无法安全跳过。');
    if (
      /权限|资格|未开通|未授权|商品.*(?:数量上限|数量限制)|最多.*(?:个|件)商品|已添加过该商品/.test(
        d(t.root),
      )
    )
      throw new Error('商品错误提示包含权限、额度或重复添加问题，请人工检查。');
    p(t.confirm, '关闭未找到商品提示');
    const n = Date.now();
    let o = !1;
    for (; Date.now() - n < 5e3;) {
      if (!u(t.root) && 0 === f(document, '未搜索到对应商品', 'div, span, p, h1, h2, h3').length) {
        o = !0;
        break;
      }
      await wait(150);
    }
    if (!o) throw new Error('未找到商品提示未关闭，无法安全跳过。');
    if (
      Array.from(
        document.querySelectorAll('[role="dialog"], [class*="semi-modal-content"]'),
      ).filter(u).length ||
      w()
    )
      throw new Error('关闭商品错误后仍有弹窗，请人工检查。');
    const r = g();
    if (!r) throw new Error('跳过商品时未找到分享输入框。');
    if ((simulateReactInput(r, ''), await wait(250), '' !== r.value))
      throw new Error('跳过商品后未能清空待添加的分享内容。');
    C(e);
  }
  async function v(t, e, n = 15e3) {
    const o = Date.now();
    for (; Date.now() - o < n;) {
      const e = y();
      if (e) throw new Error(e);
      const n = t();
      if (n) return n;
      await wait(150);
    }
    throw new Error(`${e}超时，请在抖音页面检查商品状态。`);
  }
  function A() {
    return Array.from(document.querySelectorAll('[class*="cart-general-"]'))
      .filter(u)
      .map((t) => {
        const e = t.querySelector('[class^="title-"], [class*=" title-"]'),
          n = t.querySelector('[class*="sub-title-"]');
        if (!(e && n && h(t, '编辑', 'button') && h(t, '移除', 'button')))
          throw new Error('已添加商品卡片结构发生变化，无法核验商品。');
        return {
          title: d(e),
          shortTitle: d(n).replace(/^短标题\s*[:：]\s*/, ''),
          element: t,
        };
      });
  }
  function S() {
    const t = Array.from(document.querySelectorAll('div, span, p'))
      .filter((t) => u(t) && /^已添加商品\s*[（(]\s*\d+\s*[）)]$/.test(d(t)))
      .map((t) => Number(d(t).match(/\d+/)[0]));
    return t.length && t.every((e) => e === t[0]) ? t[0] : null;
  }
  function C(t) {
    if (!t.length && !t.verifyEmptyCart) return;
    if (w()) throw new Error('商品编辑弹窗尚未关闭，无法确认商品已添加。');
    const e = y();
    if (e) throw new Error(e);
    const n = A(),
      o = S();
    if (n.length !== t.length || (t.length ? o !== t.length : null !== o && 0 !== o))
      throw new Error('已添加商品数量与当前视频的分配不一致。');
    const r = new Set();
    for (const e of t) {
      const t = n
        .map((t, e) => ({ card: t, index: e }))
        .filter(
          ({ card: t, index: n }) =>
            !r.has(n) && t.title === e.title && t.shortTitle === e.shortTitle,
        );
      if (1 !== t.length) throw new Error('已添加商品的原标题或短标题不匹配，无法唯一核验。');
      r.add(t[0].index);
    }
  }
  function k(t) {
    const n = `购物车商品未确认：${t.message || String(t)}`;
    (e('manual_required', {
      reason: n,
      reasonEn: `Could not verify cart products: ${t.message || String(t)}`,
      step: 'douyin_products',
    }),
      showNotificationBanner(`${n}。已暂停自动发布，请人工检查。`, 0));
  }
  function D(t) {
    try {
      return (C(t), !0);
    } catch (t) {
      return (k(t), !1);
    }
  }
  async function x(t, n, o) {
    for (let r = 0; r <= 2; r++) {
      r > 0 &&
        (e('product_retry', { ...o, retry: r, maxRetries: 2, delaySeconds: 3 }),
        await wait(3e3),
        C(n));
      const i = g();
      if (!i) throw new Error('商品分享输入框丢失。');
      if ((simulateReactInput(i, t.shareText), await wait(250), i.value !== t.shareText))
        throw new Error('抖音输入框内容与商品分享原文不一致，请人工检查。');
      p(
        await v(() => {
          const t = h(document, '添加链接');
          return t && !m(t) ? t : null;
        }, '添加链接按钮'),
        '添加链接',
      );
      try {
        return await v(w, '商品解析', 2e4);
      } catch (t) {
        const e = '未搜索到对应商品' === t.message && b();
        if (!e) throw t;
        await E(e, n);
      }
    }
    return null;
  }
  function T() {
    return (
      document.querySelector('input[placeholder*="作品标题"]') ||
      document.querySelector('input[placeholder*="输入标题"]') ||
      document.querySelector('.title-input input') ||
      document.querySelector('input[maxlength="30"]')
    );
  }
  function q() {
    return (
      document.querySelector('div[contenteditable="true"]') ||
      document.querySelector('.editor-container div[contenteditable="true"]') ||
      document.querySelector('.zone-container div[contenteditable="true"]')
    );
  }
  function P() {
    if (Array.from(document.querySelectorAll(n)).some(u)) return null;
    const t = T()?.closest('form'),
      e = ['发布', '发布作品', '立即发布', '确定发布', '确认发布', '定时发布'];
    let o = Array.from(document.querySelectorAll('button, [role="button"]')).filter(
      (t) =>
        e.includes(d(t)) &&
        u(t) &&
        !m(t) &&
        !t.hasAttribute('disabled') &&
        'true' !== t.getAttribute('aria-busy') &&
        !t.closest(
          'a, nav, header, aside, [role="navigation"], [role="menu"], [role="tablist"], label, [role="radio"], [role="radiogroup"], [role="checkbox"], [aria-checked], [aria-pressed], [aria-disabled="true"], fieldset[disabled], #sync-publish-banner',
        ) &&
        !t.querySelector('input[type="radio"], input[type="checkbox"]'),
    );
    if (t) {
      const e = o.filter((e) => (e.form || e.closest('form')) === t);
      o = e.length ? e : o.filter((t) => !t.form && !t.closest('form'));
    }
    return 1 === o.length ? o[0] : null;
  }
  function R() {
    const t = 'input[type="radio"], input[type="checkbox"], [role="radio"], [role="checkbox"]';
    for (const e of document.querySelectorAll(t)) {
      const t = e.labels?.[0] || e.closest('label') || e.parentElement,
        n = [e.getAttribute('aria-label'), d(e), d(t)];
      if (
        ('schedule' === e.value || n.some((t) => /^(?:定时发布|定时)$/.test(t))) &&
        !m(e) &&
        (u(t) || u(e))
      )
        return t?.matches('label[data-checked]') && u(t) ? t : e;
    }
    for (const e of document.querySelectorAll('span, label, p, div')) {
      if (e.children.length || !u(e) || !/^(?:定时发布|定时)$/.test(d(e))) continue;
      if (e.closest('button, [role="button"], nav, [role="navigation"]')) continue;
      let n = e.parentElement;
      for (
        let o = 0;
        o < 4 && n && !n.matches('body, html, main, form');
        o++, n = n.parentElement
      ) {
        const o = n.querySelectorAll(t);
        if (1 === o.length && /^(?:定时发布|定时)$/.test(d(n))) return m(o[0]) ? null : o[0];
        if (
          Array.from(n.querySelectorAll('span, label, p, div')).some(
            (t) => t !== e && !t.children.length && u(t) && '立即发布' === d(t),
          )
        )
          return e;
      }
    }
    return null;
  }
  function $(t, e, n) {
    return (
      Array.from(t.querySelectorAll(e)).find(
        (t) => n.includes(t.type || 'text') && !m(t) && u(t),
      ) || null
    );
  }
  function B(t, e) {
    if (t) {
      try {
        t.hasAttribute('readonly') && t.removeAttribute('readonly');
      } catch (t) {}
      try {
        t.focus();
      } catch (t) {}
      (simulateReactInput(t, e),
        t.dispatchEvent(new Event('input', { bubbles: !0 })),
        t.dispatchEvent(new Event('change', { bubbles: !0 })));
      try {
        (t.dispatchEvent(
          new KeyboardEvent('keydown', {
            bubbles: !0,
            key: 'Enter',
            keyCode: 13,
            which: 13,
          }),
        ),
          t.dispatchEvent(
            new KeyboardEvent('keyup', {
              bubbles: !0,
              key: 'Enter',
              keyCode: 13,
              which: 13,
            }),
          ));
      } catch (t) {}
      t.dispatchEvent(new Event('blur', { bubbles: !0 }));
      try {
        document.body.click();
      } catch (t) {}
    }
  }
  function N(t) {
    if ((t.focus(), void 0 !== window.getSelection && void 0 !== document.createRange)) {
      const e = document.createRange();
      (e.selectNodeContents(t), e.collapse(!1));
      const n = window.getSelection();
      (n.removeAllRanges(), n.addRange(e));
    }
  }
  function _(t, e) {
    if (!t) return !1;
    const n =
      'string' == typeof t.className
        ? t.className
        : (t.getAttribute && t.getAttribute('class')) || '';
    return !!n && n.split(/\s+/).some((t) => 0 === t.indexOf(e));
  }
  function I(t) {
    return t
      ? (
          ('string' == typeof t.className
            ? t.className
            : (t.getAttribute && t.getAttribute('class')) || '') || ''
        ).toLowerCase()
      : '';
  }
  function U() {
    const t = q(),
      e = document.querySelectorAll('[class]');
    for (const t of e)
      if (_(t, 'mention-suggest-item-container') && t.getBoundingClientRect().height > 0) return t;
    for (const n of e) {
      if (t && t.contains(n)) continue;
      const e = I(n);
      if (!e) continue;
      const o = e.includes('mention') || e.includes('suggest') || e.includes('topic'),
        r =
          e.includes('container') ||
          e.includes('list') ||
          e.includes('popup') ||
          e.includes('dropdown') ||
          e.includes('panel') ||
          e.includes('option');
      if (o && r && n.getBoundingClientRect().height > 0) return n;
    }
    return null;
  }
  function L(t) {
    t.focus();
    const e = {
      bubbles: !0,
      cancelable: !0,
      key: 'Enter',
      code: 'Enter',
      keyCode: 13,
      which: 13,
    };
    try {
      t.dispatchEvent(new KeyboardEvent('keydown', e));
    } catch (t) {}
    try {
      t.dispatchEvent(new KeyboardEvent('keypress', e));
    } catch (t) {}
    let n = !1;
    try {
      n = document.execCommand('insertLineBreak', !1, null);
    } catch (t) {}
    if (!n)
      try {
        n = document.execCommand('insertParagraph', !1, null);
      } catch (t) {}
    try {
      t.dispatchEvent(new KeyboardEvent('keyup', e));
    } catch (t) {}
    if (!n)
      try {
        const t = window.getSelection();
        if (t && t.rangeCount > 0) {
          const e = t.getRangeAt(0);
          e.deleteContents();
          const o = document.createElement('br');
          (e.insertNode(o),
            e.setStartAfter(o),
            e.collapse(!0),
            t.removeAllRanges(),
            t.addRange(e),
            (n = !0));
        }
      } catch (t) {}
    n || O(t, '\n');
    try {
      t.dispatchEvent(new InputEvent('input', { bubbles: !0, inputType: 'insertLineBreak' }));
    } catch (e) {
      t.dispatchEvent(new Event('input', { bubbles: !0 }));
    }
  }
  function O(t, e) {
    t.focus();
    try {
      if (document.execCommand('insertText', !1, e)) return;
    } catch (t) {}
    try {
      const t = window.getSelection();
      if (t && t.rangeCount > 0) {
        const n = t.getRangeAt(0);
        return (
          n.deleteContents(),
          n.insertNode(document.createTextNode(e)),
          n.collapse(!1),
          t.removeAllRanges(),
          void t.addRange(n)
        );
      }
    } catch (t) {}
    t.innerText += e;
  }
  function K() {
    const t = [],
      e = (function () {
        const t = U();
        if (!t) return null;
        const e = t.querySelectorAll('[class]');
        for (const t of e) if (_(t, 'tag-') && t.getBoundingClientRect().height > 0) return t;
        const n = t.querySelectorAll(
          'li, [role="option"], [class*="item"], [class*="option"], div, span',
        );
        for (const t of n) {
          const e = t.getBoundingClientRect(),
            n = (t.textContent || '').trim();
          if (e.height > 0 && e.width > 0 && n.length > 0) return t;
        }
        return null;
      })();
    e && t.push(e);
    const n = [
        '.semi-select-option',
        '[class*="semi-select-option"]',
        '.semi-dropdown-item',
        '[class*="semi-dropdown-item"]',
        '[class*="topic-suggest"] [class*="item"]',
        '[class*="topicItem"]',
        '.topic-item',
        '[class*="suggest"] [class*="item"]',
      ],
      o = q();
    for (const e of n) {
      const n = document.querySelectorAll(e);
      for (const e of n)
        (o && o.contains(e)) || (e.getBoundingClientRect().height > 0 && t.push(e));
    }
    return t;
  }
  function M() {
    const t = K();
    if (t.length > 0) {
      const e = t[0];
      return (
        console.log(
          '[SyncPublish] Clicking Douyin topic suggestion:',
          (e.textContent || '').split('\n')[0],
        ),
        simulateClick(e),
        !0
      );
    }
    return !1;
  }
  async function z(t = 7e3, e = 500) {
    const n = Date.now();
    let o = null,
      r = 0;
    for (; Date.now() - n < t;) {
      const t = K();
      if (t.length > 0) {
        const n = (t[0].textContent || '').trim();
        if (n && n === o) {
          if (Date.now() - r >= e) return !0;
        } else ((o = n), (r = Date.now()));
      } else ((o = null), (r = 0));
      await wait(120);
    }
    return K().length > 0;
  }
  async function j(t = 2500) {
    const e = Date.now();
    for (; Date.now() - e < t;) {
      if (0 === K().length && !U()) return !0;
      await wait(120);
    }
    return !1;
  }
})();
