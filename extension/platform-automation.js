// Fixed, bundled DOM upload helpers; no remote code.

export async function injectXiaohongshuVideoViaMainWorld(e, t, n, documentId) {
  try {
    const o = await chrome.scripting.executeScript({
      target: { tabId: e, ...(documentId ? { documentIds: [documentId] } : {}) },
      world: 'MAIN',
      func: async (e, t) => {
        let n = 'validate_video_data';
        try {
          const { fileName: o = 'video.mp4', fileType: r } = t || {},
            i = 'string' == typeof e ? e.indexOf(',') : -1,
            a = i >= 0 ? e.slice(0, i) : '',
            s = /^data:([^;,]*)(?:;[^;,]+)*;base64$/i.exec(a);
          if (!s)
            return {
              success: !1,
              step: 'invalid_video_data',
              error: '视频数据不是有效的 Base64 Data URL，请重新选择视频。',
            };
          if (i === e.length - 1) return { success: !1, step: 'empty_video_data' };
          const c = (e) => new Promise((t) => setTimeout(t, e)),
            l = () => {
              const e = [document],
                t = new Set();
              let n = null;
              for (; e.length;) {
                const o = e.pop();
                if (!o || t.has(o)) continue;
                t.add(o);
                const r = Array.from(o.querySelectorAll('input[type="file"]')).filter(
                    (e) => !e.disabled,
                  ),
                  i = r.find((e) =>
                    /video|\.(?:mp4|mov|m4v|webm|mkv|avi|flv|wmv)(?:\s*,|\s*$)/i.test(
                      e.accept || '',
                    ),
                  );
                if (i) return i;
                (n || (n = r.find((e) => !e.accept || '*/*' === e.accept.trim()) || null),
                  o.querySelectorAll('*').forEach((t) => {
                    const n =
                      t.shadowRoot || (window.__xhsShadowRoots && window.__xhsShadowRoots.get(t));
                    n && e.push(n);
                  }));
              }
              return n;
            };
          n = 'find_file_input';
          let u = null;
          for (let e = 0; e < 80 && !u; e++) ((u = l()), u || (await c(250)));
          if (!u) return { success: !1, step: 'file_input_not_found' };
          n = 'decode_video_data';
          const d = [],
            p = 1048576;
          for (let t = i + 1; t < e.length; t += p) {
            const n = atob(e.slice(t, t + p)),
              o = new Uint8Array(n.length);
            for (let e = 0; e < n.length; e++) o[e] = n.charCodeAt(e);
            d.push(o);
          }
          n = 'create_video_file';
          const h = new File(d, o, {
            type: r || s[1] || 'video/mp4',
            lastModified: Date.now(),
          });
          if (!h.size) return { success: !1, step: 'empty_video_data' };
          n = 'set_input_files';
          const b = new DataTransfer();
          (b.items.add(h), (u.files = b.files));
          const f = {
            bubbles: !0,
            cancelable: !0,
            composed: !0,
            dataTransfer: b,
          };
          ((n = 'dispatch_input_events'),
            u.dispatchEvent(new Event('input', f)),
            u.dispatchEvent(new Event('change', f)));
          const m = u.parentElement;
          return (
            m &&
              ((n = 'dispatch_drop_events'),
              m.dispatchEvent(new DragEvent('dragenter', f)),
              m.dispatchEvent(new DragEvent('dragover', f)),
              m.dispatchEvent(new DragEvent('drop', f))),
            { success: !0, size: h.size, type: h.type }
          );
        } catch (e) {
          return {
            success: !1,
            step: n,
            error: e && e.message ? e.message : String(e),
          };
        }
      },
      args: [t, n],
    });
    return (
      (o && o[0] && o[0].result) || {
        success: !1,
        step: 'no_script_result',
        error: '页面未返回视频注入结果，可能已刷新或跳转。请检查页面上传状态后重试。',
      }
    );
  } catch (e) {
    return (
      console.error('[SyncPublish] XHS MAIN-world video injection error:', e),
      { success: !1, error: e && e.message ? e.message : String(e) }
    );
  }
}

export async function executeScriptInMainWorld(e, t, n, allowPublish = false, documentId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: e, ...(documentId ? { documentIds: [documentId] } : {}) },
      world: 'MAIN',
      func: (e, t, allowPublish) => {
        function n(e) {
          return (
            (e && (e.shadowRoot || (window.__xhsShadowRoots && window.__xhsShadowRoots.get(e)))) ||
            null
          );
        }
        function o(e) {
          if (!e) return;
          const t = { bubbles: !0, cancelable: !0, view: window };
          try {
            e.dispatchEvent(new PointerEvent('pointerenter', t));
          } catch (e) {}
          try {
            e.dispatchEvent(new PointerEvent('pointerover', t));
          } catch (e) {}
          try {
            e.dispatchEvent(new PointerEvent('pointermove', t));
          } catch (e) {}
          try {
            e.dispatchEvent(new MouseEvent('mouseenter', t));
          } catch (e) {}
          try {
            e.dispatchEvent(new MouseEvent('mouseover', t));
          } catch (e) {}
          try {
            e.dispatchEvent(new MouseEvent('mousemove', t));
          } catch (e) {}
        }
        function r(e) {
          if (!e) return;
          if (!allowPublish && /发布|发表|提交/.test(e.textContent || '')) return;
          const t =
            e.closest('.publish-page-content-cover') ||
            e.closest('.cover-plugin-preview') ||
            e.closest('.cover-container') ||
            e.parentElement;
          (t && o(t), o(e));
          try {
            e.scrollIntoView({ block: 'center', inline: 'nearest' });
          } catch (e) {}
          let n = 0;
          const r = e.textContent ? e.textContent.trim() : '',
            i =
              'button' !== e.tagName.toLowerCase() ||
              ('发布' !== r &&
                '定时发布' !== r &&
                '确认发布' !== r &&
                '确定' !== r &&
                '确认' !== r &&
                !r.includes('发布'))
                ? 3
                : 1;
          function a() {
            if (!e.isConnected) return;
            const t = e.getBoundingClientRect(),
              o = t.left + t.width / 2,
              r = t.top + t.height / 2,
              i = (window.screenX || 0) + o,
              a = (window.screenY || 0) + r,
              s = {
                bubbles: !0,
                cancelable: !0,
                view: window,
                detail: 1,
                screenX: i,
                screenY: a,
                clientX: o,
                clientY: r,
                button: 0,
                buttons: 1,
              };
            try {
              e.dispatchEvent(
                new PointerEvent('pointerdown', {
                  ...s,
                  pointerId: 1,
                  pointerType: 'mouse',
                  isPrimary: !0,
                }),
              );
            } catch (e) {}
            try {
              e.dispatchEvent(new MouseEvent('mousedown', s));
            } catch (e) {}
            try {
              e.dispatchEvent(
                new PointerEvent('pointerup', {
                  ...s,
                  pointerId: 1,
                  pointerType: 'mouse',
                  isPrimary: !0,
                }),
              );
            } catch (e) {}
            try {
              e.dispatchEvent(new MouseEvent('mouseup', s));
            } catch (e) {}
            let c = !1;
            if ('BUTTON' === e.tagName || 'INPUT' === e.tagName || 'A' === e.tagName)
              try {
                (e.click(), (c = !0));
              } catch (e) {}
            if (!c)
              try {
                const t = new MouseEvent('click', s);
                e.dispatchEvent(t);
              } catch (e) {}
            try {
              HTMLButtonElement.prototype.click.call(e);
            } catch (t) {
              try {
                HTMLElement.prototype.click.call(e);
              } catch (e) {}
            }
            try {
              const t = new Touch({
                  identifier: Date.now() + n,
                  target: e,
                  clientX: o,
                  clientY: r,
                  screenX: i,
                  screenY: a,
                  pageX: o + window.scrollX,
                  pageY: r + window.scrollY,
                }),
                s = {
                  bubbles: !0,
                  cancelable: !0,
                  view: window,
                  touches: [t],
                  targetTouches: [t],
                  changedTouches: [t],
                };
              (e.dispatchEvent(new TouchEvent('touchstart', s)),
                e.dispatchEvent(new TouchEvent('touchend', s)));
            } catch (e) {}
          }
          (a(), n++);
          const s = setInterval(() => {
            n >= i || !e.isConnected ? clearInterval(s) : (a(), n++);
          }, 300);
          if (e.form)
            try {
              e.form.requestSubmit();
            } catch (t) {
              try {
                e.form.submit();
              } catch (e) {}
            }
        }
        if ('XHS_HOVER_TARGET' === e) {
          const e = document.querySelector(`[data-click-target="${t}"]`);
          e && o(e);
        } else if ('XHS_CLICK_TARGET' === e) {
          const e = document.querySelector(`[data-click-target="${t}"]`);
          e && r(e);
        } else if ('XHS_CLICK_COVER_BUTTON' === e) {
          const e = (function () {
            const e = [
              '.publish-page-content-cover .operator.pointer',
              '.publish-page-content-cover .operator.default',
              '.publish-page-content-cover .operator',
              '.cover-plugin-preview .operator',
              '.publish-page-content-cover-content .operator',
              '.publish-page-content-cover-content .operator.pointer',
              '.publish-page-content-cover button',
            ];
            for (const t of e) {
              const e = document.querySelector(t);
              if (e && e.getBoundingClientRect().height > 0) {
                if (e.hasAttribute('disabled') || e.disabled || e.className.includes('disabled'))
                  continue;
                const t = e.textContent;
                if (t.includes('上传中') || t.includes('加载中')) continue;
                return e;
              }
            }
            const t =
              document.querySelector('.publish-page-content-cover') ||
              document.querySelector('.cover-plugin-preview') ||
              document.querySelector('.cover-container') ||
              document.querySelector('.publish-page-content-cover-content');
            if (t) {
              const e = ['修改封面', '编辑封面', '设置封面', '更换封面', '选择封面'],
                n = t.querySelectorAll('div, span, p, img, button');
              for (const t of n) {
                const n = t.textContent.trim();
                for (const o of e)
                  if (n.includes(o) && t.getBoundingClientRect().height > 0)
                    return t.closest('button') || t.closest('.operator') || t;
              }
            }
            return null;
          })();
          e && r(e);
        } else if ('XHS_CLICK_UPLOAD_TAB' === e) {
          const e = (function () {
            const e = ['上传图片', '上传封面', '图片上传', '本地上传', '从相册上传'],
              t =
                document.querySelector('.cover-modal') ||
                document.querySelector('.d-modal') ||
                document.querySelector('[class*="modal"]') ||
                document.querySelector('[class*="dialog"]');
            if (t) {
              const n = t.querySelectorAll('div, span, p, li, button');
              for (const t of n) {
                const n = t.textContent.trim();
                for (const o of e)
                  if (n.includes(o) && n.length < 15 && t.getBoundingClientRect().height > 0)
                    return t;
              }
            }
            const n = document.querySelectorAll('div, span, p, li, button');
            for (const t of n) {
              const n = t.textContent.trim();
              for (const o of e)
                if (n.includes(o) && n.length < 15 && t.getBoundingClientRect().height > 0)
                  return t;
            }
            return null;
          })();
          e && r(e);
        } else if ('XHS_CLICK_CONFIRM_BUTTON' === e) {
          const e = (function () {
            const e =
                document.querySelector('.cover-modal') ||
                document.querySelector('.d-modal') ||
                document.querySelector('[class*="modal"]') ||
                document.querySelector('[class*="dialog"]') ||
                document.body,
              t = ['确定', '保存', '确认', '使用', '完成', '使用此封面'],
              n = [
                '.cover-modal button.bg-red',
                '.d-modal button.bg-red',
                'button.d-button.bg-red',
                '.cover-modal button.mojito-button',
                '.d-modal button.mojito-button',
                'button.mojito-button',
                '.cover-modal button.bg-primary',
                'button.bg-red',
                'button.bg-primary',
                '.cover-modal .red',
                '.cover-modal .primary',
                '.d-modal .red',
                '.d-modal .primary',
              ];
            for (const e of n) {
              const n = document.querySelector(e);
              if (n && n.getBoundingClientRect().height > 0) {
                const e = n.textContent.trim();
                for (const o of t) if (e.includes(o)) return n;
              }
            }
            const o = e.querySelectorAll('button, .red, .primary, div[role="button"], span, div');
            for (const e of o) {
              const n = e.textContent.trim();
              for (const o of t) if (n === o && e.getBoundingClientRect().height > 0) return e;
            }
            for (const e of o) {
              const n = e.textContent.trim();
              for (const o of t)
                if (n.includes(o) && n.length < 10 && e.getBoundingClientRect().height > 0)
                  return e;
            }
            return null;
          })();
          e && r(e);
        } else if ('XHS_CLICK_PUBLISH_BUTTON' === e) {
          let e = document.querySelector(`[data-click-target="${t}"]`);
          if (!e) {
            const o = n(document.querySelector('xhs-publish-btn'));
            o && (e = o.querySelector(`[data-click-target="${t}"]`));
          }
          if (e) {
            let t = e;
            if (e.tagName && 'xhs-publish-btn' === e.tagName.toLowerCase()) {
              const o = n(e);
              if (o) {
                const e = ['发布', '定时发布', '确认发布', '立即发布', '确认定时发布', '提交'],
                  n = o.querySelectorAll('button, .ce-btn, [role="button"], div, span');
                let r = null;
                for (const t of n) {
                  const n = t.textContent.trim();
                  for (const o of e)
                    if (n === o) {
                      r = t;
                      break;
                    }
                  if (r) break;
                }
                (r ||
                  (r =
                    o.querySelector('button, .ce-btn, [role="button"]') ||
                    o.querySelector('div, span')),
                  r && (t = r));
              }
            }
            (r(t), e.removeAttribute('data-click-target'));
          } else {
            const e = (function () {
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
                  const o = n(e) || e,
                    r = o.querySelectorAll('button, .ce-btn, [role="button"]');
                  for (const e of r)
                    if (e.getBoundingClientRect().height > 0) {
                      const n = e.textContent.trim();
                      for (const o of t) if (n === o) return e;
                    }
                  const i = o.querySelectorAll('div, span');
                  for (const e of i)
                    if (e.getBoundingClientRect().height > 0) {
                      const n = e.textContent.trim();
                      for (const o of t) if (n === o) return e;
                    }
                } else {
                  const e = o.querySelectorAll('button, .ce-btn, [role="button"]');
                  for (const n of e)
                    if (n.getBoundingClientRect().height > 0) {
                      const e = n.textContent.trim();
                      for (const o of t) if (e === o) return n;
                    }
                }
              }
              const r = [
                'button.ce-btn.bg-red',
                'xhs-publish-btn button',
                'xhs-publish-btn .ce-btn',
                'button.ce-btn',
                '.publish-page-publish-btn button',
                'button',
                '[role="button"]',
                '.publish-btn',
                '.btn-publish',
                '.el-button',
                '.ce-btn',
                '.submit-btn',
              ];
              for (const n of r) {
                const o = document.querySelectorAll(n);
                for (const n of o)
                  if (!e(n) && n.getBoundingClientRect().height > 0) {
                    const e = n.textContent.trim();
                    for (const o of t) if (e === o) return n;
                  }
              }
              const i = document.querySelectorAll('.ce-btn');
              for (const n of i)
                if (!e(n) && n.getBoundingClientRect().height > 0) {
                  const e = n.textContent.trim();
                  for (const o of t) if (e === o) return n;
                }
              const a = document.querySelectorAll('button');
              for (const t of a) {
                if (e(t)) continue;
                const n = t.textContent.trim();
                if (
                  n.includes('发布') &&
                  !n.includes('草稿') &&
                  n.length < 10 &&
                  t.getBoundingClientRect().height > 0
                )
                  return t;
              }
              return null;
            })();
            e && r(e);
          }
        } else if ('XHS_CLICK_DIALOG_CONFIRM_BUTTON' === e) {
          let e = document.querySelector(`[data-click-target="${t}"]`);
          if (e) (r(e), e.removeAttribute('data-click-target'));
          else {
            const e = (function () {
              const e =
                document.querySelector('.cover-modal') ||
                document.querySelector('.d-modal') ||
                document.querySelector('[class*="modal"]') ||
                document.querySelector('[class*="dialog"]') ||
                document.querySelector('[role="dialog"]');
              if (!e || 0 === e.getBoundingClientRect().height) return null;
              const t = e.querySelectorAll(
                  'button, [role="button"], .el-button, .red, .primary, div, span',
                ),
                n = ['确定', '确认', '确认发布', '确定发布', '保存', '发送'];
              for (const e of t) {
                const t = e.textContent.trim();
                for (const o of n)
                  if (
                    (t === o || (t.includes(o) && t.length < 10)) &&
                    e.getBoundingClientRect().height > 0
                  ) {
                    const t = e.className || '',
                      n = 'string' == typeof t ? t : e.getAttribute('class') || '';
                    if (
                      e.hasAttribute('disabled') ||
                      e.disabled ||
                      n.includes('disabled') ||
                      n.includes('is-disabled')
                    )
                      continue;
                    if (e.querySelector('button, [role="button"], input')) continue;
                    return e;
                  }
              }
              return null;
            })();
            e && r(e);
          }
        }
      },
      args: [t, n, allowPublish],
    });
  } catch (e) {
    console.error('[SyncPublish] executeScript error:', e);
  }
}

export async function openCoverModalViaScripting(e, documentId) {
  try {
    const t = await chrome.scripting.executeScript({
      target: { tabId: e, ...(documentId ? { documentIds: [documentId] } : {}) },
      world: 'MAIN',
      func: () =>
        new Promise((e) => {
          const t = (e) => new Promise((t) => setTimeout(t, e));
          function n(e) {
            if (!e) return;
            const t = { bubbles: !0, cancelable: !0, view: window };
            (e.dispatchEvent(new PointerEvent('pointerenter', t)),
              e.dispatchEvent(new PointerEvent('pointerover', t)),
              e.dispatchEvent(new PointerEvent('pointermove', t)),
              e.dispatchEvent(new MouseEvent('mouseenter', t)),
              e.dispatchEvent(new MouseEvent('mouseover', t)),
              e.dispatchEvent(new MouseEvent('mousemove', t)));
          }
          function o(e) {
            if (!e) return;
            const t = {
              bubbles: !0,
              cancelable: !0,
              view: window,
              button: 0,
              buttons: 1,
            };
            (e.dispatchEvent(new PointerEvent('pointerdown', t)),
              e.dispatchEvent(new MouseEvent('mousedown', t)),
              e.dispatchEvent(new PointerEvent('pointerup', t)),
              e.dispatchEvent(new MouseEvent('mouseup', t)),
              e.click());
          }
          (async () => {
            try {
              if (
                Array.from(document.querySelectorAll('.upload-slot, .cover-modal')).find(
                  (e) =>
                    e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0,
                )
              )
                return void e({ success: !0 });
              const r = document.querySelector('.cover-edit-entry-text'),
                i =
                  r &&
                  (r.closest('.cover-edit-entry, [class*="cover-edit-entry"]') ||
                    r.parentElement ||
                    r),
                a =
                  (i &&
                    (i.closest(
                      '.publish-page-content-cover, .cover-plugin-preview, .cover-container',
                    ) ||
                      i.parentElement)) ||
                  document.querySelector('.publish-page-content-cover') ||
                  document.querySelector('.cover-plugin-preview') ||
                  document.querySelector('.cover-container');
              if (!a)
                return void e({
                  success: !1,
                  error: 'cover_container_not_found',
                });
              (console.log('[SyncPublish] scripting: Hovering cover container...'),
                n(a),
                await t(600));
              const s = [
                '.publish-page-content-cover .operator.pointer',
                '.publish-page-content-cover .operator.default',
                '.publish-page-content-cover .operator',
                '.cover-plugin-preview .operator',
                '.publish-page-content-cover-content .operator',
                '.publish-page-content-cover button',
              ];
              let c = i || null;
              for (const e of s) {
                if (c) break;
                const t = document.querySelector(e);
                if (t) {
                  const e = t.textContent;
                  if (!e.includes('上传中') && !e.includes('加载中')) {
                    c = t;
                    break;
                  }
                }
              }
              if (!c) {
                const e =
                  document.querySelector('.publish-page-content-cover') ||
                  document.querySelector('.cover-plugin-preview');
                if (e) {
                  const t = ['修改封面', '编辑封面', '设置封面'],
                    n = e.querySelectorAll('div, span, button');
                  for (const e of n) {
                    const n = e.textContent.trim();
                    for (const o of t)
                      if (n.includes(o)) {
                        c = e.closest('.operator') || e;
                        break;
                      }
                    if (c) break;
                  }
                }
              }
              if (!c) return void e({ success: !1, error: 'cover_button_not_found' });
              const l = c.getBoundingClientRect();
              ((0 !== l.height && 0 !== l.width) ||
                ((c.style.cssText +=
                  ';display:block !important;opacity:1 !important;visibility:visible !important;pointer-events:auto !important;'),
                c.parentElement &&
                  (c.parentElement.style.cssText +=
                    ';display:block !important;opacity:1 !important;visibility:visible !important;')),
                console.log('[SyncPublish] scripting: Hovering and clicking cover button...'));
              try {
                c.scrollIntoView({ block: 'center', inline: 'nearest' });
              } catch (e) {}
              (n(c), await t(200), o(c));
              const u = () =>
                Array.from(
                  document.querySelectorAll(
                    '.upload-slot, .cover-modal, .d-modal, [class*="modal"]',
                  ),
                ).find((e) => {
                  const t = e.getBoundingClientRect();
                  return (
                    t.width > 0 &&
                    t.height > 0 &&
                    (e.matches('.upload-slot') ||
                      /封面|图片/.test(e.innerText || e.textContent || ''))
                  );
                }) || null;
              let d = null;
              for (let e = 0; e < 30 && ((d = u()), !d); e++) ((d = null), await t(200));
              if (d)
                (console.log('[SyncPublish] scripting: Cover modal opened successfully!'),
                  e({ success: !0 }));
              else {
                (console.log('[SyncPublish] scripting: Retry with forced visibility...'),
                  n(a),
                  await t(300));
                const r = [
                  document
                    .querySelector('.cover-edit-entry-text')
                    ?.closest('.cover-edit-entry, [class*="cover-edit-entry"]'),
                  ...s.map((e) => document.querySelector(e)),
                ].filter(Boolean);
                for (const e of r)
                  if (e) {
                    ((e.style.cssText +=
                      ';display:block !important;opacity:1 !important;visibility:visible !important;pointer-events:auto !important;'),
                      n(e),
                      await t(100),
                      o(e));
                    break;
                  }
                (await t(2e3),
                  (d = u()),
                  e({ success: !!d, error: d ? null : 'modal_not_opened' }));
              }
            } catch (t) {
              e({ success: !1, error: t.message || String(t) });
            }
          })();
        }),
    });
    return (t && t[0] && t[0].result) || { success: !1, error: 'no_result' };
  } catch (e) {
    return (
      console.error('[SyncPublish] openCoverModalViaScripting error:', e),
      { success: !1, error: e.message }
    );
  }
}

export async function uploadCoverImageViaScripting(e, t, documentId) {
  try {
    const n = await chrome.scripting.executeScript({
      target: { tabId: e, ...(documentId ? { documentIds: [documentId] } : {}) },
      world: 'MAIN',
      func: async (e) => {
        const t = (e) => new Promise((t) => setTimeout(t, e)),
          n = (e) => {
            if (!e || !1 === e.isConnected) return !1;
            const t = e.getBoundingClientRect(),
              n = getComputedStyle(e);
            return (
              t.width > 0 &&
              t.height > 0 &&
              'none' !== n.display &&
              'hidden' !== n.visibility &&
              '0' !== n.opacity
            );
          },
          o = async (e, n = 1e4) => {
            const o = Date.now();
            for (; Date.now() - o < n;) {
              const n = await e();
              if (n) return n;
              await t(200);
            }
            return null;
          },
          r = (e) => {
            try {
              e.scrollIntoView({ block: 'center', inline: 'nearest' });
            } catch (e) {}
            e.click();
          };
        let i = null;
        const a = () => {
            const e = Array.from(document.querySelectorAll('.upload-slot')).find(n);
            if (e) {
              const t =
                e.closest('.main-cover-editor-modal') ||
                e.closest(
                  '.cover-modal, .d-modal, [role="dialog"], [class*="cover-editor"], [class*="cover-modal"]',
                );
              if (t && n(t)) return (i = t);
              for (let t = e.parentElement; t && t !== document.body; t = t.parentElement)
                if (t.querySelector('div.item') && t.querySelector('button.ratio-option'))
                  return (i = t);
              return (i = e.parentElement);
            }
            if (
              i &&
              n(i) &&
              Array.from(i.querySelectorAll('div.item, button.ratio-option')).some(n)
            )
              return i;
            const t =
              Array.from(
                document.querySelectorAll(
                  '.cover-modal, .d-modal, [role="dialog"], [class*="modal"]',
                ),
              ).find((e) => n(e) && /封面|图片/.test(e.innerText || e.textContent || '')) || null;
            return (t && (i = t), t);
          },
          s = [],
          c = () => s.some((e) => e.readyState === FileReader.LOADING),
          l = () => {
            if (s.some((e) => e.error)) return '小红书读取封面文件失败。';
            const e = a();
            return (
              (e &&
                Array.from(
                  e.querySelectorAll('[role="alert"], .error-message, .upload-error, .error'),
                )
                  .filter(n)
                  .map((e) => (e.innerText || e.textContent || '').trim())
                  .find((e) => /失败|不支持|错误|异常|超出|超过/.test(e))) ||
              ''
            );
          };
        let u = !1,
          d = !1;
        const p = [],
          h = (e, t = '') => ({
            success: !1,
            step: e,
            error: t || e,
            fatal: u,
          });
        try {
          if (!(await o(a, 5e3))) return h('cover_editor_not_found');
          const i = Array.from(document.querySelectorAll('div.item')).find(
            (e) =>
              n(e) &&
              '裁剪' === (e.querySelector('.name')?.textContent || e.textContent || '').trim(),
          );
          if (!i) return h('crop_tab_not_found');
          r(i);
          const b = await o(
            () =>
              Array.from(document.querySelectorAll('button.ratio-option')).find(
                (e) =>
                  n(e) &&
                  '3:4' ===
                    (e.querySelector('.ratio-label')?.textContent || e.textContent || '').trim(),
              ),
            5e3,
          );
          if (!b) return h('portrait_ratio_not_found');
          (r(b), await t(400));
          const f = () => {
            const e = a();
            if (!e) return null;
            const t = Array.from(e.querySelectorAll('input[type="file"]'));
            return (
              t.sort(
                (e, t) =>
                  Number(t.matches('input.upload-input[aria-label="上传封面图片"]')) -
                  Number(e.matches('input.upload-input[aria-label="上传封面图片"]')),
              ),
              t.find((t) => {
                const o = t.closest('.upload-slot');
                for (let n = t.parentElement; n && n !== e; n = n.parentElement) {
                  const e = getComputedStyle(n);
                  if ('none' === e.display || 'hidden' === e.visibility || '0' === e.opacity)
                    return !1;
                }
                return (
                  !1 !== t.isConnected &&
                  (!o || n(o)) &&
                  (t.matches('input.upload-input[aria-label="上传封面图片"]') ||
                    /image|png|jpe?g|webp/i.test(t.getAttribute('accept') || ''))
                );
              })
            );
          };
          let m = f();
          if (!m) {
            const e = a(),
              t =
                e &&
                Array.from(e.querySelectorAll('button, div, span, li, a')).find(
                  (e) =>
                    n(e) &&
                    /^(?:上传图片|上传封面|图片上传|本地上传|从相册上传)$/.test(
                      (e.textContent || '').trim(),
                    ),
                );
            (t && r(t), (m = await o(f, 5e3)));
          }
          if (!m) return h('cover_file_input_not_found');
          const g = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s.exec(e || '');
          if (!g) return h('invalid_cover_data');
          const y = atob(g[2]),
            w = Uint8Array.from(y, (e) => e.charCodeAt(0)),
            v = {
              'image/png': 'png',
              'image/jpeg': 'jpg',
              'image/webp': 'webp',
            }[g[1]],
            _ = new File([w], `cover_image.${v}`, { type: g[1] }),
            S = new DataTransfer();
          S.items.add(_);
          const T = (e) =>
              e === _ ||
              (e instanceof Blob &&
                e.size === _.size &&
                e.type === _.type &&
                (!('name' in e) || e.name === _.name)),
            I = (e, t, n = 0) => {
              const o = e?.[t];
              if ('function' != typeof o) return;
              const r = function (...e) {
                const t = Reflect.apply(o, this, e);
                return (
                  (T(e[n]) || T(this)) &&
                    ((d = !0),
                    'undefined' != typeof FileReader && this instanceof FileReader && s.push(this)),
                  t
                );
              };
              try {
                ((e[t] = r),
                  p.push(() => {
                    e[t] === r && (e[t] = o);
                  }));
              } catch (e) {}
            };
          (I('undefined' != typeof FileReader && FileReader.prototype, 'readAsDataURL'),
            I('undefined' != typeof FileReader && FileReader.prototype, 'readAsArrayBuffer'),
            I('undefined' != typeof URL && URL, 'createObjectURL'),
            I(window, 'createImageBitmap'),
            I(Blob.prototype, 'arrayBuffer'),
            I(Blob.prototype, 'stream'),
            I('undefined' != typeof FormData && FormData.prototype, 'append', 1),
            (m.value = ''),
            (m.files = S.files),
            (u = !0),
            m.dispatchEvent(new Event('change', { bubbles: !0, composed: !0 })));
          const P = await o(() => {
            const e = l();
            return e ? { error: e } : d;
          }, 3e4);
          if (P?.error) return h('cover_upload_rejected', P.error);
          if (!P) return h('cover_file_not_consumed');
          let k;
          await t(200);
          const C = await o(() => {
            const e = l();
            if (e) return { error: e };
            const t = (() => {
              if (c()) return { reason: '封面文件仍在读取' };
              const e = a();
              if (!e) return { reason: '封面编辑器当前不可见' };
              const t = Array.from(
                e.querySelectorAll('button, [role="button"], .mojito-button, .el-button'),
              ).filter((e) =>
                /^(?:确定|保存|确认|使用|完成|使用此封面)$/.test(
                  (e.innerText || e.textContent || '').trim(),
                ),
              );
              if (!t.length) return { reason: '未找到封面完成按钮' };
              const o = t.filter(n);
              if (!o.length) return { reason: '封面完成按钮当前不可见' };
              if (1 !== o.length)
                return {
                  reason: '存在多个可见的封面完成按钮，无法确认操作目标',
                };
              const r = o[0],
                i = (r.getAttribute('class') || '').split(/\s+/);
              if (
                r.disabled ||
                r.hasAttribute('disabled') ||
                'true' === r.getAttribute('aria-disabled') ||
                i.some((e) => /(?:^|[-_])disabled$/.test(e))
              )
                return { reason: '封面完成按钮仍处于禁用状态' };
              if (
                'true' === r.getAttribute('aria-busy') ||
                i.some((e) => /(?:^|[-_])loading$/.test(e)) ||
                Array.from(r.querySelectorAll('.d-spinner, .loading, [role="progressbar"]')).some(n)
              )
                return { reason: '封面完成按钮仍在处理中' };
              const s = e.querySelectorAll(
                '.upload-slot .loading, .upload-slot .d-spinner, .upload-slot [aria-busy="true"], .upload-slot[aria-busy="true"]',
              );
              return Array.from(s).some(n)
                ? { reason: '封面图片仍在上传' }
                : { button: r, reason: '' };
            })();
            return ((k = t.reason), t.button ? t : null);
          }, 3e4);
          if (C?.error) return h('cover_upload_rejected', C.error);
          if (!C) return h('cover_confirm_not_ready', k);
          r(C.button);
          const E = await o(() => {
            const e = l();
            return e ? { error: e } : c() || a() ? null : { closed: !0 };
          }, 3e4);
          return E?.error
            ? h('cover_confirm_rejected', E.error)
            : E
              ? { success: !0, step: 'cover_editor_saved' }
              : h('cover_editor_did_not_close');
        } catch (e) {
          return h('cover_exception', e.message || String(e));
        } finally {
          p.reverse().forEach((e) => {
            try {
              e();
            } catch (e) {}
          });
        }
      },
      args: [t],
    });
    return (
      n?.[0]?.result || {
        success: !1,
        step: 'cover_no_script_result',
        fatal: !0,
      }
    );
  } catch (e) {
    return {
      success: !1,
      step: 'cover_script_error',
      error: e.message || String(e),
      fatal: !0,
    };
  }
}

export async function uploadDouyinCoverViaScripting(e, t, n, documentId) {
  try {
    const o = await chrome.scripting.executeScript({
      target: { tabId: e, ...(documentId ? { documentIds: [documentId] } : {}) },
      world: 'MAIN',
      func: async (e, t) => {
        const n = (e) => new Promise((t) => setTimeout(t, e)),
          o = async (e, t = 45e3) => {
            const o = Date.now();
            do {
              const t = await e();
              if (t) return t;
              await n(300);
            } while (Date.now() - o < t);
            return null;
          },
          r = (e) => {
            if (!e || !1 === e.isConnected) return !1;
            const t = e.getBoundingClientRect(),
              n = getComputedStyle(e);
            return (
              t.width > 0 &&
              t.height > 0 &&
              'hidden' !== n.visibility &&
              'none' !== n.display &&
              '0' !== n.opacity
            );
          },
          i = (e) => (e?.innerText || e?.textContent || '').trim(),
          a = (e) =>
            r(e) &&
            !e.disabled &&
            !e.hasAttribute('disabled') &&
            'true' !== e.getAttribute('aria-disabled') &&
            'true' !== e.getAttribute('aria-busy') &&
            !/(?:^|[\s_-])disabled(?:$|[\s_-])/.test(e.className || ''),
          s =
            '.dy-creator-content-portal, .semi-portal, [class*="semi-modal"], [role="dialog"], [class*="modal"]',
          c = () =>
            Array.from(document.querySelectorAll(s)).find((e) => r(e) && /封面/.test(i(e))) || null,
          l = (
            e,
            t,
            n = !0,
            o = 'button, [role="button"], [role="tab"], [class*="semi-button"], li, div, span, a',
          ) => {
            if (!e) return null;
            const s = Array.from(e.querySelectorAll(o)).filter((e) => r(e) && t.includes(i(e)));
            for (const e of s) {
              const t =
                e.closest('button, [role="button"], [role="tab"], [class*="semi-button"]') || e;
              if ((!n || a(t)) && !t.querySelector('button, [role="button"], [role="tab"]'))
                return t;
            }
            return null;
          },
          u = /(?:选择|更换|设置|修改|上传|编辑)封面/,
          d = [],
          p = [];
        try {
          const n = new Map(),
            a = async (e) => {
              if (n.has(e)) return n.get(e);
              const t = /^data:(image\/(?:png|webp|jpeg));base64,/i.exec(e || '')?.[1];
              if (!t) throw new Error('封面数据或格式无效');
              var o;
              if (
                !(await ((o = e),
                new Promise((e) => {
                  const t = new Image(),
                    n = (n) => {
                      (clearTimeout(r), (t.onload = t.onerror = null), e(n));
                    },
                    r = setTimeout(() => n(null), 3e3);
                  ((t.crossOrigin = 'anonymous'),
                    (t.onload = () => n(t.naturalWidth && t.naturalHeight ? t : null)),
                    (t.onerror = () => n(null)),
                    (t.src = o));
                })))
              )
                throw new Error('无法读取所选封面');
              const r = { url: e, type: t };
              return (n.set(e, r), r);
            },
            h = e && (await a(e)),
            b = t && (await a(t));
          if (!h && !b) throw new Error('未提供封面');
          const f = await o(() => {
            const e = (() => {
              const e = Array.from(document.querySelectorAll('[class*="cover-"]')).filter(
                (e) =>
                  /(?:^|\s)cover-[\w]+(?:\s|$)/.test(e.className || '') &&
                  r(e) &&
                  !e.closest(s + ', [class*="cart-"], [class*="recommend"]'),
              );
              if (e.length) return e.filter((t) => !e.some((e) => t !== e && e.contains(t)));
              const t = new Set();
              for (const e of document.querySelectorAll('button, [role="button"], span, p, div')) {
                const n = (e.textContent || '').trim();
                n.length > 16 ||
                  !u.test(n) ||
                  !r(e) ||
                  e.closest(s) ||
                  t.add(e.closest('button, [role="button"]') || e);
              }
              return Array.from(t);
            })();
            return e.length ? e : null;
          });
          if (!f) throw new Error('未找到当前视频的封面入口');
          const m = (e) => {
              for (const t of [e, e.parentElement]) {
                if (!t || f.some((n) => n !== e && t.contains(n))) break;
                const n = i(t),
                  o = /竖(?:版)?封面|3\s*[:：]\s*4/.test(n);
                if (o !== /横(?:版)?封面|(?:4\s*[:：]\s*3|16\s*[:：]\s*9)/.test(n))
                  return o ? 'vertical' : 'horizontal';
              }
              return '';
            },
            g =
              f.find((e) => m(e) === (h ? 'vertical' : 'horizontal')) ||
              f.find((e) => u.test(i(e))) ||
              f[0];
          let y = c(),
            w = null;
          for (const e of new Set([g, ...f])) {
            if (y) break;
            const t = Array.from(e.querySelectorAll('button, [role="button"], span, p, div')).find(
              (e) => r(e) && u.test(i(e)) && i(e).length <= 16,
            );
            for (const n of new Set([t || e, e]))
              if ((n.click(), (y = await o(c, 5e3)), y)) {
                w = e;
                break;
              }
          }
          if (!y) throw new Error('封面编辑器未打开');
          const v = ['设置竖封面', '竖封面', '设置竖版封面', '竖版封面'],
            _ = ['设置横封面', '横封面', '设置横版封面', '横版封面'],
            S = (e, t) =>
              String(e.className || '')
                .split(/\s+/)
                .some((e) => e.startsWith(t)),
            T = (e, t) => l(e, t, !1, '[role="tab"], [aria-controls]') || l(e, t, !1),
            I = (e, t) => {
              const n = e.querySelectorAll(
                '[aria-selected="true"], [aria-pressed="true"], [class*="active"], [class*="selected"]',
              );
              return Array.from(n).some(
                (e) =>
                  r(e) &&
                  t.includes(i(e)) &&
                  ('true' === e.getAttribute('aria-selected') ||
                    'true' === e.getAttribute('aria-pressed') ||
                    /(?:^|[\s_-])(?:active|selected)(?:$|[\s_-])/.test(e.className || '')),
              );
            },
            P = (e) => {
              const t = new Set();
              for (const n of e.querySelectorAll('[class*="tip-"], [class*="preview"]')) {
                const e = /^([竖横])(?:版)?封面预览(?:[（(][\d:：/]+[）)])?$/.exec(
                  i(n).replace(/\s+/g, ''),
                );
                e && r(n) && t.add(e[1]);
              }
              return 1 === t.size ? [...t][0] : '';
            },
            k = (e) => {
              const t = Array.from(e.querySelectorAll('[class*="upload-tips"]')).filter(
                  (e) => S(e, 'upload-tips') && r(e) && /上传封面/.test(i(e)),
                ),
                n = new Set();
              for (const o of t)
                for (let t = o.parentElement; t && t !== e; t = t.parentElement)
                  if (S(t, 'upload-')) {
                    n.add(t);
                    break;
                  }
              return Array.from(n);
            },
            C = (e) => {
              const t = k(e),
                n = !t.length;
              if (n) {
                const n = Array.from(e.querySelectorAll('[class*="selectArea-"]')).filter((e) =>
                  S(e, 'selectArea-'),
                );
                for (const e of n) r(e) && t.push(e);
                n.length || t.push(e);
              }
              const o = new Set();
              for (const r of t)
                for (const t of r.querySelectorAll('input[type="file"]')) {
                  if (
                    t.disabled ||
                    !1 === t.isConnected ||
                    S(t, 'semi-upload-hidden-input-replace') ||
                    !/^(?:$|.*(?:image|\.(?:png|jpe?g|webp)))/i.test(t.accept || '')
                  )
                    continue;
                  let r = !0;
                  for (let o = t.parentElement; o && o !== e; o = o.parentElement) {
                    const e = getComputedStyle(o),
                      t = n && i(o);
                    if (
                      o.hidden ||
                      'true' === o.getAttribute('aria-hidden') ||
                      'none' === e.display ||
                      'hidden' === e.visibility ||
                      (t && /生成参考图|智能参考/.test(t) && !/上传封面/.test(t))
                    ) {
                      r = !1;
                      break;
                    }
                  }
                  r && o.add(t);
                }
              return Array.from(o);
            },
            E = (e, t) => {
              const n = [],
                o = [],
                r = t?.getAttribute('aria-controls')?.trim().split(/\s+/);
              for (const i of C(e)) {
                const a = i.closest('[role="tabpanel"]'),
                  s = a?.getAttribute('aria-labelledby')?.trim();
                if (r || s) {
                  let o = !(!a || !r?.includes(a.id));
                  for (let t = i.parentElement; !o && t && t !== e; t = t.parentElement)
                    o = !!r?.includes(t.id);
                  (r && !o) || (s && !s.split(/\s+/).includes(t?.id)) || n.push(i);
                } else o.push(i);
              }
              const i = n.length ? n : o;
              return {
                input: 1 === i.length ? i[0] : null,
                owned: 1 === n.length,
              };
            },
            x = async (e, t = !1) => {
              const n = e === v ? _ : v,
                r = c(),
                a = r && E(r, T(r, e)).input,
                s = a?.files?.[0];
              let u,
                d = !1,
                p = 0,
                b = '编辑器未就绪';
              const f = await o(() => {
                const o = c();
                if (!o) return ((u = null), !1);
                const r = I(o, e);
                if (!r && !d) {
                  const t = l(o, e, !0, 'button, [role="button"], [role="tab"]') || l(o, e);
                  if (t) return (t.click(), (d = !0), (u = null), !1);
                }
                const f = T(o, e),
                  { input: m, owned: g } = E(o, f),
                  y = I(o, n),
                  w = T(o, n),
                  S =
                    !f &&
                    w &&
                    i(w).startsWith('设置') &&
                    'tab' !== w.getAttribute('role') &&
                    null == w.getAttribute('aria-selected'),
                  k = !s || m?.files?.[0] !== s,
                  C = P(o),
                  x = r && (k || C === e[1][0]),
                  A = g || t || x || (d && m !== a) || (k && S && (d || e === (h ? v : _)));
                return (
                  (b = m ? '编辑器仍未切换到目标封面' : '未找到唯一可用的封面上传控件'),
                  m && !y && C !== n[1][0] && A
                    ? (u !== m && ((u = m), (p = Date.now())), Date.now() - p >= 600 && m)
                    : ((u = null), !1)
                );
              }, 12e3);
              if (!f) throw new Error(e[1] + '上传区域尚未切换完成（' + b + '）');
              return f;
            },
            A = (e) => {
              const t = new WeakSet([e]),
                n = [];
              let o = !1;
              const r = (e, o, r, i) => {
                  const a = e?.[o];
                  if ('function' != typeof a) return;
                  const s = function (...e) {
                    const n = Reflect.apply(a, this, e);
                    if (t.has(null === r ? this : e[r]))
                      try {
                        i.call(this, n);
                      } catch (e) {}
                    return n;
                  };
                  try {
                    ((e[o] = s),
                      n.push(() => {
                        e[o] === s && (e[o] = a);
                      }));
                  } catch (e) {}
                },
                i = () => {
                  o = !0;
                },
                a = (e) => Promise.resolve(e).then(i, () => {}),
                s = 'undefined' != typeof Blob && Blob.prototype;
              (r(s, 'slice', null, (e) => t.add(e)),
                r(s, 'arrayBuffer', null, a),
                r('undefined' != typeof URL && URL, 'createObjectURL', 0, i),
                r(window, 'createImageBitmap', 0, a));
              const c = 'undefined' != typeof FileReader && FileReader.prototype;
              for (const e of ['readAsDataURL', 'readAsArrayBuffer', 'readAsBinaryString'])
                r(c, e, 0, function () {
                  this.addEventListener(
                    'loadend',
                    () => {
                      this.error || null == this.result || i();
                    },
                    { once: !0 },
                  );
                });
              return (
                r('undefined' != typeof FormData && FormData.prototype, 'append', 1, i),
                {
                  consumed: () => o,
                  stop: () => n.reverse().forEach((e) => e()),
                }
              );
            },
            R = (e) => {
              if (!e) return '';
              for (const t of e.querySelectorAll('[class*="bg-"]')) {
                if (!S(t, 'bg-') || !r(t)) continue;
                const e = getComputedStyle(t).backgroundImage;
                if (e && e.startsWith('url(')) return e;
              }
              return '';
            },
            B = (e) =>
              e &&
              ('true' === e.getAttribute('aria-busy') ||
                /上传中|处理中|加载中/.test(i(e)) ||
                Array.from(
                  e.querySelectorAll(
                    '[aria-busy="true"], [role="progressbar"], .semi-upload-file-status-uploading',
                  ),
                ).some(r)),
            D = (e) =>
              l(e, ['完成', '确定', '确认', '保存', '应用', '确定裁剪']) || (b && l(e, ['下一步'])),
            q = async (e, t, n) => {
              const r = k(c()),
                a = 1 === r.length ? R(r[0]) : '',
                s = {
                  'image/png': 'png',
                  'image/webp': 'webp',
                  'image/jpeg': 'jpg',
                }[e.type],
                u = Uint8Array.from(atob(e.url.slice(e.url.indexOf(',') + 1)), (e) =>
                  e.charCodeAt(0),
                ),
                h = new File([u], 'cover.' + s, { type: e.type }),
                f = new DataTransfer();
              if (
                (f.items.add(h),
                (n.value = ''),
                (n.files = f.files),
                1 !== n.files.length || n.files[0].size !== h.size)
              )
                throw new Error(t + '封面文件未写入');
              const m = A(n.files[0]);
              let g = null;
              try {
                if (
                  (n.dispatchEvent(new Event('change', { bubbles: !0 })),
                  !(await o(() => {
                    const e = c();
                    if (!e) throw new Error('封面编辑器提前关闭');
                    if (/上传失败|图片格式不支持|图片过大|保存失败/.test(i(e)))
                      throw new Error(t + '封面上传被平台拒绝');
                    const n = k(e),
                      o = 1 === n.length ? n[0] : null,
                      r = R(o),
                      s = m.consumed() || (r && r !== a),
                      u = t.startsWith('竖') ? _ : v,
                      d = P(e),
                      p = I(e, u) || (d && d !== t[0]),
                      h =
                        D(e) ||
                        (b &&
                          t.startsWith('竖') &&
                          l(e, _, !0, 'button, [role="button"], [role="tab"]'));
                    return p || !s || B(o) || !h
                      ? ((g = null), !1)
                      : (null === g && (g = Date.now()), Date.now() - g >= 900);
                  })))
                )
                  throw new Error('未确认编辑器已接收' + t + '封面并完成处理');
                (d.push(t + '封面已由编辑器接收'),
                  p.push(
                    '横版' === t
                      ? 'Landscape cover received by the editor'
                      : 'Portrait cover received by the editor',
                  ));
              } finally {
                m.stop();
              }
            };
          if (h) {
            const e = w && 'vertical' === m(w);
            await q(h, '竖版', await x(v, e || !l(c(), _)));
          }
          if (b) {
            const e = !h && w && 'horizontal' === m(w);
            await q(b, '横版', await x(_, e));
          }
          let U = '',
            $ = null,
            N = !1;
          if (
            !(await o(() => {
              const e = c();
              if (!e) return !0;
              if (/上传失败|保存失败/.test(i(e))) throw new Error('封面保存失败');
              const t = D(e),
                n = i(t);
              return (
                t &&
                  (n !== U || ('下一步' === n && t !== $ && !r($))) &&
                  (($ = t), (U = n), (N = !0), t.click()),
                !1
              );
            })) ||
            !N
          )
            throw new Error('未确认封面编辑器已完成保存');
          return (
            d.push(h && b ? '横竖封面均已保存' : h ? '竖版封面已保存' : '横版封面已保存'),
            p.push(
              h && b
                ? 'Portrait and landscape covers saved'
                : h
                  ? 'Portrait cover saved'
                  : 'Landscape cover saved',
            ),
            { success: !0, horizontalDone: Boolean(b), steps: d, stepsEn: p }
          );
        } catch (e) {
          return { success: !1, error: e.message, steps: d, stepsEn: p };
        }
      },
      args: [t, n],
    });
    return o?.[0]?.result || { success: !1, error: '封面设置未返回结果' };
  } catch (e) {
    return { success: !1, error: e.message };
  }
}

export async function getXiaohongshuPublishButtonStatus(tabId, documentId) {
  const results = await chrome.scripting.executeScript({
    target: { tabId, ...(documentId ? { documentIds: [documentId] } : {}) },
    world: 'MAIN',
    func: () => {
      function t(element) {
        return (element && (element.shadowRoot || window.__xhsShadowRoots?.get(element))) || null;
      }
      function n() {
        function e(t) {
          let e = t.getRootNode();
          return !(
            (e && e.host && 'xhs-publish-btn' === e.host.tagName.toLowerCase()) ||
            t.closest('.publish-page-publish-btn') ||
            t.closest('xhs-publish-btn') ||
            (!(
              t.closest('.post-time-wrapper') ||
              t.closest('.date-picker-container') ||
              t.closest('.schedule-settings') ||
              t.closest('.schedule-options') ||
              t.closest('.schedule-picker') ||
              t.closest('[class*="time-wrapper"]') ||
              t.closest('[class*="date-picker"]')
            ) &&
              !(
                t.closest('aside, nav, header') ||
                t.closest('[class*="sidebar"]') ||
                t.closest('[class*="navbar"]') ||
                t.closest('[class*="header"]') ||
                t.closest('[class*="aside"]')
              ))
          );
        }
        const o = ['发布', '定时发布', '确认发布', '立即发布', '确认定时发布', '提交'],
          n =
            document.querySelector('.publish-page-publish-btn') ||
            document.querySelector('xhs-publish-btn');
        if (n) {
          const e =
            n.tagName && 'xhs-publish-btn' === n.tagName.toLowerCase()
              ? n
              : n.querySelector('xhs-publish-btn');
          if (e) {
            const n = t(e) || e,
              c = n.querySelectorAll('button, .ce-btn, [role="button"]');
            for (const t of c)
              if (t.getBoundingClientRect().height > 0) {
                const e = t.textContent.trim();
                for (const n of o) if (e === n) return t;
              }
            const l = n.querySelectorAll('div, span');
            for (const t of l)
              if (t.getBoundingClientRect().height > 0) {
                const e = t.textContent.trim();
                for (const n of o) if (e === n) return t;
              }
          } else {
            const t = n.querySelectorAll('button, .ce-btn, [role="button"]');
            for (const e of t)
              if (e.getBoundingClientRect().height > 0) {
                const t = e.textContent.trim();
                for (const n of o) if (t === n) return e;
              }
          }
        }
        const c = [
          'button.ce-btn.bg-red',
          'xhs-publish-btn button',
          'xhs-publish-btn .ce-btn',
          'button.ce-btn',
          '.publish-page-publish-btn button',
          'button',
          '[role="button"]',
          '.publish-btn',
          '.btn-publish',
          '.el-button',
          '.ce-btn',
          '.submit-btn',
        ];
        for (const t of c) {
          const n = document.querySelectorAll(t);
          for (const t of n)
            if (!e(t) && t.getBoundingClientRect().height > 0) {
              const e = t.textContent.trim();
              for (const n of o) if (e === n) return t;
            }
        }
        const l = document.querySelectorAll('.ce-btn');
        for (const t of l)
          if (!e(t) && t.getBoundingClientRect().height > 0) {
            const e = t.textContent.trim();
            for (const n of o) if (e === n) return t;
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
      const button = n();
      if (!button) return { found: false };
      const className =
        typeof button.className === 'string'
          ? button.className
          : button.getAttribute('class') || '';
      return {
        found: true,
        text: button.textContent.trim(),
        disabled:
          button.hasAttribute('disabled') ||
          Boolean(button.disabled) ||
          button.getAttribute('aria-disabled') === 'true' ||
          /disabled|is-disabled|ce-btn-disabled|btn-disabled/.test(className),
        notReady: /发布中|转码中|上传中|处理中|请稍候|请稍后/.test(button.textContent),
        height: button.getBoundingClientRect().height,
      };
    },
  });
  return results[0]?.result || { found: false };
}

// WeChat Channels adapter: fixed, bundled DOM upload helper; no remote code.
export async function runWeixinPublishViaScripting(e, t, documentId) {
  try {
    const n = await chrome.scripting.executeScript({
      target: { tabId: e, ...(documentId ? { documentIds: [documentId] } : {}) },
      world: "MAIN",
      func: async (e) => {
        const t = (e) => new Promise((t) => setTimeout(t, e)),
          n = (...e) => console.log("[SyncPublish-WX]", ...e),
          o = (e) => {
            if (!e) return !1;
            const t = e.getBoundingClientRect();
            return t.height > 0 && t.width > 0;
          };
        function r(e) {
          if (!e) return;
          const t = (e.ownerDocument && e.ownerDocument.defaultView) || window,
            n = e.getBoundingClientRect(),
            o = {
              bubbles: !0,
              cancelable: !0,
              composed: !0,
              view: t,
              clientX: n.left + n.width / 2,
              clientY: n.top + n.height / 2,
              button: 0,
              buttons: 1,
            };
          try {
            e.scrollIntoView({ block: "center" });
          } catch (e) {}
          try {
            e.dispatchEvent(
              new (t.PointerEvent || PointerEvent)("pointerdown", o),
            );
          } catch (e) {}
          try {
            e.dispatchEvent(new (t.MouseEvent || MouseEvent)("mousedown", o));
          } catch (e) {}
          try {
            e.dispatchEvent(
              new (t.PointerEvent || PointerEvent)("pointerup", o),
            );
          } catch (e) {}
          try {
            e.dispatchEvent(new (t.MouseEvent || MouseEvent)("mouseup", o));
          } catch (e) {}
          try {
            e.click();
          } catch (n) {
            try {
              e.dispatchEvent(new (t.MouseEvent || MouseEvent)("click", o));
            } catch (e) {}
          }
        }
        function i(e, t) {
          try {
            const n = Object.getPrototypeOf(e),
              o = Object.getOwnPropertyDescriptor(n, "value");
            o && o.set ? o.set.call(e, t) : (e.value = t);
          } catch (n) {
            e.value = t;
          }
          (e.dispatchEvent(new Event("input", { bubbles: !0 })),
            e.dispatchEvent(new Event("change", { bubbles: !0 })));
        }
        function a(e, t, n) {
          if (e && "string" != typeof e)
            return new File([e], t || e.name || "video.mp4", {
              type: n || e.type || "video/mp4",
              lastModified: e.lastModified || Date.now(),
            });
          const o = e.split(","),
            r = o[0].match(/:(.*?);/),
            i = (r && r[1]) || n || "image/png",
            a = atob(o[1]);
          let s = a.length;
          const c = new Uint8Array(s);
          for (; s--;) c[s] = a.charCodeAt(s);
          const l =
              i.includes("jpeg") || i.includes("jpg")
                ? "jpg"
                : i.includes("webp")
                  ? "webp"
                  : "png",
            u = t && t.includes(".") ? t : `cover_${Date.now()}.${l}`;
          return new File([c], u, { type: i, lastModified: Date.now() });
        }
        async function s(e, n, o) {
          const r = Date.now();
          for (; Date.now() - r < n;) {
            try {
              const t = await e();
              if (t) return t;
            } catch (e) {}
            await t(o);
          }
          return null;
        }
        const c = () => {
          const e = document.querySelector("wujie-app");
          return e && e.shadowRoot ? e.shadowRoot : null;
        };
        let l = !1;
        try {
          const p = (await s(c, 25e3, 300)) || document,
            h = (e) => {
              const t = [];
              try {
                p.querySelectorAll(e).forEach((e) => t.push(e));
              } catch (e) {}
              try {
                document.querySelectorAll(e).forEach((e) => {
                  t.includes(e) || t.push(e);
                });
              } catch (e) {}
              return t;
            },
            b = () => {
              const e =
                p.querySelector && p.querySelector('input[type="file"]');
              if (e) return e;
              const t = document.querySelector('input[type="file"]');
              if (t) return t;
              const n =
                (p.querySelector &&
                  p.querySelector(".ant-upload-drag-container")) ||
                document.querySelector(".ant-upload-drag-container");
              return n ? n.querySelector('input[type="file"]') || n : null;
            },
            f = await s(b, 25e3, 300);
          if (!f)
            return {
              success: !1,
              step: "file_input",
              error: "未找到视频号视频上传控件，请确认已登录并进入视频号发表页面",
            };
          const m = a(
              e.videoBlob,
              e.fileName || "video.mp4",
              e.fileType || "video/mp4",
            ),
            g = new DataTransfer();
          if ((g.items.add(m), "INPUT" === f.tagName && "file" === f.type)) {
            try {
              f.files = g.files;
            } catch (z) {
              n("set files error:", z && z.message);
            }
            (f.dispatchEvent(
              new Event("change", { bubbles: !0, composed: !0 }),
            ),
              f.dispatchEvent(
                new Event("input", { bubbles: !0, composed: !0 }),
              ));
          } else
            (f.dispatchEvent(
              new DragEvent("dragenter", { bubbles: !0, dataTransfer: g }),
            ),
              f.dispatchEvent(
                new DragEvent("dragover", { bubbles: !0, dataTransfer: g }),
              ),
              await t(100),
              f.dispatchEvent(
                new DragEvent("drop", { bubbles: !0, dataTransfer: g }),
              ));
          n("video injected into fileInput successfully, size:", m.size);
          const y = 'input[placeholder*="短标题"]',
            w = () =>
              Array.from(p.querySelectorAll('[contenteditable="true"]')).find(
                o,
              ) ||
              Array.from(p.querySelectorAll("[contenteditable]")).find(o) ||
              Array.from(p.querySelectorAll("div")).find((e) =>
                e.getAttribute("contenteditable") ? o(e) : "",
              ),
            v = () => {
              const e = p.querySelector(y);
              return (e && o(e)) || w();
            },
            _ = ["发表", "发布", "定时发表", "定时发布", "确认发表"],
            S = () => {
              const e = h('button, .weui-desktop-btn, [role="button"]');
              for (const t of e) {
                if (!o(t)) continue;
                const e = (t.textContent || "").trim();
                if (
                  !_.includes(e) ||
                  t.querySelector('button, [role="button"], input')
                )
                  continue;
                const n =
                  "string" == typeof t.className
                    ? t.className
                    : t.getAttribute("class") || "";
                if (
                  !t.disabled &&
                  !t.hasAttribute("disabled") &&
                  !n.includes("disabled")
                )
                  return t;
              }
              return null;
            },
            T = () => {
              const e = h(
                'body, [class*="upload"], [class*="progress"], [class*="video"], [class*="process"]',
              )
                .map((e) =>
                  (e.innerText || e.textContent || "").replace(/\s+/g, " "),
                )
                .join(" ");
              return /上传中|正在上传|视频上传|上传进度|转码中|转码处理|处理中|视频处理中|上传失败|上传异常/.test(
                e,
              );
            },
            Q = () => {
              const e = h(
                'body, [class*="upload"], [class*="progress"], [class*="toast"], [class*="error"], [class*="tip"], [class*="video"]',
              )
                .map((e) =>
                  (e.innerText || e.textContent || "").replace(/\s+/g, " "),
                )
                .join(" ");
              const t = e.match(
                /(?:视频|文件|上传|转码)[^。！\n]{0,30}(?:失败|异常|出错|不支持|过大|超限|超时)|网络异常[^。！\n]{0,20}|请重新上传[^。！\n]{0,20}/,
              );
              return t ? t[0].trim().slice(0, 200) : "";
            };
          let wxFailText = "",
            I = async () => {
              let e = 0,
                wxAborted = !1;
              const wxResult = await s(
                () => {
                  const wxMessage = Q();
                  if (wxMessage) return ((wxFailText = wxMessage), (wxAborted = !0), "failed");
                  return v() && S() && !T()
                    ? (e || (e = Date.now()), Date.now() - e >= 3e3 || null)
                    : ((e = 0), null);
                },
                3e5,
                500,
              );
              return wxAborted ? null : wxResult;
            };
          let P = !1;
          const k = await s(v, 35e3, 500);
          (n("editor form ready status:", !!k), await t(3e3));
          const C = {
            videoInjected: !0,
            formReady: !!k,
            cover: "skip",
            title: "skip",
            descLen: 0,
            markTag: "skip",
            scheduled: !1,
            published: !1,
          };
          let E = e.description || "";
          if (e.tags) {
            const K = String(e.tags)
              .split(/[,，]+/)
              .map((e) => e.trim())
              .filter(Boolean)
              .map((e) => (e.startsWith("#") ? e : "#" + e));
            K.length && (E = (E ? E + " " : "") + K.join(" "));
          }
          const x = p.querySelector(y);
          if (x && e.title) {
            let V = e.title;
            if ((V.length > 16 && (V = V.substring(0, 16)), V.length >= 6)) {
              try {
                x.focus();
              } catch (G) {}
              (i(x, V),
                await t(400),
                (x.value || "").trim() !== V.trim() && (i(x, V), await t(300)),
                (C.title = x.value || ""));
            } else C.title = "too_short_skip";
          }
          const A = w();
          if (A && E) {
            try {
              A.focus();
            } catch (Q) {}
            await t(150);
            try {
              const Z = window.getSelection(),
                J = document.createRange();
              (J.selectNodeContents(A), Z.removeAllRanges(), Z.addRange(J));
            } catch (ee) {}
            try {
              (document.execCommand("delete", !1, null),
                document.execCommand("insertText", !1, E));
            } catch (te) {}
            if (
              (A.dispatchEvent(
                new Event("input", { bubbles: !0, composed: !0 }),
              ),
              await t(400),
              !(A.textContent || "").trim())
            ) {
              try {
                ((A.innerText = E),
                  A.dispatchEvent(
                    new Event("input", { bubbles: !0, composed: !0 }),
                  ),
                  A.dispatchEvent(
                    new Event("change", { bubbles: !0, composed: !0 }),
                  ));
              } catch (ne) {}
              await t(300);
            }
            C.descLen = (A.textContent || "").trim().length;
          }
          await t(800);
          try {
            const oe = (() => {
              const e = h("div, span, p");
              for (const t of e) {
                const e = (t.innerText || t.textContent || "").trim();
                if (
                  (e.endsWith("市") ||
                    e.endsWith("区") ||
                    e.endsWith("县") ||
                    "位置" === e ||
                    e.includes("显示位置")) &&
                  e.length < 12 &&
                  o(t) &&
                  t.children.length <= 3
                )
                  return "不显示位置" === e ? null : t;
              }
              return null;
            })();
            if (oe) {
              (n(
                "clicking location trigger:",
                (oe.innerText || oe.textContent || "").trim(),
              ),
                r(oe),
                await t(1200));
              const re = await s(
                () =>
                  h("div, span, p, li").find(
                    (e) =>
                      "不显示位置" ===
                        (e.innerText || e.textContent || "").trim() && o(e),
                  ),
                4e3,
                300,
              );
              re &&
                (r(re),
                await t(600),
                n("location set to 不显示位置 successfully"));
            }
          } catch (ie) {
            n("location setting error:", ie && ie.message);
          }
          if (e.autoCollection)
            try {
              n(
                "attempting auto collection selection, keyword:",
                e.collectionKeyword || "(none)",
              );
              const ae = () => {
                  const e = h('.display-text, [class*="display-text"]');
                  for (const t of e) {
                    const e = (t.innerText || t.textContent || "").trim();
                    if ((e.includes("选择合集") || e.includes("合集")) && o(t))
                      return t;
                  }
                  const t = h(
                    '.weui-desktop-form__select, [class*="collection"] [class*="select"], [class*="collection"] [class*="dropdown"]',
                  );
                  for (const e of t) if (o(e)) return e;
                  const n = h("div, span, button, p");
                  for (const e of n) {
                    const t = (e.innerText || e.textContent || "").trim();
                    if (
                      ("选择合集" === t ||
                        "请选择合集" === t ||
                        "添加至合集" === t) &&
                      o(e) &&
                      e.children.length <= 2 &&
                      e.getBoundingClientRect().height < 60
                    )
                      return e;
                  }
                  return null;
                },
                se = ae();
              if (se) {
                (n(
                  "clicking collection trigger:",
                  (se.innerText || se.textContent || "").trim(),
                ),
                  r(se),
                  await t(1200));
                const ce =
                    (await s(
                      () =>
                        h(
                          '.option-list-wrap, .common-option-list-wrap, [class*="option-list-wrap"]',
                        ).find(o),
                      4e3,
                      300,
                    )) || p,
                  le = (() => {
                    const e = Array.from(
                      ce.querySelectorAll(
                        '.option-item, [class*="option-item"]',
                      ),
                    ).filter(o);
                    if (e.length > 0) return e;
                    const t = [
                      ".item",
                      ".name",
                      ".weui-desktop-dropdown__list-item",
                      '[class*="dropdown"] li',
                      "li",
                    ];
                    for (const e of t) {
                      const t = Array.from(ce.querySelectorAll(e)).filter(
                        (e) => {
                          const t = (e.innerText || e.textContent || "").trim();
                          return (
                            o(e) &&
                            t.length > 0 &&
                            "选择合集" !== t &&
                            t.length < 50
                          );
                        },
                      );
                      if (t.length > 0) return t;
                    }
                    return [];
                  })();
                if (
                  (n("found collection items count:", le.length), le.length > 0)
                ) {
                  let ue = null;
                  if (e.collectionKeyword && e.collectionKeyword.trim()) {
                    const de = e.collectionKeyword.trim().toLowerCase();
                    ue = le.find((e) => {
                      const t = (
                          e.innerText ||
                          e.textContent ||
                          ""
                        ).toLowerCase(),
                        n = e.querySelector && e.querySelector(".name"),
                        o = n
                          ? (n.innerText || n.textContent || "").toLowerCase()
                          : "";
                      return t.includes(de) || o.includes(de);
                    });
                  }
                  if ((ue || (ue = le[0]), ue)) {
                    const pe =
                        ue.querySelector(".name") ||
                        ue.querySelector(".item") ||
                        ue,
                      he = (pe.innerText || pe.textContent || "").trim();
                    (n("clicking target collection item:", he),
                      r(pe),
                      await t(600));
                  }
                } else n("no collection items found in option-list-wrap");
              } else n("collection trigger element not found on page");
            } catch (be) {
              n("collection selection error:", be && be.message);
            }
          try {
            const fe = (() => {
              const e = h('input[type="checkbox"]');
              for (const t of e) {
                const e = t.closest("label") || t.parentElement,
                  n = ((e && (e.innerText || e.textContent)) || "").trim();
                if (n.includes("声明") || n.includes("原创")) return t;
              }
              return h("label, div, span, button").find(
                (e) =>
                  (e.innerText || e.textContent || "")
                    .trim()
                    .includes("声明后，作品将展示原创标记") && o(e),
              );
            })();
            if (fe) {
              (n("found original declaration entrance, clicking..."),
                r(fe),
                await t(1500));
              const me =
                  (await s(
                    () =>
                      h(
                        '.weui-desktop-dialog, .ant-modal, [class*="dialog"], [class*="modal"], [role="dialog"]',
                      ).find(
                        (e) =>
                          o(e) &&
                          (e.innerText || e.textContent || "").includes("原创"),
                      ),
                    4e3,
                    300,
                  )) || p,
                ge =
                  me.querySelector(".ant-checkbox-input") ||
                  me.querySelector(".ant-checkbox") ||
                  me.querySelector(".ant-checkbox-wrapper") ||
                  me.querySelector('input[type="checkbox"]');
              if (ge) {
                const we =
                  ge.closest(".ant-checkbox-wrapper") ||
                  ge.closest(".ant-checkbox") ||
                  ge;
                ge.checked ||
                  ge.classList.contains("ant-checkbox-checked") ||
                  we.classList.contains("ant-checkbox-wrapper-checked") ||
                  we.classList.contains("ant-checkbox-checked") ||
                  (n(
                    "checking original declaration agreement checkbox (.ant-checkbox)...",
                  ),
                  r(ge),
                  await t(600));
              }
              const ye =
                me.querySelector("button.weui-desktop-btn_primary") ||
                Array.from(
                  me.querySelectorAll("button, .weui-desktop-btn"),
                ).find(
                  (e) =>
                    "声明原创" ===
                      (e.innerText || e.textContent || "").trim() && o(e),
                );
              ye &&
                (n(
                  "clicking 声明原创 confirm button (weui-desktop-btn_primary)...",
                ),
                r(ye),
                await t(1500));
            }
          } catch (ve) {
            n("original declaration error:", ve && ve.message);
          }
          await t(800);
          const R = ".post-with-link .link-display-wrap",
            B = ".post-with-link .post-component-choose-wrap .content-wrap",
            D = ".add-commodity-dialog .weui-desktop-dialog",
            q = ".sale-visible-dialog .weui-desktop-dialog",
            U = (e) => (e?.textContent || "").trim(),
            $ = (e, t) =>
              (t ? Array.from(t.querySelectorAll(e)) : h(e)).filter(o),
            N = (e, t) => {
              const n = $(e, t);
              return 1 === n.length ? n[0] : null;
            },
            Y = (e) =>
              e &&
              !e.disabled &&
              "true" !== e.getAttribute("aria-disabled") &&
              !/disabled|loading/.test(e.className);
          function u(e) {
            return (
              !!e &&
              "商品" === U(N(R)) &&
              U(N(B + " .choose-content .name")) === e &&
              !$(D + ", " + q).length
            );
          }
          const O = (t) => ({
            success: !0,
            published: !1,
            scheduled: C.scheduled,
            manualRequired: !0,
            report: C,
            manualReason: `请核对视频号带货商品 ${e.productId}：${t}`,
            manualReasonEn: `Check storefront product ${e.productId} on the WeChat Channels form before continuing.`,
          });
          if (e.productId)
            try {
              C.product = {
                id: e.productId,
                name: await (async function (e) {
                  if ("string" != typeof e || !/^\d+$/.test(e))
                    throw Error("商品 ID 只能包含数字");
                  const t = await s(() => N(R), 1e4, 200);
                  if (!t) throw Error("未找到链接设置");
                  if ("商品" !== U(t)) {
                    if ("选择链接" !== U(t)) throw Error("作品已有其他链接");
                    r(t);
                    const e = await s(
                      () =>
                        $(".post-with-link .link-option-item").find(
                          (e) => "商品" === U(e.querySelector(".title-wrap")),
                        ),
                      4e3,
                      200,
                    );
                    if (!e) throw Error("链接列表中没有可选的商品入口");
                    r(e);
                  }
                  const n = await s(() => "商品" === U(N(R)) && N(B), 5e3, 200);
                  if (
                    !n ||
                    "选择需要添加的商品" !== U(n.querySelector(".placeholder"))
                  )
                    throw Error("商品栏已有选择或无法确认其状态");
                  r(n);
                  const o = await s(() => N(D), 1e4, 200);
                  if (!o) throw Error("橱窗商品选择器未打开");
                  const a = N(".window-product-picker", o),
                    c =
                      a && N('input[placeholder="请输入商品名称/编码搜索"]', a),
                    l = a && N(".filter-wrap .search-btn button", a);
                  if (!c || !Y(l) || "筛选" !== U(l))
                    throw Error("未找到橱窗商品筛选控件");
                  const d = () => $(".shop-table-wrap tr[data-row-key]", a),
                    p = d();
                  (i(c, e), r(l));
                  let h = !1;
                  const b = () => {
                      if (c.value !== e) return null;
                      if (N(".ant-spin-spinning", a)) return ((h = !0), null);
                      const t = d();
                      if (
                        ((t.length !== p.length ||
                          t.some((e, t) => e !== p[t])) &&
                          (h = !0),
                        !h && 1 !== t.length)
                      )
                        return null;
                      const n = t.filter(
                        (t) =>
                          ((e) =>
                            U(
                              e.querySelector(".commodity-info-wrap .id-wrap"),
                            ))(t) === e,
                      );
                      return 1 === n.length ? n[0] : null;
                    },
                    f = await s(b, 1e4, 200);
                  if (!f) throw Error("橱窗筛选结果中未找到唯一匹配的商品 ID");
                  const m = f.querySelector('input[type="radio"]'),
                    g = U(f.querySelector(".commodity-abstract .title"));
                  if (!g || !m || m.disabled || f.classList.contains("noSale"))
                    throw Error("筛选到的商品不可选");
                  m.checked || r(f);
                  const y = await s(
                    () => {
                      const e = b();
                      if (
                        !e?.querySelector('input[type="radio"]')?.checked ||
                        U(e.querySelector(".commodity-abstract .title")) !== g
                      )
                        return null;
                      const t = N(
                        ".weui-desktop-dialog__ft button.weui-desktop-btn_primary",
                        o,
                      );
                      return Y(t) && /^添加\s*[（(]1[)）]$/.test(U(t)) && t;
                    },
                    5e3,
                    200,
                  );
                  if (!y) throw Error("未能确认所选商品");
                  r(y);
                  const w = await s(
                    () => ($(D).length ? null : N(q) || u(g)),
                    1e4,
                    200,
                  );
                  if (w && !0 !== w) {
                    const e = U(w.querySelector(".weui-desktop-dialog__title")),
                      t = N(".visible-option .check-icon", w),
                      n = N(
                        ".footer-wrapper button.weui-desktop-btn_primary",
                        w,
                      );
                    if (
                      !/^选择(?:带货)?商品出现时机$/.test(e) ||
                      !t ||
                      !Y(n) ||
                      "确认" !== U(n)
                    )
                      throw Error("请确认商品出现时机");
                    r(n);
                  }
                  if (!w || !(await s(() => u(g), 5e3, 200)))
                    throw Error("添加后未看到对应的商品名称");
                  return g;
                })(e.productId),
              };
            } catch (_e) {
              return O(_e.message);
            }
          if (!0 === e.containsAiContent) {
            try {
              n('attempting to set video mark tag to "含AI生成内容"...');
              const Se = () => {
                  const e = [
                    ".mark-tag-select",
                    ".mark-tag-body .select-display",
                    ".mark-tag-body",
                    ".form-item-body.mark-tag-body",
                    '[class*="mark-tag-select"]',
                  ];
                  for (const t of e) {
                    const e = h(t).find(o);
                    if (e) return e;
                  }
                  const t = h("div, span, label, p");
                  for (const e of t)
                    if (
                      "视频标注" ===
                        (e.innerText || e.textContent || "").trim() &&
                      o(e)
                    ) {
                      const t =
                        e.closest(
                          '.form-item, .weui-desktop-form__item, [class*="form-item"]',
                        ) || e.parentElement;
                      if (t) {
                        const e = t.querySelector(
                          '.mark-tag-select, .select-display, [class*="select"], .form-item-body',
                        );
                        if (e && o(e)) return e;
                      }
                    }
                  return null;
                },
                Te = () => {
                  const e = Se(),
                    t =
                      e &&
                      (e.querySelector(".select-display") ||
                        e.querySelector(".select-value") ||
                        e);
                  return ((t && (t.innerText || t.textContent)) || "").trim();
                },
                Ie = await s(Se, 4e3, 300);
              if (Ie)
                if (Te().includes("含AI生成内容"))
                  (n('video mark tag is already set to "含AI生成内容"'),
                    (C.markTag = "already_set"));
                else {
                  (n("clicking mark tag select trigger..."),
                    r(
                      Ie.querySelector(".select-display") ||
                        Ie.querySelector(".select-value") ||
                        Ie.querySelector(".select-arrow") ||
                        Ie,
                    ),
                    await t(800));
                  const Pe = () => {
                      const e = h(
                        '.mark-tag-option, .option-main, [class*="mark-tag-option"], [class*="option-main"]',
                      );
                      for (const t of e)
                        if (
                          "含AI生成内容" ===
                            (t.innerText || t.textContent || "").trim() &&
                          o(t)
                        )
                          return t;
                      return h("div, span, li, p").find(
                        (e) =>
                          "含AI生成内容" ===
                            (e.innerText || e.textContent || "").trim() &&
                          o(e) &&
                          e.children.length <= 2,
                      );
                    },
                    ke = await s(Pe, 4e3, 300);
                  if (ke) {
                    (n('clicking "含AI生成内容" option...'),
                      r(ke.querySelector(".option-main") || ke));
                    const Ce = await s(
                      () => Te().includes("含AI生成内容"),
                      4e3,
                      300,
                    );
                    ((C.markTag = Ce ? "done" : "not_confirmed"),
                      n("video mark tag confirmation:", C.markTag));
                  } else
                    (n('"含AI生成内容" option not found in dropdown options'),
                      (C.markTag = "option_not_found"));
                }
              else
                (n("video mark tag trigger not found on page"),
                  (C.markTag = "trigger_not_found"));
            } catch (Ee) {
              (n("video mark tag setting error:", Ee && Ee.message),
                (C.markTag = "error:" + (Ee && Ee.message)));
            }
            if (!["done", "already_set"].includes(C.markTag))
              return {
                success: !0,
                manualRequired: !0,
                manualReason:
                  "未能确认视频号“含AI生成内容”标注，请在发布页检查后继续。",
                manualReasonEn:
                  "Check the AI-generated content label on the WeChat Channels publishing page before continuing.",
                report: C,
              };
          }
          await t(800);
          let L = !1,
            H = async () => !1,
            M = () => "";
          const F = (e) => {
            const t = String(e || "")
              .trim()
              .match(
                /^(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?\s*[T\s]\s*(\d{1,2}):(\d{2})(?::\d{2})?$/,
              );
            return t
              ? `${t[1]}-${t[2].padStart(2, "0")}-${t[3].padStart(2, "0")} ${t[4].padStart(2, "0")}:${t[5]}`
              : "";
          };
          C.scheduleExpected = F(e.scheduleDatetime);
          const j = () => {
            C.scheduled = !1;
            const t = C.scheduleError || "schedule_value_not_confirmed";
            return {
              success: !0,
              scheduled: !1,
              published: !1,
              manualRequired: !0,
              manualReason: `视频号${{ invalid_schedule_datetime: "定时发布时间格式无效", schedule_mode_not_found: "未找到定时发表选项", schedule_calendar_not_visible: "定时日历未打开", schedule_date_unavailable: "未找到可选的目标日期", schedule_time_popup_not_visible: "时间选择列表未打开", schedule_hour_unavailable: "目标小时不可选", schedule_minute_unavailable: "目标分钟不可选", schedule_value_not_confirmed: "页面未确认目标发布时间" }[t.split(":")[0]] || "定时发布时间设置未完成"}（${t}；要求：${C.scheduleExpected || e.scheduleDatetime || "未指定"}，页面：${C.scheduleActual || "未读取到完整时间"}），请检查后继续`,
              manualReasonEn: `Check the WeChat Channels schedule (${t}). Requested: ${C.scheduleExpected || e.scheduleDatetime || "unspecified"}. On page: ${C.scheduleActual || "time unavailable"}.`,
              report: C,
            };
          };
          if (e.schedulePublish && e.scheduleDatetime) {
            if (
              (P ||
                (n("waiting for video upload before setting schedule"),
                (P = await I())),
              !P)
            )
              return {
                success: !1,
                step: "wait_video_upload_for_schedule",
                error: wxFailText
                  ? `视频号视频上传失败：${wxFailText}`
                  : "视频号视频上传超时：5 分钟内未完成上传或转码，请检查视频格式、大小或网络",
                pageMessage: wxFailText || void 0,
              };
            try {
              const xe = (e) => {
                  const t = Array.from(p.querySelectorAll(e)),
                    n = Array.from(document.querySelectorAll(e));
                  return Array.from(new Set([...t, ...n]));
                },
                Ae = '.weui-desktop-picker__panel, [class*="picker__panel"]',
                Re =
                  ".weui-desktop-picker__value, .weui-desktop-picker__value_input";
              let Be = null;
              const De = (e) =>
                  o(e) && !e.closest(`${Ae}, .weui-desktop-picker__time`),
                qe = () => xe(Ae).find(o),
                Ue = () => {
                  const e = xe(
                      'input[placeholder*="发表时间"], input[placeholder*="发布时间"], input[placeholder*="选择发表"], input[placeholder*="选择发布"]',
                    ),
                    t = xe(Re),
                    n = xe("span, div, p").filter(
                      (e) =>
                        /^(?:请)?选择(?:发表|发布)时间$/.test(
                          (e.innerText || e.textContent || "").trim(),
                        ) && 0 === e.children.length,
                    );
                  return Array.from(new Set([...e, ...t, ...n])).filter(
                    (e) =>
                      De(e) &&
                      !e.disabled &&
                      !e.hasAttribute("disabled") &&
                      "true" !== e.getAttribute("aria-disabled"),
                  );
                };
              ((M = () => {
                const e = Be && !1 !== Be.isConnected ? [Be] : Ue(),
                  t = Array.from(
                    new Set(
                      e.flatMap((e) => [e, ...e.querySelectorAll("input")]),
                    ),
                  )
                    .filter(De)
                    .map((e) => F(e.value || e.innerText || e.textContent))
                    .filter(Boolean),
                  n = Array.from(new Set(t));
                return 1 === n.length ? n[0] : "";
              }),
                (H = async () => {
                  C.scheduleStep = "verify_value";
                  let e = null;
                  const t = Boolean(
                    await s(
                      () => (
                        (C.scheduleActual = M()),
                        C.scheduleExpected &&
                        C.scheduleActual === C.scheduleExpected
                          ? (null === e && (e = Date.now()),
                            Date.now() - e >= 600)
                          : ((e = null), !1)
                      ),
                      4e3,
                      200,
                    ),
                  );
                  return (
                    t || (C.scheduleError = "schedule_value_not_confirmed"),
                    t
                  );
                }));
              const $e = C.scheduleExpected;
              if (!$e) throw new Error("invalid_schedule_datetime");
              const Ne = $e.split(" "),
                Ye = Ne[0] || "",
                Oe = Ne[1] || "18:00",
                Le = Oe.split(":"),
                He = String(parseInt(Le[0] || "18", 10)).padStart(2, "0"),
                Me = String(parseInt(Le[1] || "00", 10)).padStart(2, "0"),
                Fe = String(parseInt(Ye.split("-")[2] || "3", 10)),
                je = Ye + " " + Oe;
              n("parsed schedule target datetime:", {
                targetDate: Ye,
                targetTime: Oe,
                targetDayStr: Fe,
                targetHourStr: He,
                targetMinStr: Me,
              });
              const Xe = async () => {
                n("activating 定时发表 mode...");
                const e = await s(
                  () => {
                    const e = (() => {
                      const e = xe(
                          'label, [role="radio"], .weui-desktop-form__check-label, div, span, p',
                        ).filter((e) => {
                          const t = (
                            e.innerText ||
                            e.textContent ||
                            ""
                          ).replace(/\s+/g, "");
                          return (
                            /^(?:定时发表|定时发布|定时)$/.test(t) &&
                            e.children.length <= 3
                          );
                        }),
                        t = xe('input[type="radio"], [role="radio"]')
                          .map(
                            (e) =>
                              e.closest(
                                'label, [role="radio"], .weui-desktop-form__check-label',
                              ) || e.parentElement,
                          )
                          .filter(
                            (e) =>
                              e &&
                              /^定时(?:发表|发布)?/.test(
                                (e.innerText || e.textContent || "").trim(),
                              ),
                          );
                      return Array.from(new Set([...e, ...t]))
                        .filter(
                          (e) =>
                            o(e) &&
                            (!e.closest('button, [role="button"]') ||
                              e.closest('[role="radio"]')),
                        )
                        .sort((e, t) => {
                          const n = (e) =>
                            e.matches(
                              'label, [role="radio"], .weui-desktop-form__check-label',
                            )
                              ? 0
                              : e.querySelector(
                                    'input[type="radio"], [role="radio"]',
                                  )
                                ? 1
                                : 2;
                          return n(e) - n(t);
                        });
                    })();
                    return e.length ? e : null;
                  },
                  6e3,
                  200,
                );
                if (!e) throw new Error("schedule_mode_not_found");
                const t = Array.from(
                  new Set(
                    e.flatMap((e) => {
                      const t = e.closest(
                        'label, [role="radio"], .weui-desktop-form__check-label',
                      );
                      return [
                        t || e,
                        (t || e).querySelector(
                          'input[type="radio"], [role="radio"]',
                        ),
                      ].filter(Boolean);
                    }),
                  ),
                );
                for (const e of t)
                  if (
                    !e.disabled &&
                    "true" !== e.getAttribute("aria-disabled") &&
                    (e.checked ||
                      "true" === e.getAttribute("aria-checked") ||
                      r(e),
                    await s(() => qe() || Ue()[0], 6e3, 200))
                  )
                    return;
              };
              ((C.scheduleStep = "activate_mode"), await Xe());
              const We = new Set(),
                ze = [],
                Ke = (e) => ({
                  tag: e.tagName,
                  class: String(e.className || "").slice(0, 180),
                }),
                Ve = async () => {
                  const e = qe();
                  if (e) return e;
                  for (const t of Ue()) {
                    const n = t.closest(Re) || t,
                      o =
                        t.closest(".weui-desktop-picker__date") &&
                        t.closest("dt.weui-desktop-picker__dt, dt"),
                      i = o && o.querySelector("i.weui-desktop-icon__date"),
                      a = i && i.closest(".weui-desktop-picker__icon-wrap"),
                      c = Array.from(
                        new Set(
                          [t.querySelector("input") || t, t, n, i, a, o].filter(
                            Boolean,
                          ),
                        ),
                      );
                    for (const t of c) {
                      if (!De(t) || We.has(t)) continue;
                      if ((We.add(t), (Be = n), "INPUT" === t.tagName)) {
                        ze.push({ ...Ke(t), action: "focus" });
                        try {
                          t.focus();
                        } catch (e) {}
                        const n = await s(qe, 1200, 200);
                        if (n) return n;
                      }
                      (ze.push({ ...Ke(t), action: "click" }), r(t));
                      const o = await s(qe, 2400, 200);
                      if (o) return o;
                    }
                  }
                  return null;
                };
              C.scheduleStep = "open_calendar";
              const Ge = await s(Ve, 12e3, 300);
              if (!Ge)
                throw (
                  (C.scheduleCalendarDiagnostics = {
                    actions: ze.slice(0, 16),
                    panels: xe(Ae)
                      .slice(0, 8)
                      .map((e) => ({ ...Ke(e), visible: o(e) })),
                    visibleDateTables: xe(".weui-desktop-picker__table").filter(
                      o,
                    ).length,
                  }),
                  new Error("schedule_calendar_not_visible")
                );
              n("picker panel located, searching for date day anchor:", Fe);
              const Qe = parseInt(Ye.split("-")[0] || "", 10),
                Ze = parseInt(Ye.split("-")[1] || "", 10),
                Je = () => {
                  const e = [Ge, Ge.parentElement, p, document].filter(Boolean);
                  for (const t of e) {
                    const e = Array.from(
                      t.querySelectorAll(
                        '.weui-desktop-picker__hd, .weui-desktop-picker__header, [class*="picker__header"], [class*="picker-header"], [class*="calendar-header"], [class*="month-title"], [class*="picker__title"]',
                      ),
                    ).concat(
                      Array.from(t.querySelectorAll("div, span, p, dt")).filter(
                        (e) => {
                          const t = (e.innerText || e.textContent || "").trim();
                          return (
                            t.length <= 20 &&
                            /\d{4}\s*(?:年|[-/.])\s*\d{1,2}/.test(t)
                          );
                        },
                      ),
                    );
                    for (const t of e) {
                      if (!o(t)) continue;
                      const e = (t.innerText || t.textContent || "").match(
                        /(\d{4})\s*(?:年\s*|[-/.]\s*)(\d{1,2})(?:\s*月)?/,
                      );
                      if (e) return { year: Number(e[1]), month: Number(e[2]) };
                    }
                  }
                  return null;
                },
                et = (e) => {
                  const t =
                      "next" === e
                        ? /下个月|下一月|next\s*month|\bnext\b/i
                        : /上个月|上一月|previous\s*month|\bprev(ious)?\b/i,
                    n = "next" === e ? /next|right/i : /prev|previous|left/i,
                    r = [Ge, Ge.parentElement, p, document].filter(Boolean),
                    i = Array.from(
                      new Set(
                        r.flatMap((e) =>
                          Array.from(
                            e.querySelectorAll(
                              'button, a, i, span, div, [role="button"]',
                            ),
                          ),
                        ),
                      ),
                    ).find((e) => {
                      if (!o(e)) return !1;
                      const r = (
                          (e.getAttribute("aria-label") || "") +
                          " " +
                          (e.getAttribute("title") || "") +
                          " " +
                          (e.innerText || e.textContent || "")
                        ).trim(),
                        i = "string" == typeof e.className ? e.className : "";
                      return (
                        t.test(r) ||
                        (n.test(i) && /picker|calendar|month/.test(i))
                      );
                    });
                  if (!i) return null;
                  let a = i;
                  for (let e = 0; a && e < 3; e++, a = a.parentElement) {
                    const e = "string" == typeof a.className ? a.className : "";
                    if (
                      "BUTTON" === a.tagName ||
                      "A" === a.tagName ||
                      "button" === a.getAttribute("role") ||
                      /picker|calendar|next|prev/.test(e)
                    )
                      return a;
                  }
                  return i;
                },
                tt = (e) => 12 * e.year + e.month,
                nt = async () => {
                  const e = Je();
                  if (e && e.year === Qe && e.month === Ze) return !0;
                  if (e && Number.isFinite(Qe) && e.year !== Qe) return !1;
                  const i = xe(".weui-desktop-picker__panel__label").filter(
                    (e) =>
                      o(e) &&
                      /^\d{1,2}\s*月$/.test(
                        (e.innerText || e.textContent || "").trim(),
                      ),
                  )[0];
                  if (!i || !Number.isFinite(Ze)) return !1;
                  (n(
                    "opening Channels month panel from label:",
                    (i.innerText || i.textContent || "").trim(),
                  ),
                    r(i),
                    await t(400));
                  const a = await s(
                    () =>
                      xe(
                        ".weui-desktop-picker__panel__bd a, .weui-desktop-picker__table a, a",
                      ).find((e) => {
                        if (!o(e)) return !1;
                        const t = (e.innerText || e.textContent || "").trim(),
                          n =
                            "string" == typeof e.className
                              ? e.className
                              : e.getAttribute("class") || "";
                        return Number(t) === Ze && !/disabled/i.test(n);
                      }),
                    5e3,
                    200,
                  );
                  return (
                    !!a &&
                    (n("selecting target month from Channels month panel:", Ze),
                    r(a),
                    Boolean(
                      await s(
                        () => {
                          const e = (i.innerText || i.textContent || "").trim();
                          return new RegExp(`^0?${Ze}\\s*月$`).test(e);
                        },
                        3e3,
                        200,
                      ),
                    ))
                  );
                };
              if (Number.isFinite(Qe) && Number.isFinite(Ze)) {
                const ut = await nt();
                let dt = null;
                for (let pt = 0; !ut && pt < 14; pt++) {
                  const ht = Je() || dt;
                  if (!ht) {
                    const gt = new Date();
                    dt = { year: gt.getFullYear(), month: gt.getMonth() + 1 };
                    continue;
                  }
                  if (tt(ht) === 12 * Qe + Ze) break;
                  const bt = tt(ht) < 12 * Qe + Ze ? "next" : "prev",
                    ft = et(bt);
                  if (!ft) {
                    n(
                      `calendar ${bt} month button not found; current month:`,
                      ht,
                    );
                    break;
                  }
                  (n(
                    `switching calendar from ${ht.year}-${ht.month} to target ${Qe}-${Ze}`,
                  ),
                    r(ft));
                  const mt = tt(ht);
                  (await s(
                    () => {
                      const e = Je();
                      return !e || tt(e) !== mt;
                    },
                    2500,
                    200,
                  ),
                    (dt =
                      "next" === bt
                        ? {
                            year: 12 === ht.month ? ht.year + 1 : ht.year,
                            month: 12 === ht.month ? 1 : ht.month + 1,
                          }
                        : {
                            year: 1 === ht.month ? ht.year - 1 : ht.year,
                            month: 1 === ht.month ? 12 : ht.month - 1,
                          }));
                }
              }
              C.scheduleStep = "select_date";
              const ot = Array.from(
                Ge.querySelectorAll(
                  "table.weui-desktop-picker__table a, .weui-desktop-picker__table a, table.weui-desktop-picker__table button, .weui-desktop-picker__table button, [data-date], [data-value]",
                ),
              ).filter((e) => {
                const t = (e.textContent || "").trim(),
                  n = (e.className || "").toString(),
                  r =
                    e.getAttribute("data-date") ||
                    e.getAttribute("data-value") ||
                    "";
                return (
                  (t === Fe || r === Ye) &&
                  !n.includes("disabled") &&
                  !n.includes("faded") &&
                  o(e)
                );
              });
              let rt = !1;
              if (!(ot.length > 0))
                throw new Error("schedule_date_unavailable");
              (n("clicking date day anchor:", Fe),
                r(ot[0]),
                await t(1e3),
                (rt = !0),
                (C.scheduleStep = "select_time"));
              const it = () =>
                  xe(
                    "dd.weui-desktop-picker__dd__time, .weui-desktop-picker__dd__time",
                  ).find(o) ||
                  xe("dl.weui-desktop-picker__time, .weui-desktop-picker__time")
                    .filter(o)
                    .map((e) => e.querySelector("dd"))
                    .find(o),
                at = async () => {
                  const e = it();
                  if (e) return e;
                  const n = xe(
                    "dl.weui-desktop-picker__time, .weui-desktop-picker__time",
                  );
                  for (const e of n) {
                    if (!o(e)) continue;
                    (r(
                      [e.querySelector("dt"), e.querySelector("input"), e].find(
                        o,
                      ),
                    ),
                      await t(300));
                    const n = it();
                    if (n) return n;
                  }
                  const i = xe(
                    'i.weui-desktop-icon__time, input[placeholder*="请选择时间"]',
                  );
                  for (const e of i) {
                    if (!o(e)) continue;
                    (r(e), await t(300));
                    const n = it();
                    if (n) return n;
                  }
                  return null;
                };
              if (!(await s(at, 6e3, 300)))
                throw new Error("schedule_time_popup_not_visible");
              const st = (e, t) => {
                  const n = it(),
                    r =
                      n &&
                      n.querySelector(
                        `ol.weui-desktop-picker__time__${e}, .weui-desktop-picker__time__${e}`,
                      );
                  return r
                    ? Array.from(r.querySelectorAll("li")).find((e) => {
                        const n = (e.textContent || e.innerText || "")
                            .trim()
                            .match(/\d+/),
                          r = n ? parseInt(n[0], 10) : -1,
                          i = (e.className || "").toString();
                        return (
                          r === Number(t) &&
                          o(e) &&
                          !/disabled/i.test(i) &&
                          "true" !== e.getAttribute("aria-disabled")
                        );
                      })
                    : null;
                },
                ct = await s(() => st("hour", He), 4e3, 200);
              if (!ct) throw new Error(`schedule_hour_unavailable:${He}`);
              (r(ct), await t(600));
              const lt = await s(
                async () => (await at(), st("minute", Me)),
                4e3,
                200,
              );
              if (!lt) throw new Error(`schedule_minute_unavailable:${Me}`);
              (r(lt),
                await t(600),
                r(
                  p.querySelector(".post-edit-wrap") ||
                    p.querySelector(".weui-desktop-layout__main") ||
                    document.body,
                ),
                await t(500),
                (L = rt && (await H())),
                n(
                  L
                    ? "scheduled time set successfully to:"
                    : "scheduled time could not be fully selected:",
                  je,
                ));
            } catch (yt) {
              ((C.scheduleActual = M()),
                (C.scheduleError = (yt && yt.message) || String(yt)),
                n("schedule setting error:", yt && yt.message));
            }
          if (((C.scheduled = L), e.schedulePublish && !L)) return j();
          }
          let X = e.coverBlob || e.coverBlobHorizontal;
          if (X) {
            const wt = [];
            try {
              if (
                (n(
                  "cover provided; waiting for video upload before opening cover editor",
                ),
                (P = await I()),
                !P)
              )
                return {
                  success: !1,
                  step: "wait_video_upload_for_cover",
                  error: wxFailText
                    ? `视频号视频上传失败：${wxFailText}`
                    : "视频号视频上传超时：5 分钟内未完成上传或转码，请检查视频格式、大小或网络",
                  pageMessage: wxFailText || void 0,
                };
              ("string" == typeof X &&
                /^data:image\/webp[;,]/i.test(X) &&
                ((X = await new Promise((e) => {
                  const t = new Image();
                  ((t.onload = () => {
                    try {
                      const n = document.createElement("canvas");
                      ((n.width = t.naturalWidth || t.width),
                        (n.height = t.naturalHeight || t.height),
                        n.getContext("2d").drawImage(t, 0, 0),
                        e(n.toDataURL("image/png")));
                    } catch (t) {
                      (n(
                        "WebP-to-PNG cover conversion failed:",
                        t && t.message,
                      ),
                        e(X));
                    }
                  }),
                    (t.onerror = () => {
                      (n("WebP cover could not be decoded; using source image"),
                        e(X));
                    }),
                    (t.src = X));
                })),
                n("WebP cover normalized to PNG for Channels editor")),
                n("=== [WX-COVER] Starting WeChat Channels cover setup ==="));
              const vt = (e, t) => {
                  const n = [],
                    o = t ? [t] : [p, document];
                  for (const t of o)
                    if (t && t.querySelectorAll)
                      try {
                        t.querySelectorAll(e).forEach((e) => {
                          n.includes(e) || n.push(e);
                        });
                      } catch (e) {}
                  return n;
                },
                _t = (e) => {
                  if (!e) return;
                  const t =
                      (e.ownerDocument && e.ownerDocument.defaultView) ||
                      window,
                    n = { bubbles: !0, cancelable: !0, composed: !0, view: t };
                  try {
                    e.dispatchEvent(new t.PointerEvent("pointerover", n));
                  } catch (e) {}
                  try {
                    e.dispatchEvent(new t.MouseEvent("mouseover", n));
                  } catch (e) {}
                  try {
                    e.dispatchEvent(new t.MouseEvent("mouseenter", n));
                  } catch (e) {}
                },
                St = a(X, "", "image/png");
              let Tt = null,
                It = null,
                Pt = !1;
              const kt = new Set();
              let Ct = "";
              function d(e, t) {
                if (Tt || !e) return;
                const n = new t.File([St], St.name, { type: St.type }),
                  o = new t.DataTransfer();
                (o.items.add(n),
                  (e.files = o.files),
                  e.files?.[0] === n &&
                    ((Tt = e),
                    (It = n),
                    e.dispatchEvent(
                      new t.Event("input", { bubbles: !0, composed: !0 }),
                    ),
                    e.dispatchEvent(
                      new t.Event("change", { bubbles: !0, composed: !0 }),
                    )));
              }
              const Et = (e) => {
                  try {
                    if (!e?.HTMLInputElement || wt.some((t) => t.win === e))
                      return;
                    const t = e.HTMLInputElement.prototype,
                      n = t.click,
                      o = function (...t) {
                        if (
                          !Pt ||
                          "file" !== this.type ||
                          /video|mp4|mov/i.test(this.accept || "")
                        )
                          return Reflect.apply(n, this, t);
                        d(this, e);
                      };
                    t.click = o;
                    const r = [];
                    wt.push({
                      win: e,
                      restore() {
                        (t.click === o && (t.click = n), r.forEach((e) => e()));
                      },
                    });
                    const i = e.FileReader?.prototype;
                    for (const e of [
                      "readAsDataURL",
                      "readAsArrayBuffer",
                      "readAsBinaryString",
                      "readAsText",
                    ]) {
                      const t = i?.[e];
                      if ("function" != typeof t) continue;
                      const n = function (e) {
                        const n = Reflect.apply(t, this, arguments);
                        return (
                          e === It &&
                            1 === this.readyState &&
                            (kt.add(this),
                            this.addEventListener(
                              "loadend",
                              () => {
                                (kt.delete(this),
                                  this.error &&
                                    (Ct =
                                      "封面文件读取失败：" + this.error.name));
                              },
                              { once: !0 },
                            )),
                          n
                        );
                      };
                      ((i[e] = n),
                        r.push(() => {
                          i[e] === n && (i[e] = t);
                        }));
                    }
                  } catch (e) {}
                },
                xt = () => {
                  const e = [
                      "设置封面",
                      "编辑封面",
                      "更换封面",
                      "选择封面",
                      "添加封面",
                      "修改封面",
                    ],
                    t = vt('button, [role="button"], div, span, a').find(
                      (t) => {
                        if (!o(t)) return !1;
                        const n = (t.innerText || t.textContent || "").trim();
                        return e.some(
                          (e) => n === e || (n.includes(e) && n.length < 24),
                        );
                      },
                    );
                  if (t)
                    return ((e) => {
                      let t = e;
                      for (let e = 0; t && e < 5; e++, t = t.parentElement) {
                        const e =
                          "string" == typeof t.className ? t.className : "";
                        if (
                          "BUTTON" === t.tagName ||
                          "button" === t.getAttribute("role") ||
                          /btn|button|edit|cover|clickable|pointer/.test(e)
                        )
                          return t;
                      }
                      return e;
                    })(t);
                  const n = [
                    ".vertical-cover-wrap",
                    ".cover-img-vertical",
                    ".cover-img-wrap",
                    ".cover-wrap",
                    ".edit-btn",
                    ".post-cover-wrap",
                    ".cover-preview",
                    '[class*="cover-wrap"]',
                    '[class*="cover-img"]',
                    '[class*="vertical-cover"]',
                  ];
                  for (const e of n) {
                    const t = vt(e).find(o);
                    if (t) {
                      _t(t);
                      const e =
                        t.querySelector &&
                        t.querySelector(
                          '.edit-btn, [class*="edit"], button, [role="button"]',
                        );
                      return e && o(e) ? e : t;
                    }
                  }
                  return null;
                },
                At = await s(xt, 18e4, 500);
              if (At) {
                (n(
                  "=== [WX-COVER] Found cover edit trigger on page, clicking...",
                ),
                  _t(At),
                  await t(300),
                  r(At),
                  await t(2e3));
                const Rt = () => {
                  const e = [
                    ".weui-desktop-dialog",
                    ".weui-desktop-dialog__wrp",
                    '[role="dialog"]',
                    ".ant-modal",
                    ".semi-modal",
                    ".post-cover-dialog",
                    '[class*="dialog"]',
                    '[class*="modal"]',
                  ];
                  for (const t of e) {
                    const e = vt(t);
                    for (const t of e) {
                      if (!o(t)) continue;
                      const e = t.textContent || "";
                      if (
                        e.includes("编辑封面") ||
                        e.includes("上传封面") ||
                        e.includes("选择封面") ||
                        e.includes("从视频中选择封面")
                      )
                        return t;
                    }
                  }
                  return null;
                };
                let Bt = await s(Rt, 3e4, 300);
                if (!Bt) {
                  const Mt = [
                    At.parentElement,
                    At.parentElement && At.parentElement.parentElement,
                    At.querySelector &&
                      At.querySelector(
                        'button, [role="button"], .edit-btn, [class*="edit"]',
                      ),
                  ].filter(Boolean);
                  for (const Ft of Mt)
                    if ((_t(Ft), r(Ft), (Bt = await s(Rt, 15e3, 250)), Bt))
                      break;
                }
                if (!Bt)
                  for (let jt = 0; jt < 12 && !Bt; jt++) {
                    const Xt = xt();
                    (Xt && (_t(Xt), await t(500), r(Xt)),
                      await t(8500),
                      (Bt = Rt()));
                  }
                if ((n("=== [WX-COVER] Cover dialog located:", !!Bt), !Bt))
                  throw new Error("cover_dialog_not_found");
                const Dt = async (e, t, n) => {
                    const r = await s(
                      async () => {
                        if (Ct) return { coverError: Ct };
                        const t = Rt(),
                          n = vt(
                            '[role="alert"], .error-message, .weui-desktop-toast, .weui-desktop-form__tips_warn',
                          )
                            .filter(o)
                            .map((e) => {
                              const n = (
                                e.innerText ||
                                e.textContent ||
                                ""
                              ).trim();
                              return (t?.contains(e) || /封面|图片/.test(n)) &&
                                /失败|错误|格式不支持|不支持.*格式|超过.*限制/.test(
                                  n,
                                )
                                ? n
                                : "";
                            })
                            .find(Boolean);
                        return n ? { coverError: n } : e();
                      },
                      t,
                      n,
                    );
                    if (r?.coverError) throw new Error(r.coverError);
                    return r;
                  },
                  qt = (e = Bt) => {
                    const t = vt('.text-wrap, [class*="text-wrap"]', e);
                    for (const e of t)
                      if ("上传封面" === (e.textContent || "").trim())
                        return e.closest(".wrap") || e.parentElement || e;
                    const n = vt(
                      ".img-wrap.initial-wrap, .initial-wrap, .weui-desktop-icon__add, [data-v-65c01af1].wrap",
                      e,
                    );
                    for (const e of n)
                      if (o(e))
                        return e.closest(".wrap") || e.parentElement || e;
                    const r = vt('.wrap, [class*="wrap"]', e);
                    for (const e of r)
                      if (o(e) && (e.textContent || "").includes("上传封面"))
                        return e;
                    const i = vt("div, span, button, a, p, label", e);
                    for (const e of i) {
                      if (!o(e)) continue;
                      const t = (e.textContent || "").trim();
                      if (
                        ("上传封面" === t ||
                          "重新上传" === t ||
                          "上传" === t) &&
                        0 === e.children.length
                      )
                        return e.closest(".wrap") || e.parentElement || e;
                    }
                    return null;
                  },
                  Ut = await s(qt, 6e3, 300);
                (n("=== [WX-COVER] Upload card located:", !!Ut),
                  Et(window),
                  document.querySelectorAll("iframe").forEach((e) => {
                    try {
                      Et(e.contentWindow);
                    } catch (e) {}
                  }));
                try {
                  Object.values(window.__WUJIE_ALL_APP || {}).forEach((e) =>
                    Et(e?.iframe?.contentWindow),
                  );
                } catch (Wt) {}
                const $t = (e) =>
                    !/video|mp4|mov/i.test(e.accept || "") &&
                    !1 !== e.isConnected,
                  Nt = new Set(vt('input[type="file"]')),
                  Yt = () => {
                    const e = Rt();
                    if (!e) return null;
                    const t = vt('input[type="file"]', e).filter($t),
                      n =
                        Ut && !1 !== Ut.isConnected
                          ? vt('input[type="file"]', Ut).filter($t)
                          : [];
                    if (1 === n.length) return n[0];
                    if (1 === t.length) return t[0];
                    const o = vt('input[type="file"]').filter(
                      (e) => !Nt.has(e) && $t(e),
                    );
                    return 1 === o.length ? o[0] : null;
                  };
                if (((Pt = !0), Ut && r(Ut), !Tt)) {
                  const zt = await s(() => Tt || Yt(), 1e4, 250);
                  !Tt && zt && d(zt, zt.ownerDocument?.defaultView || window);
                }
                if (((Pt = !1), !Tt))
                  throw new Error("cover_file_not_selected");
                const Ot = () => {
                  const e = Rt();
                  if (
                    !e ||
                    kt.size ||
                    "true" === e.getAttribute("aria-busy") ||
                    /(?:封面|图片)(?:正在上传|上传中)|正在上传(?:封面|图片)/.test(
                      e.innerText || "",
                    )
                  )
                    return null;
                  const t = Ut && e.contains(Ut) ? Ut : qt(e);
                  if (
                    t &&
                    ("true" === t.getAttribute("aria-busy") ||
                      /上传中|正在上传/.test(t.innerText || "") ||
                      vt('[role="progressbar"], [aria-busy="true"]', t).some(o))
                  )
                    return null;
                  const n = [e, e.closest(".weui-desktop-dialog__wrp")].filter(
                      Boolean,
                    ),
                    r =
                      /^(确认|确定|完成|保存|应用|下一步|确认并使用|确定裁剪)$/;
                  for (const e of n) {
                    const t = Array.from(
                      e.querySelectorAll(
                        '.weui-desktop-btn_primary, button.weui-desktop-btn_primary, .weui-desktop-dialog__ft button, [class*="primary"]',
                      ),
                    );
                    for (const e of t) {
                      if (!o(e)) continue;
                      const t = (e.innerText || e.textContent || "").trim(),
                        n =
                          "string" == typeof e.className
                            ? e.className
                            : e.getAttribute("class") || "";
                      if (
                        (r.test(t) ||
                          (/(确认|确定|完成|保存|应用)/.test(t) &&
                            t.length <= 12)) &&
                        !e.disabled &&
                        !e.hasAttribute("disabled") &&
                        "true" !== e.getAttribute("aria-disabled") &&
                        "true" !== e.getAttribute("aria-busy") &&
                        !/disabled|loading/.test(n)
                      )
                        return e;
                    }
                    const n = Array.from(
                      e.querySelectorAll(
                        'button, .weui-desktop-btn, [role="button"], a, div, span',
                      ),
                    );
                    for (const e of n) {
                      if (
                        !o(e) ||
                        e.querySelector('button, [role="button"], input')
                      )
                        continue;
                      const t = (e.innerText || e.textContent || "").trim(),
                        n =
                          "string" == typeof e.className
                            ? e.className
                            : e.getAttribute("class") || "";
                      if (
                        r.test(t) &&
                        !e.disabled &&
                        !e.hasAttribute("disabled") &&
                        "true" !== e.getAttribute("aria-disabled") &&
                        "true" !== e.getAttribute("aria-busy") &&
                        !/disabled|loading/.test(n)
                      )
                        return e;
                    }
                  }
                  return null;
                };
                let Lt = null;
                const Ht = await Dt(
                  () => {
                    const e = Ot(),
                      t = e && e === Lt;
                    return ((Lt = e), t ? e : null);
                  },
                  6e4,
                  400,
                );
                if (Ht) {
                  n(
                    '=== [WX-COVER] Clicking cover confirm button ("确认"):',
                    (Ht.innerText || Ht.textContent || "").trim(),
                  );
                  const Kt = (Ht.innerText || Ht.textContent || "").trim();
                  if ((r(Ht), "下一步" === Kt || "确定裁剪" === Kt)) {
                    const Vt = await Dt(
                      () => {
                        if (!Rt()) return { closed: !0 };
                        const e = Ot(),
                          t = (e?.innerText || e?.textContent || "").trim();
                        return e && t !== Kt && !/下一步|确定裁剪/.test(t)
                          ? { button: e }
                          : null;
                      },
                      45e3,
                      350,
                    );
                    if ((Vt?.button && r(Vt.button), !Vt))
                      throw new Error("cover_confirm_not_applied");
                  }
                  if (!(await Dt(() => !Rt(), 45e3, 350)))
                    throw new Error("cover_confirm_not_applied");
                  C.cover = "done";
                } else
                  (n("=== [WX-COVER] Cover confirm button not found ==="),
                    (C.cover = "confirm_not_found"));
              } else
                (n(
                  "=== [WX-COVER] Cover wrap trigger not found within timeout ===",
                ),
                  (C.cover = "trigger_not_found"));
            } catch (Gt) {
              (n("=== [WX-COVER] Cover setting error:", Gt && Gt.message),
                (C.cover = "error:" + (Gt && Gt.message)));
            } finally {
              wt.reverse().forEach((e) => {
                try {
                  e.restore();
                } catch (e) {}
              });
            }
          }
          if (X && "done" !== C.cover)
            return {
              success: !1,
              step: "cover_setup",
              error: `视频号封面设置未确认（封面状态：${C.cover || "unknown"}），请手动检查封面`,
              report: C,
            };
          let W = !1;
          if (e.autoPublish) {
            if (
              (P ||
                (n(
                  "settings completed; waiting for video upload/processing to finish before publishing",
                ),
                (P = await I())),
              !P)
            )
              return {
                success: !1,
                step: "wait_video_upload",
                error: wxFailText
                  ? `视频号视频上传失败：${wxFailText}`
                  : "视频号视频上传超时：5 分钟内未完成上传或转码，请检查视频格式、大小或网络",
                pageMessage: wxFailText || void 0,
              };
            const Qt = () => (T() ? null : S());
            let Zt = await s(Qt, 8e3, 400);
            if (Zt) {
              if (e.schedulePublish) {
                if (((L = await H()), (C.scheduled = L), !L)) return j();
                if (((Zt = Qt()), !Zt))
                  return {
                    success: !0,
                    scheduled: L,
                    manualRequired: !0,
                    manualReason:
                      "核对定时时间后，视频号上传或发表按钮状态发生变化，请检查页面后继续。",
                    manualReasonEn:
                      "The upload or Publish button changed after the schedule check. Review the WeChat Channels page.",
                    report: C,
                  };
              }
              if (e.productId && !u(C.product?.name))
                return O("发表前商品回显发生变化");
              n("clicking publish button:", (Zt.textContent || "").trim());
              const Jt = location.href;
              ((l = !0), r(Zt), await t(1500));
              const en = () => {
                  const e = h(
                    '.weui-desktop-dialog, [class*="dialog"], [class*="modal"], [role="dialog"]',
                  ).filter(
                    (e) =>
                      o(e) &&
                      e.querySelector &&
                      e.querySelector(
                        'button, .weui-desktop-btn, [role="button"]',
                      ),
                  );
                  return (
                    e.find((e) =>
                      /声明原创|直接发表/.test(
                        e.innerText || e.textContent || "",
                      ),
                    ) ||
                    e[0] ||
                    null
                  );
                },
                tn = (e, t) => {
                  if (!e) return null;
                  for (const n of t) {
                    const t = Array.from(
                      e.querySelectorAll(
                        'button, [role="button"], .weui-desktop-btn, a, div, span',
                      ),
                    ).find(
                      (e) =>
                        o(e) &&
                        (e.innerText || e.textContent || "").trim() === n &&
                        !e.querySelector('button, [role="button"], input'),
                    );
                    if (t) return { btn: t, label: n };
                  }
                  return null;
                };
              let nn = !1,
                on = "",
                rn = "";
              const an = await s(
                () => {
                  const e = en();
                  return e &&
                    /声明原创|直接发表/.test(e.innerText || e.textContent || "")
                    ? e
                    : null;
                },
                5e3,
                400,
              );
              if (an) {
                const cn = e.originalDeclaration || "ask";
                if ("ask" === cn)
                  ((nn = !0),
                    (on = "请选择“直接发表”或“声明原创”"),
                    (rn =
                      "Choose whether to publish directly or declare original content"),
                    (C.originalDeclaration = "waiting_for_user"));
                else {
                  const ln = "declare" === cn ? "声明原创" : "直接发表",
                    un = tn(an, [ln]);
                  un
                    ? (r(un.btn), (C.originalDeclaration = cn), await t(1800))
                    : ((nn = !0),
                      (on = `未找到“${ln}”按钮`),
                      (rn =
                        "declare" === cn
                          ? "The Declare original content button was not found"
                          : "The Publish directly button was not found"),
                      (C.originalDeclaration = "button_not_found"));
                }
              }
              if (!nn) {
                const dn = [
                  "确认发表",
                  "确定发表",
                  "确认",
                  "确定",
                  "继续",
                  "发表",
                ];
                for (let pn = 0; pn < 2; pn++) {
                  const hn = await s(
                    () => tn(en(), dn),
                    0 === pn ? 2500 : 1500,
                    400,
                  );
                  if (!hn) break;
                  if (
                    (r(hn.btn),
                    await t(1800),
                    !location.href.includes("/post/create"))
                  )
                    break;
                }
              }
              const sn = nn
                ? null
                : await s(
                    () =>
                      h(
                        '.weui-desktop-toast, [class*="toast"], [class*="Toast"], [class*="tips"], [class*="success"]',
                      ).find((e) => {
                        if (!o(e)) return !1;
                        const t = (e.innerText || e.textContent || "").trim();
                        return /^(?:(?:您的|你的)?(?:作品|视频))?(?:定时)?(?:(?:发表|发布|提交)成功|已(?:发表|发布|提交(?:审核|发表申请|发布申请)?)|(?:发表|发布)申请(?:已提交|提交成功))(?=$|[\s，。！,!.])/.test(
                          t,
                        );
                      })
                        ? "toast"
                        : location.href.includes("/post/create") ||
                            location.href === Jt
                          ? p.querySelector('input[placeholder*="短标题"]') ||
                            p.querySelector('input[type="file"]')
                            ? null
                            : "editor_gone"
                          : "route",
                    9e4,
                    800,
                  );
              (sn
                ? ((W = !0),
                  (C.publishConfirmedBy = sn),
                  n("publish confirmed by:", sn),
                  await t(1500))
                : nn || (W = !1),
                (C.manualRequired = nn),
                (C.manualReason = on),
                rn && (C.manualReasonEn = rn));
            }
          }
          return (
            (C.published = W),
            (C.publishClicked = l),
            {
              success: !0,
              published: W,
              publishClicked: l,
              scheduled: L,
              report: C,
            }
          );
        } catch (bn) {
          return {
            success: !1,
            step: "exception",
            publishClicked: l,
            error: bn && bn.message ? bn.message : String(bn),
          };
        }
      },
      args: [t],
    });
    return (
      (n && n[0] && n[0].result) || {
        success: !1,
        error: "no_result",
        submissionUnconfirmed: !0 === t.autoPublish,
      }
    );
  } catch (e) {
    return (
      console.error("[SyncPublish] runWeixinPublishViaScripting error:", e),
      {
        success: !1,
        error: e.message,
        submissionUnconfirmed: !0 === t.autoPublish,
      }
    );
  }
}

