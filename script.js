// Utilities
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));

// Mobile nav
const navToggle = $('.nav-toggle');
const siteNav = $('#site-nav');
navToggle?.addEventListener('click', () => {
  const open = siteNav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});
$$('#site-nav a').forEach(a=>a.addEventListener('click',()=>{ siteNav.classList.remove('open'); navToggle.setAttribute('aria-expanded','false'); }));

// Year
$('#year').textContent = new Date().getFullYear();

// Back to top
const backTop = $('#back-to-top');
const onScroll = () => {
  const y = window.scrollY || document.documentElement.scrollTop;
  backTop.classList.toggle('show', y > 600);
};
window.addEventListener('scroll', onScroll, {passive:true});
backTop?.addEventListener('click', ()=>window.scrollTo({top:0, behavior:'smooth'}));

// Dialog helpers
const openers = $$('[data-open-modal]');
openers.forEach(btn=>btn.addEventListener('click', (e)=>{
  e.preventDefault();
  const id = btn.getAttribute('data-open-modal');
  const dlg = document.getElementById(id);
  if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
}));
$$('.modal-close').forEach(btn=>btn.addEventListener('click', (e)=>{
  const dlg = btn.closest('dialog');
  dlg?.close();
}));

// Smooth scrolling for anchor links (fallback for browsers without CSS support)
$$('a[href^="#"]:not([data-open-modal])').forEach(link=>{
  link.addEventListener('click', (e)=>{
    const id = link.getAttribute('href').slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// Cookie consent
const COOKIE_KEY = 'consent';
const banner = $('#cookie-banner');
const cookieForm = $('#cookie-form');
const chkAnalytics = $('#cookie-analytics');
const saveChoice = (value)=> localStorage.setItem(COOKIE_KEY, JSON.stringify(value));
const getChoice = ()=> { try{ return JSON.parse(localStorage.getItem(COOKIE_KEY)); }catch{ return null; } };

const choice = getChoice();
if (!choice) banner?.classList.add('show');

$('#cookie-accept')?.addEventListener('click', ()=>{ saveChoice({necessary:true, analytics:true}); banner.classList.remove('show'); });
$('#cookie-reject')?.addEventListener('click', ()=>{ saveChoice({necessary:true, analytics:false}); banner.classList.remove('show'); });
$('#cookie-settings')?.addEventListener('click', ()=>{ chkAnalytics.checked = !!(getChoice()?.analytics); document.getElementById('modal-cookies')?.showModal(); });
$('#cookie-save')?.addEventListener('click', ()=>{ saveChoice({necessary:true, analytics:chkAnalytics.checked}); document.getElementById('modal-cookies').close(); });

// Contact form validation (client only)
const form = $('#contact-form');
form?.addEventListener('submit', (e)=>{
  e.preventDefault();
  let ok = true;
  const setErr = (id,msg)=>{ const f = $('#'+id).closest('.field'); f.querySelector('.error').textContent = msg||''; };
  const name = $('#name').value.trim();
  const email = $('#email').value.trim();
  if (!name) { ok=false; setErr('name','Veuillez renseigner votre nom.'); } else setErr('name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { ok=false; setErr('email','Adresse email invalide.'); } else setErr('email');
  if (ok) {
    $('.form-status').textContent = 'Merci, votre message a été pris en compte (démo).';
    form.reset();
  }
});

// Doctolib lazy embed (placeholder)
$$('[data-doctolib]').forEach(btn=>btn.addEventListener('click',(e)=>{
  const iframe = $('#doctolib-iframe');
  if (iframe && !iframe.src) {
    // Replace with your real Doctolib url
    iframe.src = 'https://www.doctolib.fr/';
  }
}));

// Before/After slider behavior
$$('.ba-view').forEach(view=>{
  const before = $('.ba-before', view);
  const slider = $('.ba-slider', view);
  const update = (v)=>{ before.style.width = v + '%'; };
  update(slider.value);
  slider.addEventListener('input', ()=> update(slider.value));
});

// Dynamic opening hours (Europe/Paris)
function updateHours(){
  const openBadge = document.getElementById('open-badge');
  const nextOpen = document.getElementById('next-open');
  const list = document.querySelector('.hours-list');
  if (!openBadge || !list) return;

  const days = ['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const fmt = new Intl.DateTimeFormat('fr-FR', { timeZone:'Europe/Paris', weekday:'long', hour:'2-digit', minute:'2-digit', hour12:false });
  const parts = fmt.formatToParts(new Date());
  const get = type => parts.find(p=>p.type===type)?.value ?? '';
  const weekdayName = String(get('weekday')).toLowerCase();
  const day = Math.max(0, days.indexOf(weekdayName));
  const hour = parseInt(get('hour'),10) || 0;
  const minute = parseInt(get('minute'),10) || 0;
  const minutes = hour*60 + minute;

  const openMin = 8*60 + 30;   // 08:30
  const closeMin = 17*60;      // 17:00
  const isWeekday = day>=1 && day<=5;
  const isOpenNow = isWeekday && minutes>=openMin && minutes<closeMin;

  // Highlight current day
  const todayEl = list.querySelector(`[data-day="${day}"]`);
  todayEl?.classList.add('today');

  // Badge
  openBadge.textContent = isOpenNow ? 'Ouvert maintenant' : 'Fermé actuellement';
  openBadge.classList.toggle('open', isOpenNow);
  openBadge.classList.toggle('closed', !isOpenNow);

  // Next message
  const nextMsg = () => {
    if (isOpenNow) return 'Ferme à 17:00 (heure de Paris).';
    // Determine next opening
    let targetDay = day;
    let daysAway = 0;
    if (isWeekday && minutes < openMin) {
      targetDay = day; daysAway = 0; // today at 08:30
    } else if (isWeekday && minutes >= closeMin) {
      if (day <= 4) { targetDay = day+1; daysAway = 1; } // Mon-Thu -> next day
      else { targetDay = 1; daysAway = (7 - day + 1); }  // Fri after close -> Monday
    } else { // weekend
      targetDay = 1; // Monday
      daysAway = (day===6) ? 2 : 1; // Sat->Mon(2), Sun->Mon(1)
    }
    const soon = daysAway===0 ? 'aujourd’hui' : (daysAway===1 ? 'demain' : cap(days[targetDay]));
    return `Ouvre ${soon} à 08:30 (heure de Paris).`;
  };

  nextOpen.textContent = nextMsg();
}

updateHours();
setInterval(updateHours, 60*1000);
