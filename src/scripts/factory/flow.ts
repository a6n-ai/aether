import { $$ } from './dom';

// Five steps in one panel: click one, or wait, and the panel beside it changes. It steps on by itself while in view.
export function runFlow(still = false) {
  document.querySelectorAll<HTMLElement>('[data-flow]').forEach((root) => {
    const tabs = $$<HTMLButtonElement>('.flow-step', root), panes = $$<HTMLElement>('.flow-pane', root);
    let now = 0, hold = false, seen = false;
    const set = (i: number) => {
      now = i;
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
      panes.forEach((p, k) => { p.dataset.on = String(k === i); });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { hold = true; set(i); });
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); const n = (now + d + tabs.length) % tabs.length; set(n); tabs[n].focus(); hold = true; }
      });
    });
    root.addEventListener('pointerenter', () => { hold = true; });
    root.addEventListener('pointerleave', () => { hold = false; });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }, { threshold: .4 }).observe(root);
    if (!still) setInterval(() => { if (seen && !hold) set((now + 1) % tabs.length); }, 4500);
  });
}
