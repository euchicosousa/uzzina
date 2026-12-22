// Browser APIs that jsdom lacks and that the Base UI/cmdk primitives call.
// Import after "./dom-setup" (preloaded by bunfig).

class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (!("ResizeObserver" in globalThis))
  Object.assign(globalThis, { ResizeObserver: NoopResizeObserver });
// The router restores scroll through the global function.
Object.assign(globalThis, { scrollTo: () => {} });
if (!window.Element.prototype.scrollIntoView)
  window.Element.prototype.scrollIntoView = () => {};
if (!("CSS" in globalThis))
  Object.assign(globalThis, { CSS: { escape: (value: string) => value } });
Object.assign(globalThis, {
  KeyboardEvent: window.KeyboardEvent,
  MouseEvent: window.MouseEvent,
  PointerEvent: window.PointerEvent ?? window.MouseEvent,
});
