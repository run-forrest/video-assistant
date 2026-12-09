!(async function () {
  (console.log('[SyncPublish] Xiaohongshu automation script injected.'),
    chrome.runtime.sendMessage({
      action: 'CONTENT_SCRIPT_READY',
      platform: 'xiaohongshu',
    }),
    chrome.runtime.onMessage.addListener((e, sender, respond) => {
      if (sender.id !== chrome.runtime.id || e.action !== 'EXECUTE_PUBLISH') return;
      respond({ status: 'accepted' });
      (async () => {
        if (sender.id !== chrome.runtime.id) return;
        if ('EXECUTE_PUBLISH' === e.action)
          try {
            await (async function (e) {
              if (
                ((t = []),
                (o = null),
                (n = []),
                i('start'),
                (e = resolvePublishBlobs(e)),
                i('uploading', { progress: 0 }),
                e.videoInjectedInMainWorld)
              )
                console.log(
                  '[SyncPublish] XHS video was injected in MAIN world; preserving page-native File instance.',
                );
              else {
                let t = null,
                  o = 0;
                for (; !t && o < 20;) {
                  if (((t = document.querySelector('input[type="file"]')), !t)) {
                    const e = document.querySelectorAll('div');
                    for (const o of e)
                      if (
                        o.textContent.includes('上传视频') ||
                        o.textContent.includes('拖拽') ||
                        o.textContent.includes('点击上传')
                      ) {
                        t = o;
                        break;
                      }
                  }
                  t || (o++, await wait(1e3));
                }
                if (!t)
                  throw new Error(
                    '未找到视频上传元素，请确保已进入小红书发布页面且页面已完全加载。',
                  );
                if (!(await simulateDragAndDrop(t, e.videoBlob, e.fileName, e.fileType)))
                  throw new Error('无法注入视频文件');
              }
              (i('uploading', { progress: 10 }),
                console.log('[SyncPublish] Waiting for form editors to mount...'),
                await L(() => D() || N(), 1e4),
                await randomDelay(500, 1e3));
              const l = D();
              if (l) {
                let t = e.title;
                if (t.length > 20)
                  throw new Error('小红书标题不能超过 20 个字符，请返回侧栏修改。');
                simulateReactInput(l, t);
                await randomDelay(500, 1e3);
              } else console.warn('[SyncPublish] Title input not found, skipping title filling.');
              const a = N();
              if (a) {
                if ((simulateContentEditableInput(a, e.description), await wait(500), e.tags)) {
                  const t = e.tags.split(',').filter((e) => e.trim().length > 0);
                  console.log('[SyncPublish] Start injecting tags one-by-one:', t);
                  let o = !0;
                  for (const e of t) {
                    if (($(a), await wait(200), o)) {
                      try {
                        document.execCommand('insertText', !1, '\n');
                      } catch (e) {
                        try {
                          document.execCommand('insertParagraph', !1, null);
                        } catch (e) {
                          a.innerText += '\n';
                        }
                      }
                      (await wait(200), $(a), await wait(200));
                    }
                    const t = (o ? '' : ' ') + '#' + e;
                    o = !1;
                    try {
                      document.execCommand('insertText', !1, t);
                    } catch (e) {
                      a.innerText += t;
                    }
                    if (
                      (a.dispatchEvent(new Event('input', { bubbles: !0 })),
                      console.log('[SyncPublish] Waiting for tag suggestions to render...'),
                      (await _(3e3)) && (await wait(200)),
                      B())
                    )
                      console.log(`[SyncPublish] Confirmed tag: #${e}`);
                    else {
                      console.log(
                        `[SyncPublish] Tag dropdown first item not found for: #${e}, appending space fallback`,
                      );
                      try {
                        document.execCommand('insertText', !1, ' ');
                      } catch (e) {
                        a.innerText += ' ';
                      }
                    }
                    await wait(400);
                  }
                }
                await randomDelay(500, 1e3);
              }
              if (e.autoCollection)
                try {
                  (console.log(
                    '[SyncPublish] Attempting to automatically select collection for Xiaohongshu...',
                  ),
                    showNotificationBanner('正在自动为您设置作品合集...'));
                  const t = (function () {
                    const e = document.querySelector('.collection-plugin-button');
                    if (e && e.getBoundingClientRect().height > 0) return e;
                    const t = [
                        '添加到合集',
                        '作品合集',
                        '选择合集',
                        '合集',
                        '专栏',
                        '添加到专栏',
                        '选择专栏',
                        '关联合集',
                      ],
                      o = document.querySelectorAll('div, span, p, button, a');
                    for (const e of o) {
                      const o = e.textContent.trim();
                      if (t.includes(o) && e.getBoundingClientRect().height > 0) {
                        return (
                          e.closest('[class*="select"]') ||
                          e.closest('[class*="dropdown"]') ||
                          e.closest('.red-select') ||
                          e
                        );
                      }
                    }
                    for (const e of o) {
                      const o = e.textContent.trim();
                      for (const n of t)
                        if (o.includes(n) && e.getBoundingClientRect().height > 0) {
                          return (
                            e.closest('[class*="select"]') ||
                            e.closest('[class*="dropdown"]') ||
                            e.closest('.red-select') ||
                            e
                          );
                        }
                    }
                    return document.querySelector(
                      '.collection-selector, [class*="collection"], [class*="column-select"]',
                    );
                  })();
                  if (t) {
                    (simulateClick(t),
                      await wait(500),
                      document.querySelector('.collection-plugin-popover') ||
                        document.querySelector('[class*="collection"] [class*="popover"]') ||
                        (console.log(
                          '[SyncPublish] Collection popover did not open, trying direct click...',
                        ),
                        t.click()),
                      await wait(1e3));
                    const o = await (async function (e) {
                      console.log('[SyncPublish] Waiting for collection items to render...');
                      const t = await (async function (e = 3e3) {
                        const t = Date.now();
                        for (; Date.now() - t < e;) {
                          const e = I();
                          if (e && e.length > 0) return e;
                          await wait(100);
                        }
                        return [];
                      })(4e3);
                      if (0 === t.length)
                        return (
                          console.warn(
                            '[SyncPublish] No visible collection items found in dropdown.',
                          ),
                          null
                        );
                      if (
                        (console.log(`[SyncPublish] Found ${t.length} visible collection items.`),
                        e && e.trim().length > 0)
                      ) {
                        const o = e.trim().toLowerCase();
                        console.log(
                          `[SyncPublish] Looking for collection matching keyword: "${o}"`,
                        );
                        for (const e of t) {
                          const t = e.querySelector('.item-label');
                          if (
                            (t ? t.textContent : e.textContent).trim().toLowerCase().includes(o)
                          ) {
                            const o = (t ? t.textContent : e.textContent).trim();
                            return (
                              console.log(
                                `[SyncPublish] Matched collection item: "${o}". Clicking it...`,
                              ),
                              simulateClick(e),
                              o
                            );
                          }
                        }
                        console.log(
                          `[SyncPublish] Keyword "${o}" did not match any collection. Falling back to the first collection.`,
                        );
                      }
                      const o = t[0],
                        n = o.querySelector('.item-label'),
                        r = (n ? n.textContent : o.textContent).trim();
                      return (
                        console.log(
                          `[SyncPublish] Selecting the default first collection item: "${r}". Clicking it...`,
                        ),
                        simulateClick(o),
                        r
                      );
                    })(e.collectionKeyword);
                    o
                      ? (console.log(
                          `[SyncPublish] Successfully selected Xiaohongshu collection item: "${o}"`,
                        ),
                        i('collection_selected', { name: o }))
                      : (console.warn(
                          '[SyncPublish] Failed to select a collection item from the dropdown.',
                        ),
                        simulateClick(t));
                  } else
                    console.warn(
                      '[SyncPublish] Add to Collection selector not found for Xiaohongshu.',
                    );
                } catch (e) {
                  console.error('[SyncPublish] Error setting collection for Xiaohongshu:', e);
                }
              if (e.schedulePublish && e.scheduleDatetime)
                try {
                  (console.log(
                    '[SyncPublish] Attempting to set scheduled publish time for Xiaohongshu:',
                    e.scheduleDatetime,
                  ),
                    showNotificationBanner('正在自动为您配置定时发布时间...'));
                  let t = T();
                  const o = document.querySelector('.post-time-wrapper input[type="checkbox"]'),
                    n = document.querySelector('.date-picker-container');
                  if (!(
                    (o && o.checked) ||
                    (n && n.getBoundingClientRect().height > 0) ||
                    (t && t.getBoundingClientRect().height > 0 && !t.disabled)
                  )) {
                    const e = (function () {
                      const e =
                        document.querySelector('.post-time-wrapper .d-switch') ||
                        document.querySelector('.post-time-wrapper .custom-switch-card') ||
                        document.querySelector('.post-time-wrapper .switch') ||
                        document.querySelector('.post-time-wrapper input[type="checkbox"]');
                      if (e && e.getBoundingClientRect().height > 0) return e;
                      const t = document.querySelectorAll('span, label, p, div');
                      for (const e of t)
                        if (
                          '定时发布' === e.textContent.trim() &&
                          e.getBoundingClientRect().height > 0
                        ) {
                          return (
                            e.closest('label') ||
                            e.closest('[class*="radio"]') ||
                            e.closest('[class*="switch"]') ||
                            e.closest('[class*="option"]') ||
                            e
                          );
                        }
                      for (const e of t)
                        if (
                          e.textContent.trim().includes('定时发布') &&
                          e.getBoundingClientRect().height > 0
                        ) {
                          return (
                            e.closest('label') ||
                            e.closest('[class*="radio"]') ||
                            e.closest('[class*="switch"]') ||
                            e.closest('[class*="option"]') ||
                            e
                          );
                        }
                      return (
                        document.querySelector('[class*="switch"]') ||
                        document.querySelector('.d-switch')
                      );
                    })();
                    if (e) {
                      if (
                        (console.log('[SyncPublish] Clicking schedule switch/radio option...'),
                        e.classList.contains('is-checked') ||
                          e.classList.contains('active') ||
                          'true' === e.getAttribute('aria-checked') ||
                          (o && o.checked))
                      )
                        console.log(
                          '[SyncPublish] Schedule option is already checked/enabled, skipping click.',
                        );
                      else {
                        simulateClick(e);
                        const t = Date.now();
                        let o = !1;
                        for (; Date.now() - t < 2e3;) {
                          if (
                            document.querySelector('.date-picker-container') ||
                            document.querySelector('[class*="date-picker"]')
                          ) {
                            o = !0;
                            break;
                          }
                          await wait(100);
                        }
                        if (!o) {
                          console.log(
                            '[SyncPublish] Date picker container not visible after simulateClick, trying direct element click...',
                          );
                          const t = e.querySelector('input') || e;
                          try {
                            t.click();
                          } catch (e) {}
                          await wait(1e3);
                        }
                      }
                      (console.log('[SyncPublish] Waiting for date input to render...'),
                        (t = await L(() => T(), 5e3)));
                    }
                  }
                  if (t) {
                    const o = e.scheduleDatetime.split('T'),
                      n = o[0];
                    let r = o[1] || '';
                    if (r.split(':').length > 2) {
                      const e = r.split(':');
                      r = `${e[0]}:${e[1]}`;
                    }
                    const c = await L(
                      () =>
                        (function () {
                          const e =
                            document.querySelector('.date-picker-container') ||
                            document.querySelector('.post-time-wrapper');
                          if (e) {
                            const t = Array.from(
                              e.querySelectorAll(
                                'input[type="text"], input:not([type]), input.d-text',
                              ),
                            ).filter((e) => 'checkbox' !== e.type && 'file' !== e.type);
                            if (t.length > 1) return t[1];
                          }
                          const t =
                            document.querySelector('.time-picker-container input') ||
                            document.querySelector('input[placeholder*="选择时间"]') ||
                            document.querySelector('input[placeholder*="时间"]') ||
                            document.querySelector('[class*="time"] input') ||
                            document.querySelector('input[class*="time"]');
                          if (t) return t;
                          const o =
                            document.querySelector('.post-time-wrapper') ||
                            document.querySelector('[class*="time"]') ||
                            document.querySelector('[class*="schedule"]');
                          if (o) {
                            const e = o.querySelectorAll('input[type="text"], input:not([type])');
                            if (e.length > 1) return e[1];
                            if (e.length > 0) return e[0];
                          }
                          const n = document.querySelectorAll('input');
                          for (const e of n) {
                            const t = e.placeholder || '';
                            if (
                              (t.includes('时') || t.includes('分') || t.includes('选择')) &&
                              e.getBoundingClientRect().height > 0
                            )
                              return e;
                          }
                          return null;
                        })(),
                      2e3,
                    );
                    if (c) {
                      (console.log('[SyncPublish] Setting split date and time values...'),
                        t.hasAttribute('readonly') && t.removeAttribute('readonly'),
                        simulateReactInput(t, n));
                      try {
                        t.focus();
                      } catch (e) {}
                      (t.dispatchEvent(new Event('input', { bubbles: !0 })),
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
                      } catch (e) {}
                      (t.dispatchEvent(new Event('blur', { bubbles: !0 })),
                        document.body.click(),
                        await wait(500),
                        c.hasAttribute('readonly') && c.removeAttribute('readonly'),
                        simulateReactInput(c, r));
                      try {
                        c.focus();
                      } catch (e) {}
                      (c.dispatchEvent(new Event('input', { bubbles: !0 })),
                        c.dispatchEvent(new Event('change', { bubbles: !0 })));
                      try {
                        (c.dispatchEvent(
                          new KeyboardEvent('keydown', {
                            bubbles: !0,
                            key: 'Enter',
                            keyCode: 13,
                            which: 13,
                          }),
                        ),
                          c.dispatchEvent(
                            new KeyboardEvent('keyup', {
                              bubbles: !0,
                              key: 'Enter',
                              keyCode: 13,
                              which: 13,
                            }),
                          ));
                      } catch (e) {}
                      (c.dispatchEvent(new Event('blur', { bubbles: !0 })),
                        document.body.click(),
                        await wait(500));
                    } else {
                      console.log('[SyncPublish] Setting combined datetime value...');
                      const e = `${n} ${r}`;
                      (t.hasAttribute('readonly') && t.removeAttribute('readonly'),
                        simulateReactInput(t, e));
                      try {
                        t.focus();
                      } catch (e) {}
                      (t.dispatchEvent(new Event('input', { bubbles: !0 })),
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
                      } catch (e) {}
                      (t.dispatchEvent(new Event('blur', { bubbles: !0 })),
                        document.body.click(),
                        await wait(500));
                    }
                    i('schedule_configured', { datetime: e.scheduleDatetime });
                  } else
                    console.warn(
                      '[SyncPublish] Xiaohongshu scheduled date input and switch not found.',
                    );
                } catch (e) {
                  console.error(
                    '[SyncPublish] Error setting scheduled publish for Xiaohongshu:',
                    e,
                  );
                }
              if (
                e.coverBlob &&
                !(await (async function (e, t = 3e5) {
                  const o = Date.now();
                  let n = 0,
                    r = '',
                    c = 'open_cover_modal';
                  for (; Date.now() - o < t;) {
                    n++;
                    const t = Math.floor((Date.now() - o) / 1e3);
                    showNotificationBanner(`正在等待小红书封面编辑器就绪（已等待 ${t} 秒）...`);
                    const s = await M('OPEN_COVER_MODAL');
                    if (
                      (console.log('[SyncPublish] Cover modal attempt result:', JSON.stringify(s)),
                      s && s.success)
                    ) {
                      (await wait(800), showNotificationBanner('正在上传并保存封面…'));
                      const t = await M('UPLOAD_COVER_IMAGE', {
                        coverDataUrl: e,
                      });
                      if (
                        (console.log(
                          '[SyncPublish] Cover upload attempt result:',
                          JSON.stringify(t),
                        ),
                        !0 === t?.success && 'cover_editor_saved' === t.step)
                      )
                        return (
                          console.log('[SyncPublish] Cover saved in editor.'),
                          showNotificationBanner('封面图片已保存。'),
                          i('cover_done', { step: t.step }),
                          !0
                        );
                      if (
                        ((c = (t && t.step) || 'cover_save_unconfirmed'),
                        (r =
                          (t && t.error) ||
                          (t && t.success ? 'cover_save_unconfirmed' : 'cover_upload_failed')),
                        !1 !== t?.success || !1 !== t.fatal)
                      )
                        return (
                          console.warn(
                            `[SyncPublish] Cover upload cannot be retried safely: step=${c}, error=${r}`,
                          ),
                          i('cover_failed', {
                            step: c,
                            error: r === c ? c : `${c}: ${r}`,
                            fatal: !0,
                          }),
                          !1
                        );
                    } else if (
                      ((c = (s && s.step) || 'open_cover_modal'),
                      (r = (s && s.error) || 'cover_modal_not_ready'),
                      s && !0 === s.fatal)
                    )
                      return (
                        console.warn(
                          `[SyncPublish] Cover editor cannot be retried safely: step=${c}, error=${r}`,
                        ),
                        i('cover_failed', {
                          step: c,
                          error: r === c ? c : `${c}: ${r}`,
                          fatal: !0,
                        }),
                        !1
                      );
                    (console.log(
                      `[SyncPublish] Cover is not ready (attempt ${n}): step=${c}, error=${r}. Retrying...`,
                    ),
                      i('cover_progress', {
                        attempt: n,
                        step: c,
                        error: r,
                        steps: [`第 ${n} 次：${c}（${r}），等待后重试`],
                        stepsEn: [`Attempt ${n}: ${c} (${r}). Waiting before retrying…`],
                      }),
                      await wait(2e3));
                  }
                  return (
                    console.warn(
                      `[SyncPublish] Timed out waiting to set cover: step=${c}, error=${r}`,
                    ),
                    i('cover_failed', {
                      step: c,
                      error: r === c ? c : `${c}: ${r || 'cover_setup_timeout'}`,
                      fatal: !1,
                    }),
                    !1
                  );
                })(e.coverBlob))
              ) {
                const e = '自定义封面上传或保存未完成，已暂停，请在发布页面检查封面。';
                return (
                  console.error('[SyncPublish] ' + e),
                  showNotificationBanner('⚠️ ' + e, 15e3),
                  void i('manual_required', {
                    reason: e,
                    reasonEn:
                      'Custom cover upload or save did not finish. Check the cover on the publishing page',
                  })
                );
              }
              if ((await P(e)) && (await S(e)))
                if ((i('form_filled'), e.autoPublish)) {
                  showNotificationBanner('正在等待视频上传/转码完成与发布按钮就绪...');
                  const o = await (async function (e = 3e5) {
                    const t = Date.now();
                    let o = 0;
                    for (
                      console.log('[SyncPublish] 正在实时监测发布按钮可点击状态...');
                      Date.now() - t < e;
                    ) {
                      const e = R();
                      if (e) {
                        let n = !1,
                          i = !1,
                          c = '';
                        if (e.__isShadowHostProxy) {
                          const e = await r();
                          e && e.found
                            ? ((n = e.disabled), (i = e.notReady), (c = e.text))
                            : ((n = !1), (i = !1), (c = '(待确认)'));
                        } else {
                          const t = e.hasAttribute('disabled') || e.disabled,
                            o = 'true' === e.getAttribute('aria-disabled'),
                            r =
                              'string' == typeof e.className
                                ? e.className
                                : e.getAttribute('class') || '',
                            s =
                              r.includes('disabled') ||
                              r.includes('is-disabled') ||
                              r.includes('ce-btn-disabled') ||
                              r.includes('btn-disabled');
                          ((n = t || o || s),
                            (i =
                              e.textContent.includes('发布中') ||
                              e.textContent.includes('转码中') ||
                              e.textContent.includes('上传中') ||
                              e.textContent.includes('处理中') ||
                              e.textContent.includes('请稍候') ||
                              e.textContent.includes('请稍后')),
                            (c = e.textContent.trim()));
                        }
                        if (!n && !i)
                          return (
                            console.log(
                              `[SyncPublish] 实时监测命中：发布按钮已可点击！btnText="${c}"`,
                            ),
                            e
                          );
                        {
                          const e = Date.now();
                          if (e - o >= 1e3) {
                            o = e;
                            const n = Math.floor((e - t) / 1e3);
                            showNotificationBanner(
                              `正在实时监测发布按钮（当前不可点击，已等待 ${n} 秒）...`,
                            );
                          }
                        }
                      } else {
                        const e = Date.now();
                        if (e - o >= 1e3) {
                          o = e;
                          const n = Math.floor((e - t) / 1e3);
                          showNotificationBanner(
                            `未找到发布按钮，正在等待页面渲染 (已等待 ${n} 秒)...`,
                          );
                        }
                      }
                      await wait(200);
                    }
                    return R();
                  })();
                  if (o) {
                    const n = !0 === o.__isShadowHostProxy,
                      r = n ? '(待MAIN world确认)' : o.textContent.trim(),
                      c = o.hasAttribute('disabled') || o.disabled,
                      l = o.className || '';
                    if (
                      (showNotificationBanner(
                        `🔍 找到发布按钮 [${r}]，发布按钮已可点击。正在执行发布...`,
                      ),
                      console.log(
                        `[SyncPublish] Found ready publish button [${r}]. Class: "${l}", disabled: ${c}, isShadowHostProxy: ${n}`,
                      ),
                      await randomDelay(1e3, 2e3),
                      !(await P(e, !0)))
                    )
                      return;
                    if (!(await S(e, !0))) return;
                    if (
                      (console.log(
                        '[SyncPublish-ClickDebug] Setting data-click-target="publish-button" on publishBtn:',
                        {
                          tagName: o.tagName,
                          className: o.className,
                          outerHTML: o.outerHTML ? o.outerHTML.substring(0, 300) : 'N/A',
                        },
                      ),
                      o.setAttribute('data-click-target', 'publish-button'),
                      (e.publishClicked = !0),
                      n)
                    )
                      console.log(
                        '[SyncPublish-ClickDebug] Skipping ISOLATED world click (shadow host proxy). Relying on MAIN world delegation...',
                      );
                    else {
                      console.log(
                        '[SyncPublish-ClickDebug] Clicking main publish button via ISOLATED world (First Layer)...',
                      );
                      try {
                        simulateClick(o);
                      } catch (e) {
                        console.warn(
                          '[SyncPublish-ClickDebug] Isolated world click simulation error:',
                          e,
                        );
                      }
                    }
                    (console.log(
                      '[SyncPublish-ClickDebug] Clicking main publish button via MAIN world delegation (Second Layer)...',
                    ),
                      s('XHS_CLICK_PUBLISH_BUTTON', 'publish-button'),
                      await wait(2e3));
                    const a =
                      document.querySelector('.cover-modal') ||
                      document.querySelector('.d-modal') ||
                      document.querySelector('[class*="modal"]') ||
                      document.querySelector('[class*="dialog"]') ||
                      document.querySelector('[role="dialog"]');
                    if (a && a.getBoundingClientRect().height > 0) {
                      (console.log(
                        '[SyncPublish] Confirmation dialog appeared after clicking publish, looking for confirm button inside...',
                      ),
                        showNotificationBanner('🔍 发现二次确认弹窗，正在寻找确认按钮...'));
                      const e = a.querySelectorAll(
                        'button, [role="button"], .el-button, .red, .primary, div, span',
                      );
                      let t = null;
                      const o = ['确定', '确认', '确认发布', '确定发布', '保存', '发送'];
                      for (const n of e) {
                        const e = n.textContent.trim();
                        for (const r of o)
                          if (
                            (e === r || (e.includes(r) && e.length < 10)) &&
                            n.getBoundingClientRect().height > 0
                          ) {
                            const e = n.className || '',
                              o = 'string' == typeof e ? e : n.getAttribute('class') || '';
                            if (
                              n.hasAttribute('disabled') ||
                              n.disabled ||
                              o.includes('disabled') ||
                              o.includes('is-disabled')
                            )
                              continue;
                            if (n.querySelector('button, [role="button"], input')) continue;
                            t = n;
                            break;
                          }
                        if (t) break;
                      }
                      if (t) {
                        const e = t.textContent.trim();
                        (showNotificationBanner(`🔍 找到确认按钮 [${e}]。触发双层模拟点击...`),
                          console.log(
                            `[SyncPublish] Clicking dialog confirm button [${e}] via Isolated + Main world...`,
                          ),
                          t.setAttribute('data-click-target', 'dialog-confirm-button'));
                        try {
                          simulateClick(t);
                        } catch (e) {
                          console.warn(
                            '[SyncPublish] Isolated world dialog confirm click error:',
                            e,
                          );
                        }
                        (s('XHS_CLICK_DIALOG_CONFIRM_BUTTON', 'dialog-confirm-button'),
                          await wait(2e3));
                      } else showNotificationBanner('⚠️ 未在确认弹窗中找到可用的“确认”按钮。');
                    }
                    if (
                      (showNotificationBanner('正在等待小红书服务器确认发布结果...'),
                      await (async function (e = 25e3) {
                        const t = Date.now();
                        for (
                          console.log('[SyncPublish] Waiting for publish success indicator...');
                          Date.now() - t < e;
                        ) {
                          const e = window.location.href;
                          if (
                            e.includes('/content/column') ||
                            e.includes('/content/manage') ||
                            e.includes('/content/index')
                          )
                            return (console.log('[SyncPublish] Redirect detected: ', e), !0);
                          const t = document.body.innerText,
                            o = [
                              '发布成功',
                              '定时成功',
                              '发表成功',
                              '定时发布成功',
                              '保存成功',
                              '发布作品成功',
                            ];
                          for (const e of o)
                            if (t.includes(e))
                              return (
                                console.log('[SyncPublish] Success keyword detected: ', e),
                                !0
                              );
                          const n = document.querySelectorAll(
                            '.el-message, .el-toast, [class*="message"], [class*="toast"]',
                          );
                          for (const e of n) {
                            const t = e.textContent.trim();
                            for (const e of o)
                              if (t.includes(e))
                                return (
                                  console.log('[SyncPublish] Success toast message detected: ', t),
                                  !0
                                );
                          }
                          await wait(500);
                        }
                        return (
                          console.warn(
                            '[SyncPublish] Timeout waiting for publish success indicator.',
                          ),
                          !1
                        );
                      })(25e3))
                    )
                      (i('published', {
                        confirmed: !0,
                        productNames: t.map((e) => e.query),
                      }),
                        showNotificationBanner('🎉 小红书作品已发布成功！', 1e4));
                    else {
                      const e =
                        '已执行发布操作，但尚未收到小红书发布成功确认，请在当前页面核对结果';
                      (console.warn('[SyncPublish] ' + e),
                        i('manual_required', {
                          reason: e,
                          reasonEn:
                            'Xiaohongshu has not confirmed publication. Check the result on the publishing page',
                          submissionUnconfirmed: !0,
                        }),
                        showNotificationBanner('⚠️ ' + e, 15e3));
                    }
                  } else
                    (showNotificationBanner(
                      '❌ 未找到可用的发布按钮，请检查页面内容或尝试手动发布。',
                      15e3,
                    ),
                      c('未找到可用的发布按钮，请手动点击发布。'));
                } else
                  showNotificationBanner(
                    '内容已自动填写，请检查无误后，手动点击页面底部的“发布”按钮！',
                    0,
                  );
            })(e.data);
          } catch (t) {
            c(t.message, !0 === e.data?.publishClicked);
          }
      })().catch((error) => {
        chrome.runtime
          .sendMessage({
            action: 'STATUS_UPDATE',
            platform: 'xiaohongshu',
            status: 'error',
            data: { error: error.message },
          })
          .catch(() => {});
      });
    }));
  let e = null,
    t = [],
    o = null,
    n = [];
  async function r() {
    try {
      const status = await chrome.runtime.sendMessage({ action: 'GET_XHS_PUBLISH_BUTTON_STATUS' });
      return status?.found ? status : null;
    } catch {
      return null;
    }
  }

  function i(e, t = {}) {
    chrome.runtime.sendMessage({
      action: 'STATUS_UPDATE',
      platform: 'xiaohongshu',
      status: e,
      data: t,
    });
  }
  function c(e, t = !1) {
    (i('error', { error: e, submissionUnconfirmed: t }),
      showNotificationBanner(`[小红书分发失败]: ${e}`));
  }
  function s(e, t) {
    (console.log(
      `[SyncPublish-ClickDebug] delegateToMainWorld called. type: "${e}", targetId: "${t}"`,
    ),
      chrome.runtime
        .sendMessage({
          action: 'EXECUTE_MAIN_WORLD_SCRIPT',
          scriptType: e,
          targetId: t,
        })
        .then((e) => {
          console.log(
            '[SyncPublish-ClickDebug] Background script delegation response received:',
            e,
          );
        })
        .catch((e) => {
          console.warn('[SyncPublish-ClickDebug] Background script delegation failed:', e.message);
        }));
  }
  function l(e) {
    return e.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
  }
  function a() {
    const e = Array.from(
      document.querySelectorAll('.publish-page-content-business-content'),
    ).filter(
      (e) =>
        C(e) &&
        Array.from(e.querySelectorAll('.button-group-item')).some(
          (e) => '店内商品' === e.textContent.trim(),
        ),
    );
    if (e.length > 1) throw new Error('存在多个店内商品设置区域，无法确认操作目标');
    return e[0] || null;
  }
  function u() {
    const e = a();
    if (!e) return null;
    const t = Array.from(e.querySelectorAll('.button-group-item')).find(
      (e) => '店内商品' === e.textContent.trim(),
    );
    if (!t?.classList.contains('active')) return null;
    const o = Array.from(e.querySelectorAll('.goods-selection-plugin')).filter(C);
    if (o.length > 1) throw new Error('存在多个店内商品列表，无法确认添加结果');
    return o[0] || null;
  }
  function d(e) {
    return !!e && Array.from(e.querySelectorAll('.goods-selection-plugin-loading')).some(C);
  }
  function h() {
    const e = Array.from(document.querySelectorAll('.multi-goods-selector-modal')).filter(C);
    if (e.length > 1) throw new Error('存在多个商品选择弹窗');
    if (e[0] && !e[0].textContent.includes('选择商品')) throw new Error('商品选择弹窗内容异常');
    return e[0] || null;
  }
  function f(e) {
    return (
      !e ||
      e.disabled ||
      e.hasAttribute('disabled') ||
      'true' === e.getAttribute('aria-disabled') ||
      ['disabled', 'd-checkbox-disabled', 'd-button-disabled', 'is-disabled'].some((t) =>
        e.classList.contains(t),
      )
    );
  }
  function g(e, t) {
    if (!C(e) || f(e)) throw new Error(`${t}不可用`);
    (e.scrollIntoView({ block: 'center', inline: 'nearest' }), e.click());
  }
  function m(e) {
    const t = e.querySelector('.sku-name')?.textContent.trim(),
      o = e.querySelector('.sku-id')?.textContent || '',
      n = /商品\s*ID\s*[:：]\s*([a-zA-Z0-9_-]+)/i.exec(o)?.[1],
      r = /规格\s*[:：]\s*(.*)/s.exec(o)?.[1].trim().replace(/\s+/g, ' ');
    if (!t || !n || !r) throw new Error('商品卡片缺少名称、商品 ID 或规格，无法核验');
    const i = e.querySelector('.sku-name')?.getAttribute('id');
    if (i && i !== n) throw new Error('商品卡片 ID 不一致');
    return { id: n, name: t, spec: r };
  }
  function p(e, t) {
    return e.id === t.id && e.name === t.name && e.spec === t.spec;
  }
  function w(e, t = !1) {
    if (!t && h()) return !1;
    const o = u();
    if (!o || d(o)) return !1;
    const n = Array.from(o.querySelectorAll('.draggable-good-card-container')).map(m);
    return n.length === e.length && n.every((t, o) => p(t, e[o]));
  }
  function y(e) {
    const t = e.querySelector('.goods-selected-footer'),
      o = /已选择\s*(\d+)\s*项/.exec(t?.textContent || '');
    if (!o) throw new Error('无法核验商品弹窗的已选择数量');
    return Number(o[1]);
  }
  async function b(e, o, r) {
    i('product_progress', {
      index: o,
      total: r,
      message: `正在等待店内商品列表并添加商品 ${o}/${r}：“${e}”…`,
      messageEn: `Waiting for the shop list to add product ${o}/${r}: “${e}”…`,
    });
    const c = await (async function (e = 1e4) {
        const o = Date.now() + e;
        let n = 'loading';
        for (; Date.now() < o;) {
          if (h()) throw new Error('等待添加商品时页面出现未完成的商品选择弹窗');
          const e = u();
          if (!e || d(e)) n = 'loading';
          else {
            if (!w(t)) throw new Error('当前已添加商品与本次任务不一致');
            const o = Array.from(e.querySelectorAll('button, a, .operation-addButton')).filter(
              (e) => /^(?:\+\s*)?添加商品$/.test(e.textContent.trim()) && C(e),
            );
            if (o.length > 1) throw new Error('店内商品存在多个“添加商品”入口，无法确认操作目标');
            if (((n = o.length ? 'disabled' : 'missing'), 1 === o.length && !f(o[0]))) {
              g(o[0], '添加商品按钮');
              const e = await q(h, 5e3);
              if (!e) throw new Error('未出现店内商品选择弹窗');
              return e;
            }
          }
          await wait(100);
        }
        if ('disabled' === n)
          throw new Error('店内商品“添加商品”入口持续禁用，请检查店铺权限或商品数量限制');
        if ('missing' === n) throw new Error('店内商品“添加商品”入口加载超时');
        throw new Error('店内商品列表加载超时');
      })(),
      s = c.querySelector('#goods-selector-tab-1');
    if (!s || !s.closest('.d-tabs-header')?.classList.contains('active'))
      throw new Error('店内商品弹窗未处于普通商品分类，请手动确认');
    if (y(c) !== t.length) throw new Error('商品选择弹窗包含未确认的商品');
    const a = await (async function (e, t) {
      const o = e.querySelector('input[placeholder="搜索商品ID 或 商品名称"]');
      if (!o || f(o)) throw new Error('未找到可用的店内商品搜索框');
      (o.focus(), simulateReactInput(o, t), await wait(800));
      const n = Date.now() + 1e4;
      let r = null,
        i = 0;
      for (; Date.now() < n;) {
        if (h() !== e || o.value !== t) throw new Error('商品搜索窗口或搜索词发生变化');
        const n = e.querySelector('.goods-list-loading');
        if (n && C(n)) {
          ((r = null), await wait(100));
          continue;
        }
        const c = e.querySelector('.goods-list-normal'),
          s = c && C(c) ? Array.from(c.querySelectorAll('.good-card-container')).filter(C) : [],
          a = ['.goods-list-search-empty', '.goods-list-empty']
            .map((t) => e.querySelector(t))
            .filter(C),
          u = a.find((e) =>
            /无权限|没有权限|权限不足|权限异常|未授权|授权(?:失效|过期|失败)|未登录|请(?:先|重新)?登录|登录(?:状态)?(?:已)?(?:失效|过期|失败|异常)|(?:加载|请求|搜索|查询)(?:失败|异常)|网络(?:错误|异常)|服务(?:暂时?|当前)?不可用/.test(
              e.textContent || '',
            ),
          );
        if (u) throw new Error(`店内商品搜索异常：${u.textContent.trim()}`);
        const d = a.length > 0,
          f = s.map((e) => ({ card: e, ...m(e) })),
          g =
            JSON.stringify(
              f.map(({ id: e, name: t, spec: o }) => ({
                id: e,
                name: t,
                spec: o,
              })),
            ) +
            ':' +
            d;
        g !== r && ((r = g), (i = Date.now()));
        const p = l(t);
        if (
          ((f.length > 0 && f.every((e) => l(e.name).includes(p))) || (!f.length && d)) &&
          Date.now() - i >= 500
        ) {
          if (!f.length) return null;
          const e = f.filter((e) => e.name === t.trim());
          if (1 === e.length) return e[0];
          if (e.length > 1)
            throw new Error(`商品名“${t}”匹配到多个商品，请填写完整商品名或手动选择`);
          const o = f.filter((e) => l(e.name) === p);
          if (1 === o.length) return o[0];
          if (o.length > 1 || f.length > 1)
            throw new Error(`商品名“${t}”匹配到多个商品，请填写完整商品名或手动选择`);
          return f[0];
        }
        await wait(100);
      }
      throw new Error(`店内商品“${t}”搜索超时，无法确认搜索结果`);
    })(c, e);
    if (!a)
      return (
        await (async function (e) {
          if (h() !== e || y(e) !== t.length || !w(t, !0))
            throw new Error('跳过商品前已选商品发生变化，请手动确认');
          let o = Array.from(
              e.querySelectorAll(
                '.d-modal-close, button[aria-label="关闭"], button[aria-label="Close"], [role="button"][aria-label="关闭"], [role="button"][aria-label="Close"]',
              ),
            ).filter(C),
            n = '商品选择弹窗关闭按钮';
          if (
            (o.length ||
              (o = Array.from(e.querySelectorAll('.goods-selected-footer button')).filter(
                (e) => /^(取消|关闭)$/.test(e.textContent.trim()) && C(e),
              )),
            o.length ||
              ((o = Array.from(e.querySelectorAll('.goods-selected-footer button')).filter(
                (e) => '保存' === e.textContent.trim() && C(e),
              )),
              (n = '商品选择弹窗保存按钮')),
            1 !== o.length)
          )
            throw new Error('未找到唯一可用的商品选择弹窗关闭入口');
          if ((g(o[0], n), !(await q(() => w(t), 5e3))))
            throw new Error('跳过商品后弹窗未关闭或已添加商品发生变化');
        })(c),
        n.push(e),
        void i('product_skipped', { index: o, total: r, shortTitle: e })
      );
    if (t.some((e) => e.id === a.id))
      throw new Error(`商品名“${e}”与已添加商品指向同一商品，请合并重复配置`);
    const b = a.card.querySelector('input[type="checkbox"]'),
      S = a.card.querySelector('.good-selected');
    if (!b || b.checked || f(b)) throw new Error(`商品“${a.name}”无法勾选或已被意外选中`);
    if (
      (g(S, `商品“${a.name}”选择控件`),
      !(await q(() => {
        if (h() !== c) return !1;
        const e = Array.from(c.querySelectorAll('.good-card-container')).find((e) => p(m(e), a));
        return e?.querySelector('input[type="checkbox"]')?.checked && y(c) === t.length + 1;
      }, 3e3)))
    )
      throw new Error(`商品“${a.name}”勾选结果未确认`);
    const k = Array.from(c.querySelectorAll('.goods-selected-footer button')).filter(
      (e) => '保存' === e.textContent.trim() && C(e),
    );
    if (1 !== k.length) throw new Error('未找到商品选择弹窗的保存按钮');
    g(k[0], '商品保存按钮');
    const E = [...t, { id: a.id, name: a.name, spec: a.spec, query: e }];
    if (!(await q(() => w(E), 5e3)))
      throw new Error(`商品“${a.name}”保存后未回显正确的名称、商品 ID 和规格`);
    t = E;
  }
  async function S(e, r = !1) {
    try {
      const c = (function (e) {
        const t = e.platformOptions?.xiaohongshu?.productNames;
        if (void 0 === t) return [];
        if (!Array.isArray(t) || t.some((e) => 'string' != typeof e))
          throw new Error('小红书店内商品名称设置无效');
        const o = new Map();
        for (const e of t) {
          const t = e.trim();
          t && !o.has(t) && o.set(t, t);
        }
        if (o.size > 18) throw new Error('小红书每条作品最多添加 18 个店内商品');
        return Array.from(o.values());
      })(e);
      if (null !== o) {
        if (
          !(function (e) {
            if (!o || e.length !== o.length || e.some((e, t) => e !== o[t])) return !1;
            if (new Set(n).size !== n.length || n.some((e) => !o.includes(e))) return !1;
            const r = o.filter((e) => !n.includes(e));
            return r.length === t.length && r.every((e, o) => e === t[o].query);
          })(c) ||
          (c.length && !w(t))
        )
          throw new Error(
            r
              ? '发布前店内商品与本次作品设置不一致'
              : '商品配置执行中断或发生变化，请手动确认已添加商品',
          );
        return !0;
      }
      if (r) {
        if (c.length) throw new Error('发布前店内商品与本次作品设置不一致');
        return !0;
      }
      if (((o = [...c]), !c.length)) return !0;
      if (h()) throw new Error('页面已有未完成的商品选择弹窗');
      const s = await q(a, 5e3);
      if (!s) throw new Error('未找到“店内商品”入口，请确认当前账号具备店铺商品权限');
      const l = Array.from(s.querySelectorAll('.button-group-item')).find(
        (e) => '店内商品' === e.textContent.trim(),
      );
      (l.classList.contains('active') || g(l, '店内商品选项'),
        i('product_progress', {
          message: '正在等待小红书店内商品列表加载…',
          messageEn: 'Waiting for Xiaohongshu shop products to load…',
        }));
      const f = await q(() => {
        const e = u();
        return e && !d(e) ? e : null;
      }, 1e4);
      if (!f) throw new Error('店内商品列表加载超时，请检查店铺商品权限');
      if (f.querySelectorAll('.draggable-good-card-container').length)
        throw new Error('页面已有商品，请手动确认，避免重复或错误关联');
      for (let e = 0; e < c.length; e++) await b(c[e], e + 1, c.length);
      return (i('products_configured', { count: t.length, skippedCount: n.length }), !0);
    } catch (e) {
      const t = `${e.message}，已停止自动发布，请在小红书页面手动确认`;
      return (
        showNotificationBanner('⚠️ ' + t, 15e3),
        i('manual_required', {
          reason: t,
          reasonEn: `Automatic publishing stopped. Check the Xiaohongshu page: ${e.message}`,
        }),
        !1
      );
    }
  }
  function C(e) {
    if (!e) return !1;
    const t = e.getBoundingClientRect(),
      o = window.getComputedStyle(e);
    return t.width > 0 && t.height > 0 && 'hidden' !== o.visibility && 'none' !== o.display;
  }
  async function q(e, t = 5e3) {
    const o = Date.now() + t;
    for (; Date.now() < o;) {
      const t = e();
      if (t) return t;
      await wait(100);
    }
    return null;
  }
  function k(e) {
    return (
      !e ||
      e.disabled ||
      'true' === e.getAttribute('aria-disabled') ||
      e.classList.contains('disabled') ||
      e.classList.contains('d-switch-disabled')
    );
  }
  function E() {
    for (const e of document.querySelectorAll('.original-wrapper, .custom-switch-card')) {
      const t = e.querySelector('.custom-switch-text-content > span');
      if (!t || '原创声明' !== t.textContent.trim() || !C(e)) continue;
      const o = e.querySelector('input[type="checkbox"]'),
        n = e.querySelector('.d-switch');
      if (o && C(n)) return { input: o, target: n };
    }
    return null;
  }
  function v() {
    return (
      Array.from(document.querySelectorAll('.d-modal, [role="dialog"]')).find(
        (e) =>
          C(e) && e.querySelector('.originalContainer') && e.textContent.includes('原创声明须知'),
      ) || null
    );
  }
  function A(e) {
    if (k(e)) throw new Error('原创声明控件不可用');
    (e.scrollIntoView({ block: 'center', inline: 'nearest' }), e.click());
  }
  function x(e) {
    const t = E();
    return !!t && t.input.checked === e && !v();
  }
  async function P(e, t = !1) {
    const o = e.platformOptions?.xiaohongshu?.originalDeclaration;
    if (void 0 === o) return !0;
    try {
      if ('boolean' != typeof o) throw new Error('原创声明设置无效');
      if (t) {
        if (!x(o)) throw new Error('发布前原创声明状态与面板设置不一致');
      } else
        await (async function (e) {
          let t = await q(E, 5e3);
          if (!t) throw new Error('未找到小红书“原创声明”开关');
          let o = v();
          if (!e && o) {
            const e = o.querySelector('.d-modal-close');
            if (!e) throw new Error('无法关闭原创声明弹窗');
            if ((A(e), !(await q(() => !v(), 3e3)))) throw new Error('原创声明弹窗未关闭');
            if (((t = E()), (o = null), !t)) throw new Error('未找到小红书“原创声明”开关');
          }
          if (!o && t.input.checked === e) return;
          if (!o) {
            if (k(t.input)) throw new Error('原创声明开关不可用');
            if ((A(t.target), !e)) {
              if (!(await q(() => x(!1), 3e3))) throw new Error('未能关闭原创声明');
              return;
            }
            if (((o = await q(v, 3e3)), !o))
              throw new Error('未出现原创声明确认弹窗，无法确认声明是否完成');
          }
          const n = Array.from(o.querySelectorAll('.d-checkbox')).find((e) =>
              e.textContent.includes('原创声明须知'),
            ),
            r = n && n.querySelector('input[type="checkbox"]');
          if (!r) throw new Error('未找到《原创声明须知》勾选框');
          if (!r.checked) {
            if (k(r)) throw new Error('原创声明须知勾选框不可用');
            A(n);
          }
          const i = await q(() => {
            const e = v();
            if (!e) return null;
            const t = Array.from(e.querySelectorAll('.d-checkbox')).find((e) =>
              e.textContent.includes('原创声明须知'),
            );
            return t?.querySelector('input[type="checkbox"]')?.checked
              ? Array.from(e.querySelectorAll('button')).find(
                  (e) => '声明原创' === e.textContent.trim() && C(e) && !k(e),
                )
              : null;
          }, 3e3);
          if (!i) throw new Error('原创声明确认按钮不可用');
          if ((A(i), !(await q(() => x(!0), 5e3)))) throw new Error('原创声明未确认成功');
        })(o);
      return !0;
    } catch (e) {
      const t = `${e.message}，已停止自动发布，请在小红书页面手动确认`;
      return (
        showNotificationBanner('⚠️ ' + t, 15e3),
        i('manual_required', {
          reason: t,
          reasonEn: `Automatic publishing stopped. Check the Xiaohongshu page: ${e.message}`,
        }),
        !1
      );
    }
  }
  function $(e) {
    if ((e.focus(), void 0 !== window.getSelection && void 0 !== document.createRange)) {
      const t = document.createRange();
      (t.selectNodeContents(e), t.collapse(!1));
      const o = window.getSelection();
      (o.removeAllRanges(), o.addRange(t));
    }
  }
  function B() {
    const e = [
      '[class*="topic-suggest"]',
      '[class*="topicItem"]',
      '.topic-item',
      '.suggest-item',
      '[class*="suggest"] [class*="item"]',
    ];
    for (const t of e) {
      const e = document.querySelectorAll(t);
      if (e.length > 0)
        for (const t of e) if (t.getBoundingClientRect().height > 0) return (simulateClick(t), !0);
    }
    const t = document.querySelectorAll('div, li, span');
    for (const e of t) {
      const t = e.getBoundingClientRect();
      if (t.height > 0 && t.width > 0) {
        const t = e.textContent.trim();
        if (t.startsWith('#') && t.includes('浏览') && t.length < 50) return (simulateClick(e), !0);
      }
    }
    return !1;
  }
  async function _(e = 3e3) {
    const t = Date.now(),
      o = [
        '[class*="topic-suggest"]',
        '[class*="topicItem"]',
        '.topic-item',
        '.suggest-item',
        '[class*="suggest"] [class*="item"]',
      ];
    for (; Date.now() - t < e;) {
      for (const e of o) {
        const t = document.querySelectorAll(e);
        for (const e of t) if (e.getBoundingClientRect().height > 0) return !0;
      }
      const e = document.querySelectorAll('div, li, span');
      for (const t of e) {
        const e = t.getBoundingClientRect();
        if (e.height > 0 && e.width > 0) {
          const e = t.textContent.trim();
          if (e.startsWith('#') && e.includes('浏览') && e.length < 50) return !0;
        }
      }
      await wait(100);
    }
    return !1;
  }
  function D() {
    return (
      document.querySelector('input[placeholder*="填写标题"]') ||
      document.querySelector('.title-input input') ||
      document.querySelector('input[maxlength="20"]') ||
      document.querySelector('.title-container input')
    );
  }
  function N() {
    return (
      document.querySelector('#post-textarea') ||
      document.querySelector('div[contenteditable="true"]') ||
      document.querySelector('.post-textarea') ||
      document.querySelector('.content-textarea div[contenteditable="true"]')
    );
  }
  function R() {
    function e(e) {
      let t = e.getRootNode();
      return !(
        (t && t.host && 'xhs-publish-btn' === t.host.tagName.toLowerCase()) ||
        e.closest('.publish-page-publish-btn') ||
        e.closest('xhs-publish-btn') ||
        (!(
          e.closest('.post-time-wrapper') ||
          e.closest('.date-picker-container') ||
          e.closest('.schedule-settings') ||
          e.closest('.schedule-options') ||
          e.closest('.schedule-picker') ||
          e.closest('[class*="time-wrapper"]') ||
          e.closest('[class*="date-picker"]')
        ) &&
          !(
            e.closest('aside, nav, header') ||
            e.closest('[class*="sidebar"]') ||
            e.closest('[class*="navbar"]') ||
            e.closest('[class*="header"]') ||
            e.closest('[class*="aside"]')
          ))
      );
    }
    const t = ['发布', '定时发布', '确认发布', '立即发布', '确认定时发布', '提交'],
      o =
        document.querySelector('.publish-page-publish-btn') ||
        document.querySelector('xhs-publish-btn');
    if (o) {
      const e =
        o.tagName && 'xhs-publish-btn' === o.tagName.toLowerCase()
          ? o
          : o.querySelector('xhs-publish-btn');
      if (e) {
        const o = e.shadowRoot || e,
          n = o.querySelectorAll('button, .ce-btn, [role="button"]');
        for (const e of n)
          if (e.getBoundingClientRect().height > 0) {
            const o = e.textContent.trim();
            for (const n of t) if (o === n) return e;
          }
        const r = o.querySelectorAll('div, span');
        for (const e of r)
          if (e.getBoundingClientRect().height > 0) {
            const o = e.textContent.trim();
            for (const n of t) if (o === n) return e;
          }
        if (!e.shadowRoot && e.getBoundingClientRect().height > 0)
          return (
            console.log(
              '[SyncPublish] Shadow DOM is closed, returning xhs-publish-btn host element as proxy.',
            ),
            (e.__isShadowHostProxy = !0),
            e
          );
      } else {
        const e = o.querySelectorAll('button, .ce-btn, [role="button"]');
        for (const o of e)
          if (o.getBoundingClientRect().height > 0) {
            const e = o.textContent.trim();
            for (const n of t) if (e === n) return o;
          }
      }
    }
    const n = [
      'button.ce-btn.bg-red',
      'xhs-publish-btn button',
      'xhs-publish-btn .ce-btn',
      'button.ce-btn',
      'button',
      '[role="button"]',
      '.publish-btn',
      '.btn-publish',
      '.el-button',
      '.ce-btn',
      '.submit-btn',
    ];
    for (const o of n) {
      const n = document.querySelectorAll(o);
      for (const o of n)
        if (!e(o) && o.getBoundingClientRect().height > 0) {
          const e = o.textContent.trim();
          for (const n of t) if (e === n) return o;
        }
    }
    const r = document.querySelectorAll('.ce-btn');
    for (const o of r)
      if (!e(o) && o.getBoundingClientRect().height > 0) {
        const e = o.textContent.trim();
        for (const n of t) if (e === n) return o;
      }
    const i = document.querySelectorAll('button');
    for (const t of i) {
      if (e(t)) continue;
      const o = t.textContent.trim();
      if (
        o.includes('发布') &&
        !o.includes('草稿') &&
        o.length < 10 &&
        t.getBoundingClientRect().height > 0
      )
        return t;
    }
    return null;
  }
  function T() {
    const e =
      document.querySelector('.date-picker-container') ||
      document.querySelector('.post-time-wrapper');
    if (e) {
      const t = Array.from(
        e.querySelectorAll('input[type="text"], input:not([type]), input.d-text'),
      ).filter((e) => 'checkbox' !== e.type && 'file' !== e.type);
      if (t.length > 0) return t[0];
    }
    const t =
      document.querySelector('.d-datepicker-input-filter') ||
      document.querySelector('.date-picker-container input') ||
      document.querySelector('.date-picker-container .d-datepicker-input-filter');
    if (t) {
      return t.querySelector('input') || t;
    }
    const o =
      document.querySelector('.date-picker-container input') ||
      document.querySelector('input[placeholder*="选择日期"]') ||
      document.querySelector('input[placeholder*="日期"]') ||
      document.querySelector('[class*="date"] input') ||
      document.querySelector('input[class*="date"]');
    if (o) return o;
    const n =
      document.querySelector('.post-time-wrapper') ||
      document.querySelector('[class*="time"]') ||
      document.querySelector('[class*="schedule"]');
    if (n) {
      const e = n.querySelectorAll('input[type="text"], input:not([type])');
      if (e.length > 0) return e[0];
    }
    const r = document.querySelectorAll('input');
    for (const e of r) {
      const t = e.placeholder || '';
      if (
        (t.includes('年') || t.includes('月') || t.includes('日') || t.includes('选择')) &&
        e.getBoundingClientRect().height > 0
      )
        return e;
    }
    return null;
  }
  function I() {
    const e = document.querySelectorAll('.collection-plugin-popover .item');
    if (e.length > 0) {
      const t = Array.from(e).filter((e) => e.getBoundingClientRect().height > 0);
      if (t.length > 0) return t;
    }
    const t = [
      '.collection-plugin-popover',
      '[class*="dropdown"]',
      '[class*="popover"]',
      '[class*="select-dropdown"]',
      '[class*="menu"]',
      '[class*="list-container"]',
      '[class*="select-menu"]',
      '.select-options',
    ];
    let o = [];
    for (const e of t) {
      const t = document.querySelectorAll(e);
      for (const e of t) e.getBoundingClientRect().height > 0 && o.push(e);
    }
    let n = [];
    for (const e of o) {
      const t = e.querySelectorAll('li, [class*="item"], [class*="option"], div');
      for (const o of t)
        o.getBoundingClientRect().height > 0 &&
          o.textContent.trim().length > 0 &&
          o !== e &&
          n.push(o);
    }
    if (0 === n.length) {
      const e = [
        '[class*="collection-item"]',
        '[class*="dropdown-item"]',
        '[class*="select-option"]',
        '[class*="option-item"]',
        '.select-option',
        '[class*="select"] [class*="option"]',
        '[class*="Dropdown"] [class*="option"]',
        '[class*="Select"] [class*="option"]',
        'li[class*="select"]',
        'li[class*="option"]',
      ];
      for (const t of e) {
        const e = Array.from(document.querySelectorAll(t)).filter(
          (e) => e.getBoundingClientRect().height > 0 && e.textContent.trim().length > 0,
        );
        if (e.length > 0) {
          n = e;
          break;
        }
      }
    }
    if (0 === n.length) {
      const e = document.querySelectorAll('div, li');
      for (const t of e) {
        const e = t.getBoundingClientRect();
        if (e.height > 0 && e.width > 0 && t.textContent.trim().length > 0) {
          const e = t.parentElement;
          e &&
            (e.className.includes('select') ||
              e.className.includes('dropdown') ||
              e.className.includes('popover') ||
              e.className.includes('menu')) &&
            n.push(t);
        }
      }
    }
    return n;
  }
  async function L(e, t = 5e3) {
    const o = Date.now();
    for (; Date.now() - o < t;) {
      const t = e();
      if (t) {
        if ('INPUT' === t.tagName && 'file' === t.type) return t;
        if (t.getBoundingClientRect().height > 0) return t;
      }
      await wait(100);
    }
    return null;
  }
  function M(e, t = {}) {
    return new Promise((o) => {
      chrome.runtime.sendMessage({ action: e, ...t }, (e) => {
        chrome.runtime.lastError
          ? o({ success: !1, error: chrome.runtime.lastError.message })
          : o(e || { success: !1, error: 'no_response' });
      });
    });
  }
})();
