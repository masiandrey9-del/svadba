document.addEventListener('DOMContentLoaded', () => {
  // ==================== 1. ПЕРСОНАЛИЗАЦИЯ ПРИГЛАШЕНИЯ ПО ССЫЛКЕ (?guest=... & ?pair=1) ====================
  const params = new URLSearchParams(window.location.search);
  const guestName = params.get('guest')?.trim();
  const isPairInvite = params.get('pair') === '1' || params.get('pair') === 'true';

  const envelopeGuestEl = document.getElementById('envelope-guest-name');
  const greetingTitleEl = document.getElementById('greeting-title');

  if (guestName) {
    envelopeGuestEl.textContent = guestName;
    greetingTitleEl.textContent = `${guestName}!`;
  }

  // ==================== 2. СТАРТОВЫЙ КОНВЕРТ И АВТОЗАПУСК МУЗЫКИ (LUDOVICO EINAUDI — NUVOLE BIANCHE) ====================
  const splash = document.getElementById('envelope-splash');
  const trigger = document.getElementById('envelope-trigger');
  const heroSection = document.getElementById('hero');
  const floatingRsvp = document.getElementById('floating-rsvp-btn');
  const heroCardTrigger = document.getElementById('hero-card-trigger');
  const heroCardHint = document.getElementById('hero-card-hint');
  const weddingAudio = document.getElementById('wedding-audio');
  const musicToggleBtn = document.getElementById('music-toggle-btn');
  const musicToggleLabel = musicToggleBtn ? musicToggleBtn.querySelector('.music-fab-label') : null;

  let isPlaying = false;
  let userPaused = false;
  let fadeTimer = null;
  const TARGET_VOLUME = 0.58;

  function updateMusicButton() {
    if (!musicToggleBtn) return;
    musicToggleBtn.classList.toggle('is-playing', isPlaying);
    musicToggleBtn.setAttribute('aria-pressed', String(isPlaying));
    musicToggleBtn.setAttribute('aria-label', isPlaying ? 'Поставить музыку на паузу' : 'Включить музыку');
    if (musicToggleLabel) {
      musicToggleLabel.textContent = isPlaying ? 'Музыка' : 'Без звука';
    }
  }

  function fadeVolumeTo(target, durationMs = 2200, onDone) {
    if (!weddingAudio) return;
    if (fadeTimer) clearInterval(fadeTimer);
    const startVol = weddingAudio.volume;
    const steps = 28;
    const stepMs = Math.max(20, Math.round(durationMs / steps));
    let current = 0;

    fadeTimer = setInterval(() => {
      current += 1;
      const ratio = Math.min(1, current / steps);
      const nextVol = startVol + (target - startVol) * ratio;
      weddingAudio.volume = Math.max(0, Math.min(1, nextVol));
      if (ratio >= 1) {
        clearInterval(fadeTimer);
        fadeTimer = null;
        if (onDone) onDone();
      }
    }, stepMs);
  }

  function startMusic() {
    if (!weddingAudio) return;
    try {
      weddingAudio.volume = 0.02;
      const playPromise = weddingAudio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            isPlaying = true;
            userPaused = false;
            updateMusicButton();
            fadeVolumeTo(TARGET_VOLUME, 2400);
          })
          .catch(() => {
            isPlaying = false;
            updateMusicButton();
          });
      } else {
        isPlaying = true;
        userPaused = false;
        updateMusicButton();
        fadeVolumeTo(TARGET_VOLUME, 2400);
      }
    } catch (_) {
      isPlaying = false;
      updateMusicButton();
    }
  }

  function pauseMusic(byUser = true) {
    if (!weddingAudio) return;
    if (byUser) userPaused = true;
    fadeVolumeTo(0.01, 450, () => {
      weddingAudio.pause();
      isPlaying = false;
      updateMusicButton();
    });
  }

  if (musicToggleBtn) {
    musicToggleBtn.addEventListener('click', () => {
      if (isPlaying) {
        pauseMusic(true);
      } else {
        startMusic();
      }
    });
  }

  // Автопауза при сворачивании вкладки и мягкое возобновление при возврате
  document.addEventListener('visibilitychange', () => {
    if (!weddingAudio) return;
    if (document.hidden) {
      if (isPlaying) {
        weddingAudio.pause();
        isPlaying = false;
        updateMusicButton();
      }
    } else if (!userPaused && !document.body.classList.contains('splash-locked')) {
      startMusic();
    }
  });

  // При нажатии на стартовый конверт:
  // 1) Включаем музыку и запускаем неторопливое бархатное 3D-раскрытие всех 4 створок (с реальной изнанкой клапана)
  // 2) Одновременно с пиком раскрытия вкладыша запускаем мягкий cross-dissolve прямо в Hero (без паузы)
  trigger.addEventListener('click', () => {
    if (splash.classList.contains('is-opening')) return;
    splash.classList.add('is-opening');
    startMusic();

    setTimeout(() => {
      splash.classList.add('is-fading');
      document.body.classList.remove('splash-locked');
      heroSection.classList.add('is-entered');
      if (musicToggleBtn) musicToggleBtn.classList.remove('is-hidden');
      scheduleScrollUpdate();
    }, 3750);
  });

  // Нижний открытый конверт на первом экране: плавно выдвигает пригласительную карточку по центру
  heroCardTrigger.addEventListener('click', () => {
    heroCardTrigger.classList.toggle('is-card-out');
    heroCardHint.classList.add('is-hidden-hint');
  });

  // ==================== 3. ПЛАВНЫЕ ПОЯВЛЕНИЯ И ПАРАЛЛАКС БЕЗ ДЁРГАНЬЯ (60 FPS) ====================
  // Одноразовые появления элементов через IntersectionObserver — полностью исключают «корочение» и рывки
  const observerTargets = document.querySelectorAll(
    '.reveal, .reveal-zoom, .photo-zoom-frame, .prx-split, .swatch-stagger, #footer-converge'
  );

  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    observerTargets.forEach((el) => revealObserver.observe(el));
  } else {
    observerTargets.forEach((el) => el.classList.add('is-visible'));
  }

  const rsvpSection = document.getElementById('rsvp');
  const heroBg = document.getElementById('hero-3d-bg');
  const heroPolaroids = document.getElementById('hero-polaroid-cluster');
  const aperturePhoto = document.getElementById('aperture-photo');
  const botanicalEls = document.querySelectorAll('.botanical-parallax');
  const momentsBg = document.getElementById('moments-bg-layer');
  let rsvpSubmitted = false;
  let scrollTicking = false;

  // Лёгкий параллакс через requestAnimationFrame: читаем ТОЛЬКО статичных родителей, двигаем ТОЛЬКО внутренние слои
  function updateParallax() {
    scrollTicking = false;
    const sy = window.scrollY;
    const vh = window.innerHeight;

    // Параллакс фона и снимков на первом экране
    if (heroBg && sy < vh * 1.35) {
      const scale = 1.04 + Math.min(sy / vh, 1) * 0.06;
      heroBg.style.transform = `translate3d(0, ${(sy * 0.16).toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    }
    if (heroPolaroids && sy < vh * 1.35) {
      heroPolaroids.style.transform = `translate3d(0, ${(sy * -0.06).toFixed(1)}px, 0)`;
    }

    // Деликатный параллакс сквозной апертуры (без обрезки лиц)
    if (aperturePhoto) {
      const parentRect = aperturePhoto.parentElement.getBoundingClientRect();
      if (parentRect.bottom > 0 && parentRect.top < vh) {
        const progress = 1 - parentRect.bottom / (vh + parentRect.height);
        const aY = (progress - 0.5) * 26;
        aperturePhoto.style.transform = `translate3d(0, ${aY.toFixed(1)}px, 0)`;
      }
    }

    // Декоративные ботанические веточки (мерим родительскую секцию)
    botanicalEls.forEach((el) => {
      const speed = parseFloat(el.dataset.parallax || '0.08');
      const rect = el.parentElement.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < vh) {
        el.style.transform = `translate3d(0, ${(rect.top * speed * 0.65).toFixed(1)}px, 0)`;
      }
    });

    // Движение фона в разделе «Мгновения»
    if (momentsBg) {
      const mRect = momentsBg.parentElement.getBoundingClientRect();
      if (mRect.bottom > 0 && mRect.top < vh) {
        const p = mRect.top / vh;
        momentsBg.style.transform = `translate3d(0, ${(p * -28).toFixed(1)}px, 0)`;
      }
    }

    // Плавающая кнопка перехода к анкете
    if (!document.body.classList.contains('splash-locked') && !rsvpSubmitted) {
      const rsvpRect = rsvpSection.getBoundingClientRect();
      const showBtn = sy > 420 && rsvpRect.top > vh * 0.78;
      floatingRsvp.classList.toggle('is-hidden', !showBtn);
    } else {
      floatingRsvp.classList.add('is-hidden');
    }
  }

  function scheduleScrollUpdate() {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateParallax);
    }
  }

  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  scheduleScrollUpdate();

  // ==================== 4. ДОБАВЛЕНИЕ ДАТЫ В КАЛЕНДАРЬ ====================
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
      'DTSTAMP:20261202T120000Z',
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
    a.download = 'svadba-andrey-natalya-07-05-2027.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  // ==================== 5. ПРОСМОТР ФОТОГРАФИЙ В ПОЛНОМ РАЗМЕРЕ ====================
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

  // ==================== 6. АНКЕТА ГОСТЯ (ОДИН ИЛИ ПАРА + ОТПРАВКА В SUPABASE) ====================
  const SUPABASE_URL = 'https://zuiuymckjhqgrdncvoxb.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_sSI6KglA_8FCmAr_in7ORQ_GE-gOVRK';

  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpSuccess = document.getElementById('rsvp-success');
  const rsvpSummary = document.getElementById('rsvp-success-summary');
  const rsvpResetBtn = document.getElementById('rsvp-reset-btn');
  const rsvpSubmitBtn = document.getElementById('rsvp-submit-btn');

  const partyTypeInputs = document.querySelectorAll('input[name="party_type"]');
  const guest1Heading = document.getElementById('guest-1-heading');
  const guest2Block = document.getElementById('guest-2-block');
  const guest2FirstInput = document.getElementById('guest-2-first');
  const guest2LastInput = document.getElementById('guest-2-last');

  function setPairMode(isPair) {
    guest2Block.classList.toggle('is-hidden', !isPair);
    guest2FirstInput.required = isPair;
    guest2LastInput.required = isPair;
    guest1Heading.textContent = isPair ? 'Данные первого гостя *' : 'Ваши данные *';
    if (!isPair) {
      guest2FirstInput.value = '';
      guest2LastInput.value = '';
    }
  }

  partyTypeInputs.forEach((radio) => {
    radio.addEventListener('change', () => {
      setPairMode(radio.value === 'pair' && radio.checked);
    });
  });

  // Автоматически включаем режим пары, если в ссылке указано ?pair=1
  if (isPairInvite) {
    const pairRadio = document.querySelector('input[name="party_type"][value="pair"]');
    if (pairRadio) {
      pairRadio.checked = true;
      setPairMode(true);
    }
  }

  rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(rsvpForm);
    const isPair = formData.get('party_type') === 'pair';

    const g1First = String(formData.get('guest_1_first') || '').trim();
    const g1Last = String(formData.get('guest_1_last') || '').trim();
    const g2First = String(formData.get('guest_2_first') || '').trim();
    const g2Last = String(formData.get('guest_2_last') || '').trim();

    const fullGuest1 = `${g1First} ${g1Last}`.trim();
    const fullGuest2 = `${g2First} ${g2Last}`.trim();
    const combinedNames = isPair ? `${fullGuest1} и ${fullGuest2}` : fullGuest1;

    const winePref = String(formData.get('wine_preference') || '').trim();

    const payload = {
      guest_name: combinedNames,
      is_pair: isPair,
      guest_1_first_name: g1First,
      guest_1_last_name: g1Last,
      guest_2_first_name: isPair ? g2First : null,
      guest_2_last_name: isPair ? g2Last : null,
      attendance: String(formData.get('attendance') || ''),
      allergy: String(formData.get('allergy') || '').trim() || 'Нет',
      drinks: formData.getAll('drinks').join(', ') || 'Не указано',
      wine_preference: winePref || 'Не указано',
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
      rsvpSummary.textContent = `${combinedNames}: «${payload.attendance}». Напитки: ${payload.drinks}${winePref ? ` (${winePref})` : ''}.`;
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
    setPairMode(isPairInvite);
    if (isPairInvite) {
      const pairRadio = document.querySelector('input[name="party_type"][value="pair"]');
      if (pairRadio) pairRadio.checked = true;
    }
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

  // ==================== 8. ПОДСВЕТКА ОТТЕНКОВ ДРЕСС-КОДА И ТЕСТОВЫЕ ССЫЛКИ ====================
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
