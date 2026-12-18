// One More Game Studio - idioma, apariciones y escena 3D de la portada.
const root = document.documentElement;
root.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Idioma: español si el navegador está en español; inglés en el resto. Los botones lo cambian.
function setLang(l) {
  root.lang = l;
  document.querySelectorAll('[data-en]').forEach((el) => {
    if (!el.dataset.es) { el.dataset.es = el.innerHTML; }
    el.innerHTML = l === 'en' ? el.dataset.en : el.dataset.es;
  });
  document.querySelectorAll('[data-href-en]').forEach((el) => {
    if (!el.dataset.hrefEs) { el.dataset.hrefEs = el.getAttribute('href'); }
    el.setAttribute('href', l === 'en' ? el.dataset.hrefEn : el.dataset.hrefEs);
  });
  document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
  document.title = l === 'en' ? 'One More Game Studio – Mobile games you can\'t put down' : 'One More Game Studio – Juegos móviles para echar una partida más';
}
document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));
setLang(/^es/i.test(navigator.language || 'es') ? 'es' : 'en');

const top = document.querySelector('.top');
const onScroll = () => top.classList.toggle('scrolled', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const rv = document.querySelectorAll('.rv');
if ('IntersectionObserver' in window && !reduce) {
  const io = new IntersectionObserver((es) => {
    for (const e of es) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }
  }, { rootMargin: '0px 0px -8% 0px' });
  rv.forEach((el) => io.observe(el));
} else {
  rv.forEach((el) => el.classList.add('in'));
}

const hero = document.querySelector('.hero');
const canvas = hero.querySelector('canvas');
let gl = null;
try { gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl'); } catch (e) {}
if (gl) {
  import('./studio3d.js')
    .then((m) => m.startStudio(canvas, { base: new URL('./models/', import.meta.url).href, still: reduce }))
    .then(() => hero.classList.add('ready'))
    .catch((e) => console.warn(e));
}
