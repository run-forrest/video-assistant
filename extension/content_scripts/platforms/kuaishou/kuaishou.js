!(async function () {
  function t(t, e = {}) {
    chrome.runtime.sendMessage({
      action: 'STATUS_UPDATE',
      platform: 'kuaishou',
      status: t,
      data: e,
    });
  }
  function e() {
    const t = Array.from(document.querySelectorAll('input[type="file"]'));
    let e =
        t.find((t) => {
          const e = (t.getAttribute('accept') || '').toLowerCase();
          return e.includes('video') || e.includes('mp4') || '' === e;
        }) ||
        t[0] ||
        null,
      n = document.querySelector(
        '.ant-upload-drag, .ant-upload, [class*="upload-dragger"], [class*="uploadDragger"], [class*="upload-card"], [class*="uploadCard"]',
      );
    if (!n) {
      const t = Array.from(document.querySelectorAll('div, section, main, [class*="card"]'));
      for (const e of t) {
        if (
          e.closest(
            'nav, header, [role="tablist"], [role="tab"], .ant-tabs-nav, [class*="tab-bar"], [class*="navbar"]',
          )
        )
          continue;
        const t = e.textContent || '';
        if (t.includes('拖拽视频到此处') || (t.includes('点击上传') && t.includes('视频'))) {
          const t = e.getBoundingClientRect();
          if (t.width > 150 && t.height > 80 && t.top > 60) {
            n = e;
            break;
          }
        }
      }
    }
    let r = null;
    const o = Array.from(
      document.querySelectorAll(
        'button, div[role="button"], div[class*="button"], div[class*="btn"]',
      ),
    );
    for (const t of o) {
      if (
        t.closest(
          'nav, header, [role="tablist"], [role="tab"], .ant-tabs-nav, [class*="tab-bar"], [class*="navbar"]',
        )
      )
        continue;
      const e = (t.textContent || '').trim();
      if ('上传视频' === e || '点击上传' === e || '选择视频' === e) {
        const e = t.getBoundingClientRect();
        if (e.width > 40 && e.height > 20 && e.top > 80) {
          r = t;
          break;
        }
      }
    }
    return { fileInput: e, dropContainer: n, uploadBtn: r };
  }
  async function n(t = 15e3) {
    const n = Date.now();
    for (; Date.now() - n < t;) {
      const t = e();
      if (t.fileInput || t.dropContainer || t.uploadBtn) return t;
      await wait(300);
    }
    return e();
  }
  async function r(t, e) {
    const { fileInput: n, dropContainer: r, uploadBtn: o } = t;
    let i = !1;
    return (
      n &&
        (console.log('[SyncPublish] Injecting video file into input[type="file"]...'),
        (await simulateDragAndDrop(n, e.videoBlob, e.fileName, e.fileType)) && (i = !0)),
      r &&
        r !== n &&
        (console.log('[SyncPublish] Dispatching drag-and-drop to upload container...'),
        (await simulateDragAndDrop(r, e.videoBlob, e.fileName, e.fileType)) && (i = !0)),
      o &&
        o !== n &&
        o !== r &&
        (console.log('[SyncPublish] Dispatching drag-and-drop to upload button...'),
        await simulateDragAndDrop(o, e.videoBlob, e.fileName, e.fileType)),
      i
    );
  }
  function o() {
    if (d()) return !1;
    const t = document.body.innerText || '';
    if (t.includes('上传成功') || t.includes('重新上传') || t.includes('发布作品')) return !1;
    const { dropContainer: n, uploadBtn: r } = e();
    return !!(n || (r && r.getBoundingClientRect().height > 0));
  }
  function i(t) {
    if (!t || !1 === t.isConnected) return !1;
    const e = t.getBoundingClientRect(),
      n = getComputedStyle(t);
    return (
      e.width > 0 &&
      e.height > 0 &&
      'none' !== n.display &&
      'hidden' !== n.visibility &&
      '0' !== n.opacity
    );
  }
  function l() {
    const t = document.querySelector('#preview-tours');
    if (!i(t)) return { complete: !1, progress: null, error: '' };
    const e = Array.from(t.querySelectorAll('*'))
        .filter(
          (t) =>
            !t.children.length &&
            i(t) &&
            !t.closest('[class*="info-desc"], [class*="info-userinfo"]'),
        )
        .map((t) => (t.innerText || t.textContent || '').trim())
        .filter(Boolean),
      n = e
        .filter((t) => /^\d{1,3}(?:\.\d+)?%$/.test(t))
        .map((t) => Number(t.slice(0, -1)))
        .filter((t) => t >= 0 && t <= 100),
      r = n.length ? Math.min(...n) : null,
      o =
        e.find((t) =>
          /(?:^|\s)(?:视频)?(?:上传失败|上传出错|上传异常)(?=$|[：:，,。\s])/.test(t),
        ) || '',
      l = e.some((t) =>
        /(?:^|\s)(?:视频)?(?:上传中|正在上传|处理中|转码中|正在处理)(?=$|[：:，,。\s])/.test(t),
      );
    if (o || l || (null !== r && r < 100)) return { complete: !1, progress: r, error: o };
    const c = t.querySelector('[class*="preview-header"]'),
      a =
        c && i(c)
          ? Array.from(c.querySelectorAll('span'))
              .filter(i)
              .map((t) => (t.innerText || t.textContent || '').trim())
          : [],
      s = t.querySelector('[class*="preview-video"] video');
    return {
      complete:
        a.includes('预览封面') &&
        a.includes('预览作品') &&
        i(s) &&
        !!(s.currentSrc || s.getAttribute('src') || '').trim(),
      progress: r,
      error: '',
    };
  }
  function c(t) {
    return String(t || '')
      .replace(/\r\n?/g, '\n')
      .replace(/\u00a0/g, ' ')
      .trimEnd();
  }
  function a(t, e) {
    if (c(t.innerText ?? t.textContent) === e) return !0;
    let n = '';
    for (const e of t.childNodes)
      if (e.nodeType === Node.TEXT_NODE) n += e.textContent;
      else {
        if ('BR' !== e.nodeName) return !1;
        n += '\n';
      }
    return c(n) === e;
  }
  function s(t) {
    let e = '';
    for (const n of t.childNodes) n.nodeType === Node.TEXT_NODE && (e += n.textContent);
    return e;
  }
  function u() {
    const t = Array.from(document.querySelectorAll('div'));
    for (const e of t)
      if ('发布' === (e.textContent ? e.textContent.trim() : '')) {
        const t = e.getBoundingClientRect();
        if (t.width > 0 && t.height > 0 && t.top > 0) return e;
      }
    const e = Array.from(document.querySelectorAll('button'));
    for (const t of e)
      if ('发布' === (t.textContent ? t.textContent.trim() : '')) {
        const e = t.getBoundingClientRect();
        if (e.width > 0 && e.height > 0 && e.top > 0) return t;
      }
    return null;
  }
  function d() {
    return (
      document.querySelector('#work-description-edit') ||
      document.querySelector('[id="work-description-edit"]')
    );
  }
  function f() {
    return d() || document.querySelector('div[contenteditable="true"]');
  }
  (console.log('[SyncPublish] Kuaishou automation script injected.'),
    chrome.runtime.sendMessage({
      action: 'CONTENT_SCRIPT_READY',
      platform: 'kuaishou',
    }),
    chrome.runtime.onMessage.addListener((e, sender, respond) => {
      if (sender.id !== chrome.runtime.id || e.action !== 'EXECUTE_PUBLISH') return;
      respond({ status: 'accepted' });
      (async () => {
        if (sender.id !== chrome.runtime.id) return;
        if ('EXECUTE_PUBLISH' === e.action)
          try {
            await (async function (e) {
              (t('start'),
                (e = resolvePublishBlobs(e)),
                console.log('[SyncPublish] Locating Kuaishou video upload elements...'));
              const d = await n(15e3),
                { fileInput: h, dropContainer: P, uploadBtn: R } = d;
              if (!h && !P && !R)
                throw new Error(
                  '未找到快手视频上传框，请确保已打开快手创作者服务平台视频发布页面。',
                );
              if ((t('uploading', { progress: 0 }), !(await r(d, e))))
                throw new Error('无法注入视频文件到快手页面。');
              t('uploading', { progress: 10 });
              let D = !1,
                N = 0,
                M = 10,
                I = 0;
              for (; !D && N < 180;) {
                (await wait(1e3), N++);
                const i = l();
                if (i.error) throw new Error(`快手视频上传未完成：${i.error}，请检查页面后重试。`);
                if (null !== i.progress) {
                  const e = i.progress;
                  e > M && e < 100 && ((M = e), t('uploading', { progress: e }));
                }
                if (N >= 2 && i.complete) {
                  D = !0;
                  try {
                    sessionStorage.removeItem('__ksPublishReloadCount');
                  } catch (t) {}
                  (t('uploading', { progress: 100 }), t('upload_complete'));
                  break;
                }
                if ((6 === N || 11 === N) && M <= 10 && o() && I < 2) {
                  (I++,
                    console.warn(
                      `[SyncPublish] 检测到页面仍停留在上传界面，执行第 ${I} 次重试注入视频...`,
                    ),
                    t('uploading', { progress: 5, retrying: !0 }));
                  const o = await n(2e3);
                  await r(o, e);
                }
                if (N >= 16 && o() && M <= 10) {
                  let t = 0;
                  try {
                    t = parseInt(sessionStorage.getItem('__ksPublishReloadCount') || '0', 10);
                  } catch (t) {}
                  if (t < 2) {
                    try {
                      sessionStorage.setItem('__ksPublishReloadCount', String(t + 1));
                    } catch (t) {}
                    return (
                      console.warn(
                        `[SyncPublish] 快手页面上传未响应，正在自动刷新页面恢复分发 (尝试 ${t + 1}/2)...`,
                      ),
                      showNotificationBanner(
                        '[快手分发]: 页面未响应上传，正在自动刷新重试...',
                        4e3,
                      ),
                      await wait(1e3),
                      void location.reload()
                    );
                  }
                  try {
                    sessionStorage.removeItem('__ksPublishReloadCount');
                  } catch (t) {}
                  throw new Error('快手上传页面多次未响应视频注入，请检查网络或刷新页面后重试。');
                }
              }
              if (!D) throw new Error('视频上传超时（3分钟限制）或页面没有正常响应。');
              const L = await (async function () {
                let t = 0;
                for (; t < 40;) {
                  const e = f();
                  if (e) return e;
                  (await wait(500), t++);
                }
                return null;
              })();
              if (!L) throw new Error('未找到快手作品描述输入框(#work-description-edit)。');
              let j = [e.title, e.description].filter(Boolean).join('\n');
              const z = String(e.tags || '')
                .split(/[,，\s]+/)
                .map((t) => t.trim().replace(/^#/, ''))
                .filter(Boolean)
                .slice(0, 4);
              if (
                (z.length &&
                  (j +=
                    (j && !j.endsWith('\n') ? '\n' : '') + z.map((t) => `#${t}`).join(' ') + ' '),
                j &&
                  (await (async function (t, e) {
                    t.focus();
                    let n = !1;
                    try {
                      const r = document.createRange();
                      r.selectNodeContents(t);
                      const o = window.getSelection();
                      (o.removeAllRanges(),
                        o.addRange(r),
                        (n = document.execCommand('insertText', !1, e)));
                    } catch (t) {}
                    const r = c(e);
                    (n && a(t, r)) || (t.innerText = e);
                    try {
                      t.dispatchEvent(
                        new InputEvent('input', {
                          bubbles: !0,
                          inputType: 'insertText',
                          data: e,
                        }),
                      );
                    } catch (e) {
                      t.dispatchEvent(new Event('input', { bubbles: !0 }));
                    }
                    if (
                      (t.dispatchEvent(new Event('change', { bubbles: !0 })),
                      t.blur(),
                      await wait(100),
                      !1 === t.isConnected || !a(t, r))
                    )
                      throw new Error('快手作品描述未能完整填入，请检查当前页面后重试。');
                  })(L, j)),
                e.coverBlob)
              )
                try {
                  await (async function (e) {
                    let n = e;
                    if ('string' == typeof e && /^data:image\//i.test(e))
                      try {
                        n = await (await fetch(e)).blob();
                      } catch (t) {
                        throw new Error('cover_payload_invalid');
                      }
                    if (!(n instanceof Blob && n.size && /^image\//i.test(n.type)))
                      throw new Error('cover_payload_invalid');
                    n = await (async function (e) {
                      if (e.size < p) return e;
                      t('cover_progress', {
                        steps: ['封面达到或超过 5 MB，正在自动压缩'],
                        stepsEn: ['Compressing a cover of 5 MB or larger'],
                      });
                      const n = URL.createObjectURL(e);
                      let r;
                      try {
                        r = await ((o = n),
                        new Promise((t) => {
                          const e = new Image();
                          let n = !1;
                          const r = (r) => {
                              n || ((n = !0), clearTimeout(i), (e.onload = e.onerror = null), t(r));
                            },
                            i = setTimeout(() => r(null), 3e3);
                          ((e.crossOrigin = 'anonymous'),
                            (e.onload = () =>
                              r(e.naturalWidth > 0 && e.naturalHeight > 0 ? e : null)),
                            (e.onerror = () => r(null)),
                            (e.src = o));
                        }));
                      } finally {
                        URL.revokeObjectURL(n);
                      }
                      var o;
                      if (!r) throw new Error('cover_source_unreadable: 无法读取需压缩的封面');
                      const i = document.createElement('canvas'),
                        l = r.naturalWidth,
                        c = r.naturalHeight,
                        a = Math.min(1, 4096 / Math.max(l, c));
                      let s = 'image/webp',
                        u = null;
                      const d = (n) => {
                        const r = `${(e.size / 1e6).toFixed(2)} MB → ${(n.size / 1e6).toFixed(2)} MB`;
                        return (
                          t('cover_progress', {
                            steps: [`封面已自动压缩：${r}`],
                            stepsEn: [`Cover compressed: ${r}`],
                          }),
                          n
                        );
                      };
                      try {
                        for (let t = 0; t < 4; t++) {
                          ((i.width = Math.max(1, Math.round(l * a * 0.75 ** t))),
                            (i.height = Math.max(1, Math.round(c * a * 0.75 ** t))));
                          const e = i.getContext('2d');
                          if (!e)
                            throw new Error('cover_compression_failed: 无法压缩封面至 5 MB 以下');
                          const n = () => {
                            (e.clearRect(0, 0, i.width, i.height),
                              'image/jpeg' === s &&
                                ((e.fillStyle = '#fff'), e.fillRect(0, 0, i.width, i.height)),
                              e.drawImage(r, 0, 0, i.width, i.height));
                          };
                          n();
                          for (const t of [0.92, 0.84, 0.76]) {
                            let e = await _(i, s, t);
                            if (
                              (e ||
                                'image/webp' !== s ||
                                ((s = 'image/jpeg'), n(), (e = await _(i, s, t))),
                              !e)
                            )
                              throw new Error('cover_compression_failed: 无法压缩封面至 5 MB 以下');
                            if ((e.size < p && (!u || e.size < u.size) && (u = e), !(e.size > m)))
                              return d(e);
                          }
                        }
                        if (u) return d(u);
                        throw new Error(
                          'cover_file_too_large: 封面压缩后仍超过 5 MB 限制，请缩小图片后重试',
                        );
                      } finally {
                        i.width = i.height = 1;
                      }
                    })(n);
                    const r = await g(S, 3e4);
                    if (!r)
                      throw new Error(
                        'cover_entry_not_found: 视频预览就绪后仍未找到主封面设置入口',
                      );
                    if (y()) throw new Error('cover_editor_already_open');
                    if ((r.click(), !(await g(y, 12e3)))) throw new Error('cover_dialog_not_found');
                    const o = await g(() => b(y()), 12e3);
                    if (!o) throw new Error('cover_upload_tab_not_found');
                    v(y()) || o.click();
                    const i = await g(() => {
                      const t = y();
                      if (!t || !v(t)) return null;
                      const e = A(t);
                      return e && !e.disabled && 'true' !== e.getAttribute('aria-disabled')
                        ? { modal: t, input: e }
                        : null;
                    }, 12e3);
                    if (!i) throw new Error('cover_upload_input_not_found');
                    const l = /jpeg/i.test(n.type) ? 'jpg' : /webp/i.test(n.type) ? 'webp' : 'png',
                      c = new File([n], `cover.${l}`, { type: n.type }),
                      a = new DataTransfer();
                    if (
                      (a.items.add(c),
                      (i.input.files = a.files),
                      1 !== i.input.files?.length ||
                        i.input.files[0].size !== c.size ||
                        i.input.files[0].name !== c.name)
                    )
                      throw new Error('cover_file_not_selected');
                    const s = () => (i.modal.innerText || '').includes('清空上传');
                    let u = !s(),
                      d = !E(i.modal),
                      f = !1;
                    if (
                      (i.input.dispatchEvent(new Event('change', { bubbles: !0 })),
                      !(await g(() => {
                        const t = y();
                        if ((C(t), t !== i.modal || !v(t)))
                          throw new Error('cover_upload_editor_changed');
                        const e = E(t),
                          n = s();
                        (n || (u = !0), e || (d = !0));
                        const r =
                          'true' === t.getAttribute('aria-busy') ||
                          Array.from(t.querySelectorAll('[class*="cropper-upload"]')).some(
                            (t) =>
                              w(t) &&
                              ('true' === t.getAttribute('aria-busy') ||
                                /正在上传|上传中|正在处理/.test(t.innerText || '') ||
                                Array.from(
                                  t.querySelectorAll(
                                    '.ant-spin-spinning, [role="progressbar"], [aria-busy="true"]',
                                  ),
                                ).some(w)),
                          );
                        if ((r && (f = !0), !e || r)) return null;
                        const o = A(t);
                        return !(
                          !(f || d || (u && n) || !o || (o === i.input && !o.files?.length)) ||
                          !(function (t) {
                            const e = t.querySelectorAll(
                              '[class*="cropper-upload"] canvas[class*="cutter-raw"]',
                            );
                            return Array.from(e).some((e) => {
                              if (!(
                                Number(e.getAttribute('width')) > 0 &&
                                Number(e.getAttribute('height')) > 0 &&
                                w(e)
                              ))
                                return !1;
                              for (let n = e.parentElement; n && n !== t; n = n.parentElement)
                                if ('0' === getComputedStyle(n).opacity) return !1;
                              return !0;
                            });
                          })(t) ||
                          (e.click(), 0)
                        );
                      })))
                    )
                      throw new Error(
                        'cover_upload_or_confirm_not_ready: 封面上传、裁剪预览或确认按钮未就绪',
                      );
                    const h = await g(() => {
                      const t = w(i.modal) ? i.modal : y();
                      return (C(t), !t);
                    }, 45e3);
                    if (!h) throw new Error('封面确认后编辑器仍未关闭');
                    t('cover_done');
                  })(e.coverBlob);
                } catch (e) {
                  const n = `快手封面未能确认设置成功（${e.message || String(e)}），已停止自动发布，请检查当前页面`;
                  return (
                    console.warn('[SyncPublish] ' + n),
                    t('manual_required', {
                      reason: n,
                      reasonEn: `Kuaishou could not confirm the cover (${e.message || String(e)}). Check the publishing page`,
                    }),
                    void showNotificationBanner(n, 15e3)
                  );
                }
              try {
                await (async function () {
                  const t = ['允许别人跟我拍同框', '允许下载此作品', '作品展示在同城页'];
                  for (const e of t) {
                    const t = Array.from(document.querySelectorAll('div, span, label, p')).find(
                      (t) => {
                        const n = t.textContent ? t.textContent.trim() : '';
                        return n === e || n.includes(e);
                      },
                    );
                    t &&
                      (console.log(`[SyncPublish] Clicking interactive option: "${e}"`),
                      simulateClick(t),
                      await wait(300));
                  }
                })();
              } catch (t) {
                console.warn('[SyncPublish] Interactive options warning:', t);
              }
              if (e.autoCollection)
                try {
                  (console.log('[SyncPublish] Attempting to select Kuaishou collection...'),
                    await (async function (t) {
                      console.log('[SyncPublish] Selecting Kuaishou collection, keyword:', t);
                      let e = null;
                      const n = Array.from(document.querySelectorAll('input[id^="rc_select_"]'));
                      if (n.length > 0) {
                        for (const t of n) {
                          const n =
                            t.closest('.ant-select, [class*="select"], [class*="rc-select"]') ||
                            t.parentElement;
                          if (n) {
                            const r = n.closest(
                              '[class*="form"], [class*="item"], [class*="row"], section, div',
                            );
                            if (r && r.textContent.includes('合集')) {
                              e = t;
                              break;
                            }
                          }
                        }
                        e || (e = n[n.length - 1]);
                      }
                      if (!e) {
                        const t = Array.from(document.querySelectorAll('input, [role="combobox"]'));
                        for (const n of t) {
                          const t = n.getAttribute('placeholder') || '';
                          if (
                            t.includes('合集') ||
                            t.includes('选择合集') ||
                            t.includes('请选择')
                          ) {
                            e = n;
                            break;
                          }
                        }
                      }
                      if (!e)
                        return void console.warn(
                          '[SyncPublish] Could not find collection select input',
                        );
                      console.log('[SyncPublish] Clicking collection select dropdown...');
                      const r = e.closest('.ant-select, [class*="select"]') || e.parentElement;
                      (simulateClick(r || e), e.click(), e.focus(), await wait(800));
                      const o = Array.from(
                        document.querySelectorAll(
                          '.ant-select-dropdown .ant-select-item, .rc-virtual-list .ant-select-item, [class*="select-dropdown"] [class*="option"], [class*="select-dropdown"] [class*="item"], [role="option"], .ant-select-item',
                        ),
                      ).filter((t) => {
                        const e = t.getBoundingClientRect();
                        return e.width > 0 && e.height > 0;
                      });
                      console.log(`[SyncPublish] Found ${o.length} dropdown items`);
                      let i = null;
                      if (t && t.trim()) {
                        const e = t.trim();
                        i = o.find((t) => (t.textContent || '').trim().includes(e));
                      }
                      if (!i && 0 === o.length) {
                        const e = Array.from(document.querySelectorAll('div, span, li')).filter(
                          (t) => {
                            const e = t.getBoundingClientRect();
                            if (e.width <= 0 || e.height <= 0) return !1;
                            const n = (t.textContent || '').trim();
                            return n.length > 0 && n.length < 50 && t.children.length <= 2;
                          },
                        );
                        if (t && t.trim()) {
                          const n = t.trim();
                          i = e.find((t) => (t.textContent || '').trim().includes(n));
                        }
                        !i &&
                          e.length > 0 &&
                          (i = e.find((t) => {
                            const e = (t.textContent || '').trim();
                            return e.length > 1 && !e.includes('请选择') && !e.includes('暂无');
                          }));
                      }
                      if (!i && t && t.trim()) {
                        const e = t.trim(),
                          n = Array.from(document.querySelectorAll('*'));
                        for (const t of n) {
                          const n = s(t).trim(),
                            r = (t.textContent || '').trim();
                          if ((n === e || r === e) && t.getBoundingClientRect().width > 0) {
                            i = t;
                            break;
                          }
                        }
                      }
                      if ((!i && o.length > 0 && (i = o[0]), i)) {
                        const t = (i.textContent || '').trim();
                        (console.log(`[SyncPublish] Clicking collection item: "${t}"`),
                          simulateClick(i),
                          i.click(),
                          await wait(500));
                      } else
                        (console.warn('[SyncPublish] No collection item found to select'),
                          simulateClick(document.body),
                          await wait(300));
                    })(e.collectionKeyword));
                } catch (t) {
                  console.warn('[SyncPublish] Collection selection warning:', t);
                }
              e.schedulePublish &&
                (await (async function (t) {
                  const e = k(t);
                  if (!(e && new Date(e.replace(' ', 'T')).getTime() > Date.now()))
                    throw new Error(`快手定时发布需要有效的未来时间，收到 ${t || '空'}。`);
                  const [n, r] = e.split(' '),
                    o = x();
                  if (!o || o.disabled) throw new Error('未找到可用的快手定时发布选项。');
                  o.checked || o.click();
                  const l = await g(() => {
                    const t = x();
                    return t?.checked && q(t);
                  }, 4e3);
                  if (!l || l.disabled) throw new Error('未找到可用的快手定时发布时间输入框。');
                  (l.focus(), l.click());
                  const c = () =>
                    B()
                      ?.querySelector('td.ant-picker-cell-in-view[title]')
                      ?.getAttribute('title')
                      ?.slice(0, 7);
                  let a = await g(c, 4e3);
                  const s = n.slice(0, 7);
                  for (let t = 0; a && a !== s && t < 36; t++) {
                    const t = a < s,
                      e = B()?.querySelector(
                        t ? '.ant-picker-header-next-btn' : '.ant-picker-header-prev-btn',
                      );
                    if (!i(e) || e.disabled) break;
                    e.click();
                    const n = a;
                    a = await g(() => {
                      const e = c();
                      return e && (t ? e > n && e <= s : e < n && e >= s) && e;
                    }, 2500);
                  }
                  if (a !== s)
                    throw new Error(`快手定时日历未能切换到 ${s}，请核对目标日期 ${n}。`);
                  const u = () => B()?.querySelector(`td.ant-picker-cell-in-view[title="${n}"]`),
                    d = u();
                  if (
                    !i(d) ||
                    d.classList.contains('ant-picker-cell-disabled') ||
                    'true' === d.getAttribute('aria-disabled')
                  )
                    throw new Error(`快手定时日历不可选择 ${n}，请检查页面允许的排期范围。`);
                  if (
                    !d.classList.contains('ant-picker-cell-selected') &&
                    ((d.querySelector('.ant-picker-cell-inner') || d).click(),
                    !(await g(() => u()?.classList.contains('ant-picker-cell-selected'), 2500)))
                  )
                    throw new Error(`快手定时日历未选中 ${n}。`);
                  const f = () =>
                      Array.from(
                        B()?.querySelectorAll('.ant-picker-time-panel-column') || [],
                      ).filter(i),
                    p = f().length,
                    m = r.split(':');
                  if ((2 !== p && 3 !== p) || (2 === p && '00' !== m[2]))
                    throw new Error(`快手定时时间选择器无法设置 ${r}。`);
                  for (let t = 0; t < p; t++) {
                    const e = () =>
                        Array.from(
                          f()[t]?.querySelectorAll('li.ant-picker-time-panel-cell') || [],
                        ).find((e) => e.textContent.trim().padStart(2, '0') === m[t]),
                      n = e();
                    if (
                      !i(n) ||
                      n.classList.contains('ant-picker-time-panel-cell-disabled') ||
                      'true' === n.getAttribute('aria-disabled')
                    )
                      throw new Error(`快手定时时间 ${r} 不可选。`);
                    if (
                      !n.classList.contains('ant-picker-time-panel-cell-selected') &&
                      ((n.querySelector('.ant-picker-time-panel-cell-inner') || n).click(),
                      !(await g(
                        () => e()?.classList.contains('ant-picker-time-panel-cell-selected'),
                        2500,
                      )))
                    )
                      throw new Error(`快手时间选择器未选中目标时间 ${r}。`);
                  }
                  const h = await g(() => {
                    const t = B()?.querySelector('.ant-picker-ok button');
                    return i(t) && !t.disabled && 'true' !== t.getAttribute('aria-disabled') && t;
                  }, 3e3);
                  if (!h) throw new Error('快手定时日历的确定按钮不可用。');
                  (h.click(), await g(() => !B() && k(T()) === e, 4e3), $(t));
                })(e.scheduleDatetime));
              let U = null;
              if (e.autoPublish) {
                if (
                  (await wait(1e3),
                  (U = await (async function (t = 1e4) {
                    const e = Date.now();
                    for (; Date.now() - e < t;) {
                      const t = u();
                      if (t) return t;
                      await wait(500);
                    }
                    return null;
                  })(1e4)),
                  !U)
                )
                  throw new Error('已完成信息填写，但未找到快手“发布”按钮。');
                e.schedulePublish && $(e.scheduleDatetime);
              }
              (t('form_filled'),
                e.autoPublish
                  ? (console.log('[SyncPublish] Clicking Kuaishou Publish button...'),
                    (e.publishClicked = !0),
                    U.click(),
                    t('published'),
                    showNotificationBanner('[快手分发完成]: 视频已提交发布！', 8e3))
                  : showNotificationBanner(
                      '[快手分发完成]: 视频与文案已自动填充，请确认后手动点击“发布”。',
                      1e4,
                    ));
            })(e.data);
          } catch (n) {
            !(function (e, n = !1) {
              (t('error', { error: e, submissionUnconfirmed: n }),
                showNotificationBanner(`[快手分发失败]: ${e}`));
            })(n.message, !0 === e.data?.publishClicked);
          }
      })().catch((error) => {
        chrome.runtime
          .sendMessage({
            action: 'STATUS_UPDATE',
            platform: 'kuaishou',
            status: 'error',
            data: { error: error.message },
          })
          .catch(() => {});
      });
    }));
  const p = 5e6,
    m = 48e5;
  function h(t) {
    if (!t || !1 === t.isConnected) return !1;
    const e = t.getBoundingClientRect(),
      n = getComputedStyle(t);
    return e.width > 0 && e.height > 0 && 'none' !== n.display && 'hidden' !== n.visibility;
  }
  function w(t) {
    return h(t) && '0' !== getComputedStyle(t).opacity;
  }
  async function g(t, e = 3e4) {
    const n = Date.now() + e;
    for (; Date.now() < n;) {
      const e = await t();
      if (e) return e;
      await wait(Math.min(200, Math.max(0, n - Date.now())));
    }
    return null;
  }
  function y() {
    const t = Array.from(document.querySelectorAll('.ant-modal')).filter(
      (t) =>
        w(t) &&
        Array.from(t.querySelectorAll('[class*="header-title-item"]')).some(
          (t) => w(t) && /^(封面截取|上传封面)$/.test((t.innerText || t.textContent || '').trim()),
        ),
    );
    if (t.length > 1) throw new Error('cover_dialog_ambiguous');
    return t[0] || null;
  }
  function b(t) {
    if (!t) return null;
    const e = Array.from(t.querySelectorAll('[class*="header-title-item"]')).filter(
      (t) => w(t) && '上传封面' === (t.innerText || t.textContent || '').trim(),
    );
    if (e.length > 1) throw new Error('cover_upload_tab_ambiguous');
    return e[0] || null;
  }
  function v(t) {
    const e = b(t);
    return (
      !!e &&
      String(e.className || '')
        .split(/\s+/)
        .some((t) => t.includes('header-title-item-active'))
    );
  }
  function S() {
    const t = Array.from(document.querySelectorAll('[class*="default-cover"]')).filter(w);
    if (t.length > 1) throw new Error('cover_main_card_ambiguous');
    if (!t.length) return null;
    const e = Array.from(t[0].querySelectorAll('[class*="cover-full-editor"]')).filter(h);
    if (e.length > 1) throw new Error('cover_main_card_ambiguous');
    return e[0] || null;
  }
  function _(t, e, n) {
    return new Promise((r) => {
      let o = !1;
      const i = (t) => {
          o ||
            ((o = !0),
            clearTimeout(l),
            r(t instanceof Blob && t.size > 0 && t.type === e ? t : null));
        },
        l = setTimeout(() => i(null), 1e4);
      try {
        t.toBlob(i, e, n);
      } catch (t) {
        i(null);
      }
    });
  }
  function A(t) {
    const e = Array.from(
      t.querySelectorAll('[class*="cropper-upload"] input[type="file"][accept*="image"]'),
    ).filter((t) => !1 !== t.isConnected && w(t.closest('[class*="cropper-upload"]')));
    if (e.length > 1) throw new Error('cover_upload_input_ambiguous');
    return e[0] || null;
  }
  function C(t) {
    const e = Array.from(
        document.querySelectorAll(
          '.ant-message-error, .ant-notification-notice-error, [role="alert"]',
        ),
      )
        .filter(w)
        .map((t) => t.innerText || '')
        .join('\n'),
      n =
        [t?.innerText || '', e].join('\n').match(/(?:上传|保存|处理)失败[^\n]{0,60}/) ||
        e.match(/图片(?:格式|大小|尺寸)[^\n]{0,60}(?:不支持|必须|不能|超出|超过)[^\n]{0,40}/);
    if (n) throw new Error(`快手封面设置失败（${n[0]}）`);
  }
  function E(t) {
    const e = Array.from(t.querySelectorAll('[class*="footer"] button.ant-btn')).filter(
      (t) => w(t) && '确认' === (t.innerText || t.textContent || '').trim(),
    );
    if (e.length > 1) throw new Error('cover_confirm_button_ambiguous');
    const n = e[0];
    return !n ||
      n.disabled ||
      n.hasAttribute('disabled') ||
      'true' === n.getAttribute('aria-disabled') ||
      'true' === n.getAttribute('aria-busy') ||
      /(?:^|[\s_-])(disabled|loading)(?:$|[\s_-])/.test(String(n.className || ''))
      ? null
      : n;
  }
  function k(t) {
    const e = String(t || '')
      .trim()
      .match(/^(\d{4}-\d{2}-\d{2})[T ]([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
    return e ? `${e[1]} ${e[2]}:${e[3]}:${e[4] || '00'}` : '';
  }
  function x() {
    const t = Array.from(document.querySelectorAll('label.ant-radio-wrapper')).filter(
      (t) => i(t) && '定时发布' === t.textContent.trim(),
    );
    return 1 === t.length ? t[0].querySelector('input[type="radio"]') : null;
  }
  function q(t) {
    const e = t?.closest('[class*="publish-time-container"], #setting-tours'),
      n = Array.from(e?.querySelectorAll('.ant-picker-input input') || []).filter(i);
    return 1 === n.length ? n[0] : null;
  }
  function B() {
    const t = Array.from(document.querySelectorAll('.ant-picker-dropdown')).filter(
      (t) =>
        i(t) &&
        !t.classList.contains('ant-picker-dropdown-hidden') &&
        t.querySelector('.ant-picker-time-panel'),
    );
    if (t.length > 1) throw new Error('快手出现多个定时发布日历，无法确认排期。');
    return t[0] || null;
  }
  function T() {
    const t = x();
    return t?.checked ? q(t)?.value || '空' : '未选中定时发布';
  }
  function $(t) {
    const e = k(t),
      n = T();
    if (!e || k(n) !== e || B())
      throw new Error(`快手定时发布时间未确认，目标 ${t}，页面显示 ${n}。`);
  }
})();
