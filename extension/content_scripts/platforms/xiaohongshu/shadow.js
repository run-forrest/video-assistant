// Capture closed editor shadow roots; no window message command listener.
if (!window.__xhsShadowRoots) {
  window.__xhsShadowRoots = new WeakMap();
  const t = Element.prototype.attachShadow;
  ((Element.prototype.attachShadow = function (e) {
    const o = t.call(this, e);
    return (window.__xhsShadowRoots.set(this, o), o);
  }),
    console.log('[SyncPublish] attachShadow interceptor installed (closed shadow root capture).'));
}
