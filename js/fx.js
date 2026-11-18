/* Harness micro-interaksi: setiap kesan didaftar di `effects`, dikawal oleh data/fx.json.
   Semua pendengar pasif; kerja berat dijadualkan melalui requestAnimationFrame. */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const halus = matchMedia('(hover: hover) and (pointer: fine)').matches;

export const effects = {
  ripple(o) {
    const selector = o.selector, tempoh = Number(o.duration) || 600;
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const el = e.target.closest(selector);
      if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;

      const b = el.getBoundingClientRect(), d = Math.max(b.width, b.height);
      if (!d) return;

      /* Had kecil: elak riak lama terkumpul jika animationend tidak tercetus. */
      const lama = el.getElementsByClassName('ripple');
      if (lama.length > 3) lama[0].remove();

      const s = document.createElement('span');
      s.className = 'ripple';
      s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - b.left - d / 2}px;top:${e.clientY - b.top - d / 2}px;--rp:${tempoh}ms`;
      el.appendChild(s);

      let selesai = false;
      const buang = () => { if (selesai) return; selesai = true; s.remove(); };
      s.addEventListener('animationend', buang, { once: true });
      setTimeout(buang, tempoh + 250);
    }, { passive: true });
  },

  tilt(o) {
    if (!halus) return;
    const max = Number(o.max) || 4;
    let el = null, kotak = null, px = 0, py = 0, raf = 0;

    const lukis = () => {
      raf = 0;
      if (!el || !kotak) return;
      const x = (px - kotak.left) / kotak.width - .5;
      const y = (py - kotak.top) / kotak.height - .5;
      el.style.setProperty('--ry', (x * max * 2).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-y * max * 2).toFixed(2) + 'deg');
    };

    const bersih = () => {
      if (!el) return;
      el.style.removeProperty('--rx');
      el.style.removeProperty('--ry');
      el.classList.remove('tilt-aktif');
      el = null; kotak = null;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    };

    document.addEventListener('pointerover', e => {
      if (e.pointerType === 'touch') return;
      const next = e.target.closest(o.selector);
      if (!next || next === el) return;
      bersih();
      el = next;
      kotak = next.getBoundingClientRect();
      px = e.clientX; py = e.clientY;
      next.classList.add('tilt-aktif');
    }, { passive: true });

    document.addEventListener('pointermove', e => {
      if (!el || e.pointerType === 'touch') return;
      px = e.clientX; py = e.clientY;
      if (!raf) raf = requestAnimationFrame(lukis);
    }, { passive: true });

    document.addEventListener('pointerout', e => {
      if (!el) return;
      const keluar = e.target.closest(o.selector);
      if (keluar !== el) return;
      if (e.relatedTarget && el.contains(e.relatedTarget)) return;
      bersih();
    }, { passive: true });

    addEventListener('scroll', bersih, { passive: true });
    addEventListener('resize', bersih, { passive: true });
  }
};

export function initFx(cfg) {
  const m = cfg.motion || {}, root = document.documentElement.style;
  if (m.duration) root.setProperty('--dur', m.duration);
  if (m.easing) root.setProperty('--ease', m.easing);
  if (m.stagger) root.setProperty('--stagger', m.stagger);
  if (reduce) return;
  for (const [name, opts] of Object.entries(cfg.effects || {})) effects[name]?.(opts);
}
