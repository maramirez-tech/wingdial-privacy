// Arrows and faded edges of the row of screens. Touch, trackpad and keyboard
// scroll it natively.
(() => {
  const s = document.querySelector('.strip');
  const prev = document.getElementById('prev'), next = document.getElementById('next');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const update = () => {
    const end = s.scrollWidth - s.clientWidth;
    const a = s.scrollLeft > 8, b = s.scrollLeft < end - 8;
    s.classList.toggle('more-left', a);
    s.classList.toggle('more-right', b);
    prev.setAttribute('aria-disabled', !a);
    next.setAttribute('aria-disabled', !b);
    prev.parentElement.hidden = end < 8;
  };
  const go = (dir) => {
    const [x, y] = s.querySelectorAll('figure');
    const card = y.offsetLeft - x.offsetLeft;
    const n = Math.max(1, Math.floor((s.clientWidth * 0.7) / card));
    s.scrollBy({ left: dir * n * card, behavior: still.matches ? 'auto' : 'smooth' });
  };
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  s.addEventListener('scroll', update, { passive: true });
  new ResizeObserver(update).observe(s);
  update();
})();
