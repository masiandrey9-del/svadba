document.addEventListener('DOMContentLoaded', () => {
  // ==================== 1. ПЕРСОНАЛИЗАЦИЯ ПО ССЫЛКЕ (?guest=... & ?kids=1) ====================
  const params = new URLSearchParams(window.location.search);
  const guestName = params.get('guest')?.trim();
  const withKids = params.get('kids') === '1' || params.get('kids') === 'true';

  const envelopeGuestEl = document.getElementById('envelope-guest-name');
  const greetingTitleEl = document.getElementById('greeting-title');
  const guestInputEl = document.getElementById('guest-name-input');
  const kidsBadgeEl = document.getElementById('kids-badge');
  const kidsTitleEl = document.getElementById('kids-title');
  const kidsCopyEl = document.getElementById('kids-copy');

  if (guestName) {
    envelopeGuestEl.textContent = guestName;
    greetingTitleEl.textContent = `${guestName}!`;
    guestInputEl.value = guestName;
  }

  if (withKids) {
    kidsBadgeEl.textContent = 'Семейный формат · Ждём с детьми';
    kidsTitleEl.textContent = 'Приходите всей семьёй!';
    kidsCopyEl.textContent =
      'Мы будем очень рады видеть вас вместе с детьми — обязательно берите их с собой, чтобы разделить этот тёплый весенний день всей семьёй.';
  }

  // ==================== 2. МЕДЛЕННОЕ 3D-ОТКРЫТИЕ КОНВЕРТА И МУЗЫКА ====================
  const splash = document.getElementById('envelope-splash');
  const trigger = document.getElementById('envelope-trigger');
  const musicFab = document.getElementById('music-fab');
  const heroMusicBtn = document.getElementById('hero-music-btn');
  const heroPlayIcon = document.getElementById('hero-play-icon');
  const floatingRsvp = document.getElementById('floating-rsvp-btn');

  // Второй открытый конверт внизу Hero
  const heroCardTrigger = document.getElementById('hero-card-trigger');
  const heroCardHint = document.getElementById('hero-card-hint');

  let audioCtx = null;
  let musicInterval = null;
  let isPlaying = false;

  function playSoftChime() {
    if (!audioCtx) return;
    const notes = [261.63, 329.63, 392.0, 493.88, 523.25];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.035, audioCtx.currentTime + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 2.6);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 2.7);
  }

  function startMusic() {
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContext();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      if (!isPlaying) {
        isPlaying = true;
        playSoftChime();
        musicInterval = setInterval(playSoftChime, 1900);
        updateMusicUI();
      }
    } catch (_) {
      // Игнорируем ограничения окружения
    }
  }

  function stopMusic() {
    isPlaying = false;
    if (musicInterval) {
      clearInterval(musicInterval);
      musicInterval = null;
    }
    updateMusicUI();
  }

  function toggleMusic() {
    if (isPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  }

  function updateMusicUI() {
    heroPlayIcon.textContent = isPlaying ? '❚❚' : '▶';
    musicFab.classList.toggle('is-playing', isPlaying);
    musicFab.querySelector('.music-fab-label').textContent = isPlaying ? 'Пауза' : 'Звук';
  }

  const heroSection = document.getElementById('hero');

  // Медленная кинематографичная хореография 3D-конверта (~1.75s) + плавный вход Hero
  trigger.addEventListener('click', () => {
    if (splash.classList.contains('is-opening')) return;
    splash.classList.add('is-opening');
    startMusic();

    setTimeout(() => {
      splash.classList.add('is-fading');
      document.body.classList.remove('splash-locked');
      heroSection.classList.add('is-entered');
      handleScrollMotion();
    }, 1750);
  });

  musicFab.addEventListener('click', toggleMusic);
  heroMusicBtn.addEventListener('click', toggleMusic);

  // Второй конверт внизу Hero: выдвигает открытку при нажатии
  heroCardTrigger.addEventListener('click', () => {
    heroCardTrigger.classList.toggle('is-card-out');
    heroCardHint.classList.add('is-hidden-hint');
  });

  // ==================== 3. ИСТИННЫЙ SCROLL-SCRUBBING (ДВИЖЕНИЕ ТОЛЬКО ПОКА СКРОЛЛИШЬ) ====================
  // Когда элемент только появляется снизу -> прогресс 0.
  // Когда доходит до середины экрана -> прогресс 1 (движение полностью завершено!).
  function getScrollProgress(el, finishRatio = 0.56) {
    const vh = window.innerHeight;
    const rect = el.getBoundingClientRect();
    const elCenter = rect.top + Math.min(rect.height * 0.45, vh * 0.35);
    const startY = vh * 1.02;
    const endY = vh * finishRatio;
    const raw = (startY - elCenter) / (startY - endY);
    return Math.max(0, Math.min(1, raw));
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  const revealEls = document.querySelectorAll('.reveal');
  const zoomTitleEls = document.querySelectorAll('.reveal-zoom');
  const photoZoomFrames = document.querySelectorAll('.photo-zoom-frame');
  const swatchEls = document.querySelectorAll('.swatch-stagger');
  const footerConverge = document.getElementById('footer-converge');
  const rsvpSection = document.getElementById('rsvp');
  const heroBg = document.getElementById('hero-3d-bg');
  const heroPolaroids = document.getElementById('hero-polaroid-cluster');
  const aperturePhoto = document.getElementById('aperture-photo');
  const botanicalEls = document.querySelectorAll('.botanical-parallax');
  const splitEls = document.querySelectorAll('.prx-split');
  let rsvpSubmitted = false;

  function handleScrollMotion() {
    const sy = window.scrollY;
    const vh = window.innerHeight;

    // 1. Обычные блоки: плавно поднимаются и проявляются к центру экрана
    revealEls.forEach((el) => {
      const p = easeOutCubic(getScrollProgress(el, 0.68));
      el.style.opacity = String(0.15 + 0.85 * p);
      el.style.transform = `translate3d(0, ${(1 - p) * 32}px, 0)`;
    });

    // 2. Заголовки: оптическое фокусирование (scale -> 1 к середине экрана)
    zoomTitleEls.forEach((el) => {
      const p = easeOutCubic(getScrollProgress(el, 0.62));
      el.style.opacity = String(0.15 + 0.85 * p);
      el.style.transform = `scale(${1 + (1 - p) * 0.1})`;
    });

    // 3. Фотографии: плавно отдаляются (zoom-out) ровно пока скроллишь,
    // и полностью фиксируются на scale(1) когда доходят до середины экрана
    photoZoomFrames.forEach((frame) => {
      const img = frame.querySelector('img');
      if (!img) return;
      const p = easeOutCubic(getScrollProgress(frame, 0.52));
      img.style.transform = `scale(${1 + (1 - p) * 0.22})`;
      img.style.opacity = String(0.45 + 0.55 * p);
    });

    // 4. Оттенки дресс-кода: выезжают по очереди по мере прокрутки к центру
    swatchEls.forEach((sw, idx) => {
      const pRaw = getScrollProgress(sw.parentElement, 0.58);
      const staggered = Math.max(0, Math.min(1, (pRaw - idx * 0.08) / 0.65));
      const p = easeOutCubic(staggered);
      sw.style.opacity = String(p);
      sw.style.transform = `translate3d(${(1 - p) * 36}px, 0, 0)`;
    });

    // 5. Сходящаяся монограмма А & Н в футере
    if (footerConverge) {
      const p = easeOutCubic(getScrollProgress(footerConverge, 0.72));
      const leftEl = footerConverge.querySelector('.mono-left');
      const rightEl = footerConverge.querySelector('.mono-right');
      if (leftEl) {
        leftEl.style.opacity = String(p);
        leftEl.style.transform = `translate3d(${(1 - p) * -42}px, 0, 0)`;
      }
      if (rightEl) {
        rightEl.style.opacity = String(p);
        rightEl.style.transform = `translate3d(${(1 - p) * 42}px, 0, 0)`;
      }
    }

    // 6. 3D-параллакс Hero (фон и парящие полароиды двигаются с разной скоростью)
    if (heroBg && sy < vh * 1.4) {
      const scale = 1.04 + Math.min(sy / vh, 1) * 0.08;
      heroBg.style.transform = `translate3d(0, ${sy * 0.22}px, 0) scale(${scale})`;
    }
    if (heroPolaroids && sy < vh * 1.4) {
      heroPolaroids.style.transform = `translate3d(0, ${sy * -0.09}px, 0)`;
    }

    // 7. Сквозная 3D-апертура: плавный зум и сдвиг при скролле
    if (aperturePhoto) {
      const parentRect = aperturePhoto.parentElement.getBoundingClientRect();
      if (parentRect.bottom > 0 && parentRect.top < vh) {
        const progress = 1 - parentRect.bottom / (vh + parentRect.height);
        const aScale = 1 + progress * 0.14;
        const aY = (progress - 0.5) * 44;
        aperturePhoto.style.transform = `translate3d(0, ${aY}px, 0) scale(${aScale})`;
      }
    }

    // 8. Ботанические веточки: расцветают и поворачиваются при скролле
    botanicalEls.forEach((el) => {
      const speed = parseFloat(el.dataset.parallax || '0.1');
      const maxRot = parseFloat(el.dataset.rotate || '0');
      const rect = el.parentElement.getBoundingClientRect();
      const progress = Math.max(-1, Math.min(1, rect.top / vh));
      const rot = maxRot ? progress * maxRot : 0;
      const scale = 1 + (1 - Math.abs(progress)) * 0.08;
      el.style.transform = `translate3d(0, ${rect.top * speed}px, 0) rotate(${rot}deg) scale(${scale})`;
    });

    // 9. Движущийся фон в блоке «Мгновения»
    const momentsBg = document.getElementById('moments-bg-layer');
    if (momentsBg) {
      const mRect = momentsBg.parentElement.getBoundingClientRect();
      if (mRect.bottom > 0 && mRect.top < vh) {
        const p = mRect.top / vh;
        momentsBg.style.transform = `translate3d(0, ${p * -45}px, 0) scale(${1.08 + (1 - Math.abs(p)) * 0.06})`;
      }
    }

    // 10. Горизонтальный скролл-сдвиг подзаголовков: к центру экрана встают ровно по центру (0px)
    splitEls.forEach((el) => {
      const p = easeOutCubic(getScrollProgress(el, 0.56));
      const dir = el.dataset.split === 'left' ? -1 : 1;
      el.style.transform = `translate3d(${(1 - p) * 28 * dir}px, 0, 0)`;
    });

    // 11. Плавающие кнопки звука и RSVP
    if (!document.body.classList.contains('splash-locked')) {
      musicFab.classList.toggle('is-hidden', sy < vh * 0.65);
    }
    if (!document.body.classList.contains('splash-locked') && !rsvpSubmitted) {
      const rsvpRect = rsvpSection.getBoundingClientRect();
      const showBtn = sy > 420 && rsvpRect.top > vh * 0.78;
      floatingRsvp.classList.toggle('is-hidden', !showBtn);
    } else {
      floatingRsvp.classList.add('is-hidden');
    }
  }

  window.addEventListener('scroll', handleScrollMotion, { passive: true });
  handleScrollMotion();

  // ==================== 4. ДОБАВИТЬ В КАЛЕНДАРЬ (GOOGLE + .ICS) ====================
  const googleCalBtn = document.getElementById('google-cal-btn');
  const icsCalBtn = document.getElementById('ics-cal-btn');

  const gCalUrl = new URL('https://calendar.google.com/calendar/render');
  gCalUrl.searchParams.set('action', 'TEMPLATE');
  gCalUrl.searchParams.set('text', 'Свадьба Андрея и Натальи');
  gCalUrl.searchParams.set('dates', '20270507T140000Z/20270507T203000Z');
  gCalUrl.searchParams.set('location', 'Ресторан «Каприз», г. Рязань, ул. Ленина, 43');
  gCalUrl.searchParams.set('details', 'Ждём вас на нашем празднике!');
  googleCalBtn.href = gCalUrl.toString();

  icsCalBtn.addEventListener('click', () => {
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//AndreyAndNatalya//Wedding//RU',
      'BEGIN:VEVENT',
      'UID:wedding-20270507-andrey-natalya@ryazan',
      'DTSTAMP:20261201T120000Z',
      'DTSTART:20270507T140000Z',
      'DTEND:20270507T203000Z',
      'SUMMARY:Свадьба Андрея и Натальи',
      'LOCATION:Ресторан «Каприз»\\, г. Рязань\\, ул. Ленина\\, 43',
      'DESCRIPTION:Ждём вас на нашем празднике!',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wedding-andrey-natalya-07-05-2027.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  // ==================== 5. ЛАЙТБОКС ДЛЯ ФОТО «МГНОВЕНИЯ» ====================
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');

  document.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lightboxImg.src = btn.dataset.lightboxSrc;
      lightboxImg.alt = btn.dataset.lightboxAlt || '';
      lightbox.classList.remove('is-hidden');
    });
  });

  function closeLightbox() {
    lightbox.classList.add('is-hidden');
    lightboxImg.src = '';
  }

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // ==================== 6. АНКЕТА ГОСТЯ (RSVP -> ОТДЕЛЬНЫЙ ПРОЕКТ SUPABASE) ====================
  const SUPABASE_URL = 'https://zuiuymckjhqgrdncvoxb.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_sSI6KglA_8FCmAr_in7ORQ_GE-gOVRK';

  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpSuccess = document.getElementById('rsvp-success');
  const rsvpSummary = document.getElementById('rsvp-success-summary');
  const rsvpResetBtn = document.getElementById('rsvp-reset-btn');
  const rsvpSubmitBtn = document.getElementById('rsvp-submit-btn');

  rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(rsvpForm);
    const payload = {
      guest_name: String(formData.get('name') || '').trim(),
      attendance: String(formData.get('attendance') || ''),
      allergy: String(formData.get('allergy') || '').trim() || 'Нет',
      drinks: formData.getAll('drinks').join(', ') || 'Не указано',
      kids_invite: withKids ? 'С детьми' : 'Без детей',
      source_url: window.location.href
    };

    const prevBtnText = rsvpSubmitBtn.textContent;
    rsvpSubmitBtn.disabled = true;
    rsvpSubmitBtn.textContent = 'Отправляем...';

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/wedding_rsvp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Prefer: 'return=minimal'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      rsvpSubmitted = true;
      floatingRsvp.classList.add('is-hidden');
      rsvpForm.classList.add('is-hidden');
      rsvpSummary.textContent = `${payload.guest_name}: «${payload.attendance}». Напитки: ${payload.drinks}.`;
      rsvpSuccess.classList.remove('is-hidden');
    } catch (err) {
      alert('Не удалось отправить анкету. Пожалуйста, попробуйте ещё раз чуть позже.');
    } finally {
      rsvpSubmitBtn.disabled = false;
      rsvpSubmitBtn.textContent = prevBtnText;
    }
  });

  rsvpResetBtn.addEventListener('click', () => {
    rsvpForm.reset();
    if (guestName) guestInputEl.value = guestName;
    rsvpSuccess.classList.add('is-hidden');
    rsvpForm.classList.remove('is-hidden');
    rsvpSubmitted = false;
  });

  // ==================== 7. ОБРАТНЫЙ ОТСЧЁТ ДО 07.05.2027 17:00 ====================
  const targetDate = new Date('2027-05-07T17:00:00+03:00').getTime();
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMins = document.getElementById('cd-mins');
  const cdSecs = document.getElementById('cd-secs');

  function updateCountdown() {
    const diff = Math.max(0, targetDate - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    cdDays.textContent = String(days);
    cdHours.textContent = String(hours).padStart(2, '0');
    cdMins.textContent = String(mins).padStart(2, '0');
    cdSecs.textContent = String(secs).padStart(2, '0');
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // ==================== 8. ИНТЕРАКТИВНЫЙ ДРЕСС-КОД И ДЕМО-ССЫЛКИ ====================
  const dresscodeSection = document.getElementById('dresscode');
  const swatchBtns = document.querySelectorAll('.swatch');
  swatchBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      swatchBtns.forEach((b) => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      const color = btn.style.getPropertyValue('--swatch').trim();
      if (dresscodeSection && color) {
        dresscodeSection.style.backgroundImage = `radial-gradient(circle at 50% 42%, ${color}22 0%, transparent 65%)`;
      }
    });
  });

  document.querySelectorAll('[data-demo-url]').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.location.href = `${window.location.pathname}${btn.dataset.demoUrl}`;
    });
  });
});
