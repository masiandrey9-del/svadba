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

  // ==================== 2. СТАРТОВЫЙ КОНВЕРТ И АВТОЗАПУСК МУЗЫКИ ====================
  const splash = document.getElementById('envelope-splash');
  const trigger = document.getElementById('envelope-trigger');
  const heroSection = document.getElementById('hero');
  const floatingRsvp = document.getElementById('floating-rsvp-btn');
  const heroCardTrigger = document.getElementById('hero-card-trigger');
  const heroCardHint = document.getElementById('hero-card-hint');

  let audioCtx = null;
  let musicInterval = null;
  let isPlaying = false;

  // Мягкий перезвон (временная замена до загрузки выбранного MP3-трека)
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
      }
    } catch (_) {
      // Игнорируем ограничения браузера, если аудиоконтекст недоступен
    }
  }

  // При нажатии на стартовый конверт:
  // 1) Мгновенно включаем музыку и запускаем 3D-откидывание верхнего клапана вверх (как в референсе)
  // 2) Когда клапан раскрыт и показался молочный вкладыш, делаем плавный cross-dissolve прямо в Hero
  trigger.addEventListener('click', () => {
    if (splash.classList.contains('is-opening')) return;
    splash.classList.add('is-opening');
    startMusic();

    setTimeout(() => {
      splash.classList.add('is-fading');
      document.body.classList.remove('splash-locked');
      heroSection.classList.add('is-entered');
      handleScrollMotion();
    }, 1350);
  });

  // Нижний открытый конверт на первом экране: плавно выдвигает пригласительную карточку по центру
  heroCardTrigger.addEventListener('click', () => {
    heroCardTrigger.classList.toggle('is-card-out');
    heroCardHint.classList.add('is-hidden-hint');
  });

  // ==================== 3. АНИМАЦИЯ ПРИ ПРОКРУТКЕ (ПРИВЯЗАНА К ПОЗИЦИИ СКРОЛЛА) ====================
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

    // Плавное появление текстовых блоков и карточек
    revealEls.forEach((el) => {
      const p = easeOutCubic(getScrollProgress(el, 0.68));
      el.style.opacity = String(0.15 + 0.85 * p);
      el.style.transform = `translate3d(0, ${(1 - p) * 32}px, 0)`;
    });

    // Фокусировка заголовков секций
    zoomTitleEls.forEach((el) => {
      const p = easeOutCubic(getScrollProgress(el, 0.62));
      el.style.opacity = String(0.15 + 0.85 * p);
      el.style.transform = `scale(${1 + (1 - p) * 0.1})`;
    });

    // Отдаление фотографий до масштаба 1:1 к середине экрана
    photoZoomFrames.forEach((frame) => {
      const img = frame.querySelector('img');
      if (!img) return;
      const p = easeOutCubic(getScrollProgress(frame, 0.52));
      img.style.transform = `scale(${1 + (1 - p) * 0.22})`;
      img.style.opacity = String(0.45 + 0.55 * p);
    });

    // Поочерёдный выезд оттенков дресс-кода
    swatchEls.forEach((sw, idx) => {
      const pRaw = getScrollProgress(sw.parentElement, 0.58);
      const staggered = Math.max(0, Math.min(1, (pRaw - idx * 0.08) / 0.65));
      const p = easeOutCubic(staggered);
      sw.style.opacity = String(p);
      sw.style.transform = `translate3d(${(1 - p) * 36}px, 0, 0)`;
    });

    // Сближение инициалов «А & Н» в финальном блоке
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

    // Параллакс фона и снимков на первом экране
    if (heroBg && sy < vh * 1.4) {
      const scale = 1.04 + Math.min(sy / vh, 1) * 0.08;
      heroBg.style.transform = `translate3d(0, ${sy * 0.22}px, 0) scale(${scale})`;
    }
    if (heroPolaroids && sy < vh * 1.4) {
      heroPolaroids.style.transform = `translate3d(0, ${sy * -0.09}px, 0)`;
    }

    // Сквозное окно с фотографией между секциями
    if (aperturePhoto) {
      const parentRect = aperturePhoto.parentElement.getBoundingClientRect();
      if (parentRect.bottom > 0 && parentRect.top < vh) {
        const progress = 1 - parentRect.bottom / (vh + parentRect.height);
        const aScale = 1 + progress * 0.14;
        const aY = (progress - 0.5) * 44;
        aperturePhoto.style.transform = `translate3d(0, ${aY}px, 0) scale(${aScale})`;
      }
    }

    // Декоративные ботанические веточки
    botanicalEls.forEach((el) => {
      const speed = parseFloat(el.dataset.parallax || '0.1');
      const maxRot = parseFloat(el.dataset.rotate || '0');
      const rect = el.parentElement.getBoundingClientRect();
      const progress = Math.max(-1, Math.min(1, rect.top / vh));
      const rot = maxRot ? progress * maxRot : 0;
      const scale = 1 + (1 - Math.abs(progress)) * 0.08;
      el.style.transform = `translate3d(0, ${rect.top * speed}px, 0) rotate(${rot}deg) scale(${scale})`;
    });

    // Движение фона в разделе «Мгновения»
    const momentsBg = document.getElementById('moments-bg-layer');
    if (momentsBg) {
      const mRect = momentsBg.parentElement.getBoundingClientRect();
      if (mRect.bottom > 0 && mRect.top < vh) {
        const p = mRect.top / vh;
        momentsBg.style.transform = `translate3d(0, ${p * -45}px, 0) scale(${1.08 + (1 - Math.abs(p)) * 0.06})`;
      }
    }

    // Горизонтальное выравнивание подзаголовков
    splitEls.forEach((el) => {
      const p = easeOutCubic(getScrollProgress(el, 0.56));
      const dir = el.dataset.split === 'left' ? -1 : 1;
      el.style.transform = `translate3d(${(1 - p) * 28 * dir}px, 0, 0)`;
    });

    // Плавающая кнопка перехода к анкете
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
