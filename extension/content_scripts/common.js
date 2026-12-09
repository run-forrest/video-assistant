function resolvePublishBlobs(e) {
  if (globalThis.__syncPublishBlobData) {
    const t = globalThis.__syncPublishBlobData;
    ((e.videoBlob = t.videoBlob),
      (e.coverBlob = t.coverBlob || e.coverBlob || null),
      (e.coverBlobHorizontal = t.coverBlobHorizontal || e.coverBlobHorizontal || null),
      (globalThis.__syncPublishBlobData = null));
  }
  return e;
}
function wait(e) {
  return new Promise((t) => setTimeout(t, e));
}
function randomDelay(e = 500, t = 1500) {
  return wait(Math.floor(Math.random() * (t - e + 1)) + e);
}
function simulateClick(e) {
  if (!e) return;
  try {
    e.scrollIntoView({ block: 'center', inline: 'nearest' });
  } catch (e) {}
  const t = e.getBoundingClientRect(),
    n = t.left + t.width / 2,
    o = t.top + t.height / 2,
    s = (window.screenX || 0) + n,
    i = (window.screenY || 0) + o;
  try {
    e.focus();
  } catch (e) {}
  const r = {
    bubbles: !0,
    cancelable: !0,
    view: window,
    detail: 1,
    screenX: s,
    screenY: i,
    clientX: n,
    clientY: o,
    button: 0,
    buttons: 1,
  };
  try {
    (e.dispatchEvent(
      new PointerEvent('pointerover', {
        ...r,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: !0,
      }),
    ),
      e.dispatchEvent(
        new PointerEvent('pointerenter', {
          ...r,
          pointerId: 1,
          pointerType: 'mouse',
          isPrimary: !0,
        }),
      ));
  } catch (e) {}
  try {
    (e.dispatchEvent(new MouseEvent('mouseover', r)),
      e.dispatchEvent(new MouseEvent('mouseenter', r)));
  } catch (e) {}
  try {
    e.dispatchEvent(
      new PointerEvent('pointerdown', {
        ...r,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: !0,
      }),
    );
  } catch (e) {}
  try {
    e.dispatchEvent(new MouseEvent('mousedown', r));
  } catch (e) {}
  try {
    e.dispatchEvent(
      new PointerEvent('pointerup', {
        ...r,
        pointerId: 1,
        pointerType: 'mouse',
        isPrimary: !0,
      }),
    );
  } catch (e) {}
  try {
    e.dispatchEvent(new MouseEvent('mouseup', r));
  } catch (e) {}
  try {
    const t = new MouseEvent('click', r);
    e.dispatchEvent(t);
  } catch (e) {}
  try {
    e.click();
  } catch (e) {}
}
function simulateReactInput(e, t) {
  if (!e) return;
  const n = Object.getOwnPropertyDescriptor(e, 'value')?.set,
    o = Object.getPrototypeOf(e),
    s = Object.getOwnPropertyDescriptor(o, 'value')?.set;
  (s && n !== s ? s.call(e, t) : n ? n.call(e, t) : (e.value = t),
    e.dispatchEvent(new Event('input', { bubbles: !0 })),
    e.dispatchEvent(new Event('change', { bubbles: !0 })));
}
function simulateContentEditableInput(e, t) {
  if (e) {
    e.focus();
    try {
      (document.execCommand('selectAll', !1, null),
        document.execCommand('delete', !1, null),
        document.execCommand('insertText', !1, t));
    } catch (n) {
      e.textContent = t;
    }
    (e.dispatchEvent(new Event('input', { bubbles: !0 })),
      e.dispatchEvent(new Event('change', { bubbles: !0 })),
      e.dispatchEvent(new Event('blur', { bubbles: !0 })));
  }
}
async function simulateDragAndDrop(e, t, n, o) {
  if (!e) return !1;
  let s = t;
  if ('string' == typeof t && t.startsWith('data:'))
    try {
      const e = await fetch(t);
      s = await e.blob();
    } catch (e) {
      return (console.error('[SyncPublish] Failed to decode Data URL:', e), !1);
    }
  if (!(s instanceof Blob && s.size))
    return (
      console.error('[SyncPublish] Refusing to inject an empty or invalid file payload.'),
      !1
    );
  const i = new File([s], n, { type: o });
  console.log(
    `[SyncPublish] Reconstructed file: "${i.name}" | Size: ${i.size} bytes | Type: "${i.type}"`,
  );
  const r = new DataTransfer();
  r.items.add(i);
  const a = { bubbles: !0, cancelable: !0, dataTransfer: r };
  if ('INPUT' === e.tagName && 'file' === e.type) {
    ((e.files = r.files), e.dispatchEvent(new Event('change', { bubbles: !0 })));
    let t = e.parentElement;
    for (let e = 0; e < 3 && t; e++)
      (t.dispatchEvent(new DragEvent('dragenter', a)),
        t.dispatchEvent(new DragEvent('dragover', a)),
        t.dispatchEvent(new DragEvent('drop', a)),
        (t = t.parentElement));
  } else
    (e.dispatchEvent(new DragEvent('dragenter', a)),
      e.dispatchEvent(new DragEvent('dragover', a)),
      await wait(100),
      e.dispatchEvent(new DragEvent('drop', a)));
  return !0;
}
function showNotificationBanner(e, t = 1e4) {
  const n = document.getElementById('sync-publish-banner');
  n && n.remove();
  const o = document.createElement('div');
  ((o.id = 'sync-publish-banner'),
    (o.style.position = 'fixed'),
    (o.style.top = '0'),
    (o.style.left = '0'),
    (o.style.width = '100%'),
    (o.style.backgroundColor = '#6366f1'),
    (o.style.color = '#ffffff'),
    (o.style.padding = '12px 24px'),
    (o.style.zIndex = '999999'),
    (o.style.fontFamily = 'system-ui, -apple-system, sans-serif'),
    (o.style.fontSize = '14px'),
    (o.style.fontWeight = '600'),
    (o.style.display = 'flex'),
    (o.style.justifyContent = 'space-between'),
    (o.style.alignItems = 'center'),
    (o.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)'),
    (o.style.transition = 'all 0.3s ease'));
  const s = document.createElement('span');
  ((s.textContent = e), o.appendChild(s));
  const i = document.createElement('button');
  ((i.textContent = '✕'),
    (i.style.background = 'transparent'),
    (i.style.border = 'none'),
    (i.style.color = '#ffffff'),
    (i.style.fontSize = '16px'),
    (i.style.cursor = 'pointer'),
    (i.style.padding = '0 4px'),
    (i.onclick = () => o.remove()),
    o.appendChild(i),
    document.body.appendChild(o),
    t > 0 &&
      setTimeout(() => {
        o.parentNode &&
          ((o.style.transform = 'translateY(-100%)'), setTimeout(() => o.remove(), 300));
      }, t));
}
