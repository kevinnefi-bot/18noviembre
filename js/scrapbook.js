let revealObserver = null;
let focusedPhoto = null;
let focusedVoucher = null;
let focusedLetter = null;
let pendingVoucher = null;
let voucherFlipTimer = null;

function initScrollReveal() {
  const content = document.getElementById('scrapbook-content');
  if (!content || !content.classList.contains('open')) return;

  const items = Array.from(content.querySelectorAll('.paper-card, .polaroid'));
  if (!('IntersectionObserver' in window)) {
    content.classList.remove('reveal-ready');
    items.forEach(item => {
      item.classList.remove('reveal-item', 'is-visible');
      item.style.removeProperty('--reveal-delay');
    });
    return;
  }

  if (revealObserver) revealObserver.disconnect();
  content.classList.add('reveal-ready');
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });

  items.forEach(item => {
    const siblings = Array.from(item.parentElement.children)
      .filter(sibling => sibling.matches('.paper-card, .polaroid'));
    item.classList.add('reveal-item');
    item.classList.remove('is-visible');
    item.style.setProperty('--reveal-delay', `${siblings.indexOf(item) * 85}ms`);
    revealObserver.observe(item);
  });
}

function updateReadingProgress() {
  const fill = document.getElementById('reading-progress-fill');
  const content = document.getElementById('scrapbook-content');
  const isReading = document.getElementById('scene-scrapbook').classList.contains('active')
    && content.classList.contains('open');
  document.body.classList.toggle('scrapbook-reading', isReading);

  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const progress = isReading && scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
  fill.style.transform = `scaleX(${progress})`;
}

window.addEventListener('scroll', updateReadingProgress, { passive: true });
window.addEventListener('resize', updateReadingProgress);

const photoLightbox = document.getElementById('photo-lightbox');
const lightboxPhoto = document.getElementById('lightbox-photo');
const lightboxCaption = document.getElementById('lightbox-caption');
const letterLightbox = document.getElementById('letter-lightbox');
const voucherReveal = document.getElementById('voucher-reveal');
const voucherRevealTitle = document.getElementById('voucher-reveal-title');
const voucherRevealStatus = document.getElementById('voucher-reveal-status');
const voucherRevealCopy = document.getElementById('voucher-reveal-copy');
const voucherRevealStamp = document.getElementById('voucher-reveal-stamp');
const voucherConfirmActions = document.getElementById('voucher-confirm-actions');
const voucherScheduleForm = document.getElementById('voucher-schedule-form');
const voucherDate = document.getElementById('voucher-date');
const voucherTime = document.getElementById('voucher-time');
const voucherWhatsappLink = document.getElementById('voucher-whatsapp-link');

function openPhotoLightbox(photo) {
  focusedPhoto = photo;
  lightboxPhoto.src = photo.currentSrc || photo.src;
  lightboxPhoto.alt = photo.alt;
  lightboxCaption.textContent = photo.alt;
  photoLightbox.classList.add('open');
  document.getElementById('close-photo-lightbox').focus();
}

function closePhotoLightbox() {
  if (!photoLightbox.classList.contains('open')) return;
  photoLightbox.classList.remove('open');
  lightboxPhoto.removeAttribute('src');
  if (focusedPhoto && focusedPhoto.isConnected) focusedPhoto.focus();
  focusedPhoto = null;
}

function openLetterLightbox() {
  focusedLetter = document.getElementById('open-letter-btn');
  document.getElementById('expanded-letter-greeting').textContent =
    document.getElementById('letter-greeting').textContent;
  document.getElementById('expanded-letter-body').textContent =
    document.getElementById('letter-body').textContent;
  letterLightbox.classList.add('open');
  letterLightbox.setAttribute('aria-hidden', 'false');
  document.body.classList.add('letter-open');
  document.getElementById('close-letter-lightbox').focus();
}

function closeLetterLightbox() {
  if (!letterLightbox.classList.contains('open')) return;
  letterLightbox.classList.remove('open');
  letterLightbox.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('letter-open');
  if (focusedLetter && focusedLetter.isConnected) focusedLetter.focus();
  focusedLetter = null;
}

function openVoucherReveal(voucher, title, claimed, onConfirm) {
  if (voucherFlipTimer !== null) {
    window.clearTimeout(voucherFlipTimer);
    voucherFlipTimer = null;
  }
  pendingVoucher = { voucher, title, onConfirm, claimed };
  focusedVoucher = voucher;
  voucherRevealTitle.textContent = title;
  voucherRevealStatus.textContent = claimed ? 'Tu vale ya está canjeado' : 'Un vale especial para ustedes';
  voucherRevealCopy.textContent = claimed
    ? '¿Quieres volver a agendar este momento especial?'
    : '¿Quieres canjear este vale y elegir cuándo disfrutarlo?';
  voucherRevealStamp.textContent = claimed ? 'LISTO PARA AGENDAR' : 'POR CANJEAR';
  voucherConfirmActions.hidden = false;
  voucherScheduleForm.hidden = true;
  voucherWhatsappLink.hidden = true;
  voucherDate.value = '';
  voucherTime.value = '';
  voucherReveal.classList.add('open');
  voucherReveal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('voucher-open');
  document.getElementById('voucher-cancel-btn').focus();
}

function closeVoucherReveal() {
  if (voucherFlipTimer !== null) {
    window.clearTimeout(voucherFlipTimer);
    voucherFlipTimer = null;
  }
  voucherReveal.classList.remove('open');
  voucherReveal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('voucher-open');
  if (focusedVoucher && focusedVoucher.isConnected) focusedVoucher.focus();
  focusedVoucher = null;
  pendingVoucher = null;
}

function confirmVoucher() {
  if (!pendingVoucher) return;
  const confirmedVoucher = pendingVoucher;
  confirmedVoucher.onConfirm();
  voucherReveal.classList.remove('open');
  voucherReveal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('voucher-open');
  if (confirmedVoucher.voucher.isConnected) confirmedVoucher.voucher.focus();

  const showScheduleForm = () => {
    if (pendingVoucher !== confirmedVoucher) return;
    voucherRevealStatus.textContent = '¡Vale canjeado!';
    voucherRevealCopy.textContent = 'Elige el día y la hora. Se abrirá WhatsApp con el mensaje listo para enviar.';
    voucherRevealStamp.textContent = 'LISTO PARA AGENDAR';
    voucherConfirmActions.hidden = true;
    voucherScheduleForm.hidden = false;
    voucherWhatsappLink.hidden = true;
    voucherReveal.classList.add('open');
    voucherReveal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('voucher-open');
    voucherDate.focus();
  };

  if (confirmedVoucher.claimed) {
    showScheduleForm();
    return;
  }
  voucherFlipTimer = window.setTimeout(() => {
    voucherFlipTimer = null;
    showScheduleForm();
  }, 820);
}

function sendVoucherSchedule(event) {
  event.preventDefault();
  if (!pendingVoucher || !voucherScheduleForm.reportValidity()) return;

  const [year, month, day] = voucherDate.value.split('-').map(Number);
  const chosenDate = new Date(year, month - 1, day, 12);
  const formattedDate = new Intl.DateTimeFormat('es-BO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(chosenDate);
  const message = [
    `Hola, quiero canjear el cupón "${pendingVoucher.title}".`,
    `Día y fecha: ${formattedDate}.`,
    `Hora: ${voucherTime.value}.`
  ].join('\n');
  const whatsappUrl = `https://wa.me/59176438793?text=${encodeURIComponent(message)}`;
  voucherWhatsappLink.href = whatsappUrl;
  voucherWhatsappLink.hidden = false;
  voucherRevealCopy.textContent = 'WhatsApp abrirá el mensaje listo. Recuerda pulsar Enviar allí para compartir la fecha y la hora.';
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  voucherWhatsappLink.focus();
}

document.getElementById('scrapbook-content').addEventListener('click', event => {
  const photo = event.target.closest('.polaroid img');
  if (photo) openPhotoLightbox(photo);
});
document.getElementById('scrapbook-content').addEventListener('keydown', event => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.polaroid img')) {
    event.preventDefault();
    openPhotoLightbox(event.target);
  }
});
document.getElementById('open-letter-btn').addEventListener('click', openLetterLightbox);
document.getElementById('close-letter-lightbox').addEventListener('click', closeLetterLightbox);
letterLightbox.addEventListener('click', event => {
  if (event.target === letterLightbox) closeLetterLightbox();
});
document.getElementById('close-photo-lightbox').addEventListener('click', closePhotoLightbox);
photoLightbox.addEventListener('click', event => {
  if (event.target === photoLightbox) closePhotoLightbox();
});
document.getElementById('close-voucher-reveal').addEventListener('click', closeVoucherReveal);
document.getElementById('voucher-cancel-btn').addEventListener('click', closeVoucherReveal);
document.getElementById('voucher-confirm-btn').addEventListener('click', confirmVoucher);
voucherScheduleForm.addEventListener('submit', sendVoucherSchedule);
voucherReveal.addEventListener('click', event => {
  if (event.target === voucherReveal) closeVoucherReveal();
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closePhotoLightbox();
    closeLetterLightbox();
    closeVoucherReveal();
  }
});

function addVoucherConfetti(voucher) {
  const colors = ['#762633', '#d5a6aa', '#b99a78', '#f7f1e9'];
  voucher.classList.add('is-celebrating');
  for (let index = 0; index < 12; index += 1) {
    const piece = document.createElement('span');
    piece.className = 'voucher-confetti';
    piece.setAttribute('aria-hidden', 'true');
    piece.style.setProperty('--confetti-x', `${Math.round((Math.random() - 0.5) * 150)}px`);
    piece.style.setProperty('--confetti-y', `${Math.round((Math.random() - 0.7) * 130)}px`);
    piece.style.setProperty('--confetti-turn', `${Math.round(Math.random() * 360)}deg`);
    piece.style.setProperty('--confetti-color', colors[index % colors.length]);
    voucher.appendChild(piece);
    piece.addEventListener('animationend', () => piece.remove(), { once: true });
  }
  window.setTimeout(() => voucher.classList.remove('is-celebrating'), 850);
}

function renderScrapbook(state, onSave) {
  document.getElementById('letter-greeting').textContent = state.greeting;
  document.getElementById('letter-body').textContent = state.letter;

  const g6 = document.getElementById('grid-6-photos');
  g6.innerHTML = state.photos6.map(src => `<div class="polaroid"><img src="${src}" alt="Recuerdo" role="button" tabindex="0" aria-haspopup="dialog" /></div>`).join('');

  const g4 = document.getElementById('grid-4-photos');
  g4.innerHTML = state.photos4.map(src => `<div class="polaroid"><img src="${src}" alt="My favorite person" role="button" tabindex="0" aria-haspopup="dialog" /></div>`).join('');

  const vg = document.getElementById('vouchers-grid');
  const voucherTitles = [
    'Vale por un picnic',
    'Vale por una tarde de cocina y pelis',
    'Vale por una cena romántica',
    'Vale por un deseo cualquiera'
  ];
  vg.innerHTML = state.vouchers.map((label, idx) => {
    const claimed = state.claimedVouchers[idx];
    const title = voucherTitles[idx] || label;
    return `<div class="voucher ${claimed ? 'claimed is-flipped' : ''}" data-v="${idx}" role="button" tabindex="0" aria-pressed="${claimed}" aria-label="${title}">
      <div class="voucher-front">
        <div class="voucher-main">
          <strong class="voucher-title serif">${title}</strong>
          <span class="voucher-action">${claimed ? '✓ Canjeado' : 'Tocar para canjear'}</span>
        </div>
        <span class="voucher-stub" aria-hidden="true">♥</span>
      </div>
      <div class="voucher-back" aria-hidden="true">
        <div class="voucher-main">
          <strong class="voucher-title serif">${title}</strong>
          <span class="voucher-action">✓ Canjeado · Elige fecha y hora ♡</span>
        </div>
        <span class="voucher-stub" aria-hidden="true">♥</span>
      </div>
    </div>`;
  }).join('');

  vg.querySelectorAll('.voucher').forEach(el => {
    const activateVoucher = () => {
      const i = Number(el.dataset.v);
      const title = voucherTitles[i] || state.vouchers[i];
      const claimed = state.claimedVouchers[i];
      openVoucherReveal(el, title, claimed, () => {
        if (state.claimedVouchers[i]) return;
        state.claimedVouchers[i] = true;
        onSave(state);
        el.classList.add('claimed', 'is-flipping');
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.classList.add('is-flipped');
        } else {
          window.setTimeout(() => {
            if (el.isConnected) el.classList.add('is-flipped');
          }, 410);
        }
        el.setAttribute('aria-pressed', 'true');
        el.querySelector('.voucher-action').textContent = '✓ Canjeado';
        addVoucherConfetti(el);
        window.setTimeout(() => el.classList.remove('is-flipping'), 820);
      });
    };
    el.addEventListener('click', activateVoucher);
    el.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      activateVoucher();
    });
  });

  initScrollReveal();
}

function getAnniversaryStart() {
  const now = new Date();
  let year = now.getFullYear();
  let target = new Date(year, 10, 18, 21, 8, 0);
  if (target > now) target = new Date(year - 1, 10, 18, 21, 8, 0);
  return target;
}

function initCounter() {
  const startDate = getAnniversaryStart();
  setInterval(() => {
    const diff = Math.max(0, Date.now() - startDate.getTime());
    const s = Math.floor(diff / 1000);
    const days = document.getElementById('c-days');
    if (days) days.textContent = Math.floor(s / 86400);
    const hours = document.getElementById('c-hours');
    if (hours) hours.textContent = Math.floor((s % 86400) / 3600);
    const mins = document.getElementById('c-mins');
    if (mins) mins.textContent = Math.floor((s % 3600) / 60);
    const secs = document.getElementById('c-secs');
    if (secs) secs.textContent = s % 60;
  }, 1000);
}