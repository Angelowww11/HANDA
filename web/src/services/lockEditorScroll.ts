/** Keep the document and canvas still while the item editor owns scrolling. */
export function lockEditorScroll(panel: HTMLElement) {
  const root = document.documentElement;
  const body = document.body;
  const previous = [root.style.overflow, body.style.overflow];
  root.style.overflow = 'hidden';
  body.style.overflow = 'hidden';
  const stop = (event: Event) => {
    const zoom = event instanceof WheelEvent && (event.ctrlKey || event.metaKey);
    const pinch = event.type === 'touchmove' && (event as TouchEvent).touches.length > 1;
    if (panel.contains(event.target as Node) && !zoom && !pinch) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  const keys = (event: KeyboardEvent) => {
    const target = event.target as HTMLElement;
    const editable = target.closest('input, textarea, select, [contenteditable="true"]');
    if (
      !editable &&
      [
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        ' ',
        'PageUp',
        'PageDown',
        'Home',
        'End',
      ].includes(event.key)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };
  window.addEventListener('wheel', stop, { passive: false, capture: true });
  window.addEventListener('touchmove', stop, { passive: false, capture: true });
  window.addEventListener('keydown', keys, true);
  return () => {
    [root.style.overflow, body.style.overflow] = previous;
    window.removeEventListener('wheel', stop, true);
    window.removeEventListener('touchmove', stop, true);
    window.removeEventListener('keydown', keys, true);
  };
}
