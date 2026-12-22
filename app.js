/* ==========================================================================
   CYBER-VERSE STUDIOS — GSAP SCROLLTRIGGER + VOCES DE PERSONAJES + BOSS FIGHT
   ========================================================================== */

(() => {
  const hasGsap = typeof window.gsap !== 'undefined';
  const hasST = hasGsap && typeof window.ScrollTrigger !== 'undefined';
  if (hasST) gsap.registerPlugin(ScrollTrigger);

  // ---------------- 1. ESTADO GLOBAL Y PERSONALIZACIÓN DEL HÉROE ----------------
  let heroName = 'ALEX';
  let sfxOn = true;
  let autoVoiceOn = true;
  const shields = { m1: false, m2: false, m3: false, m4: false, m5: false };

  function updateHeroName(raw) {
    const clean = (raw || 'ALEX').trim().toUpperCase().slice(0, 16) || 'ALEX';
    heroName = clean;
    document.querySelectorAll('.js-hero-name').forEach((el) => {
      el.textContent = heroName;
    });
  }

  // Selector de color de traje
  document.querySelectorAll('.suit-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.suit-dot').forEach((d) => d.classList.remove('active'));
      dot.classList.add('active');
      document.body.className = dot.dataset.theme;
      soundFX.powerUp();
    });
  });

  // ---------------- 2. MOTOR DE SONIDOS ESTILO MARVEL (WEB AUDIO API) ----------------
  let audioCtx = null;
  function getCtx() {
    if (!sfxOn) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function synth(freq, dur, type = 'triangle', vol = 0.16, endFreq = null) {
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  const soundFX = {
    marvelDrop: () => {
      synth(110, 0.55, 'sawtooth', 0.18, 45);
      setTimeout(() => synth(440, 0.25, 'triangle', 0.15, 880), 120);
    },
    heroPop: () => synth(420, 0.14, 'sine', 0.15, 840),
    villainLaugh: () => {
      synth(140, 0.22, 'sawtooth', 0.14, 90);
      setTimeout(() => synth(120, 0.26, 'sawtooth', 0.14, 75), 140);
    },
    novaBeep: () => {
      synth(880, 0.08, 'sine', 0.12);
      setTimeout(() => synth(1320, 0.11, 'sine', 0.12), 70);
    },
    laserBlast: () => synth(960, 0.28, 'sawtooth', 0.18, 120),
    buzz: () => synth(165, 0.3, 'sawtooth', 0.14, 95),
    powerUp: () => {
      [523, 659, 784].forEach((f, i) => setTimeout(() => synth(f, 0.15, 'triangle', 0.15), i * 85));
    },
    victory: () => {
      [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => synth(f, 0.24, 'triangle', 0.17), i * 95));
    },
  };

  // ---------------- 3. VOCES DE LOS PERSONAJES (WEB SPEECH API EN ESPAÑOL) ----------------
  let esVoice = null;
  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const voices = window.speechSynthesis.getVoices();
    esVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('es-mx')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('es-us')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('es')) ||
      null;
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function speakCharacter(actor, text) {
    if (actor === 'villain') soundFX.villainLaugh();
    else if (actor === 'nova') soundFX.novaBeep();
    else soundFX.heroPop();

    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      if (esVoice) u.voice = esVoice;
      u.lang = 'es-MX';
      if (actor === 'villain') {
        u.pitch = 0.55; // Voz grave y malvada de Malwarex
        u.rate = 0.92;
      } else if (actor === 'nova') {
        u.pitch = 1.45; // Voz futurista de Nova
        u.rate = 1.15;
      } else {
        u.pitch = 1.12; // Voz energética del héroe
        u.rate = 1.08;
      }
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  // Botones de voz en cada globo de diálogo
  document.querySelectorAll('.speak-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const actor = btn.dataset.actor;
      const text = (btn.dataset.text || '').replace(/ALEX/g, heroName);
      speakCharacter(actor, text);
    });
  });

  // Controles HUD
  const voiceAutoBtn = document.getElementById('voiceAutoBtn');
  voiceAutoBtn.addEventListener('click', () => {
    autoVoiceOn = !autoVoiceOn;
    voiceAutoBtn.classList.toggle('active', autoVoiceOn);
    voiceAutoBtn.textContent = autoVoiceOn ? '🎙️ Voces: ON' : '🎙️ Voces: OFF';
    if (!autoVoiceOn && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  });

  const sfxToggleBtn = document.getElementById('sfxToggleBtn');
  sfxToggleBtn.addEventListener('click', () => {
    sfxOn = !sfxOn;
    sfxToggleBtn.classList.toggle('active', sfxOn);
    sfxToggleBtn.textContent = sfxOn ? '🔊 SFX: ON' : '🔇 SFX: OFF';
  });

  // ---------------- 4. INTRO MARVEL STUDIOS ----------------
  const introEl = document.getElementById('marvelIntro');
  const introNameInput = document.getElementById('introNameInput');
  const enterComicBtn = document.getElementById('enterComicBtn');

  function startExperience() {
    updateHeroName(introNameInput.value);
    soundFX.marvelDrop();
    introEl.classList.add('hidden-intro');
    if (autoVoiceOn) {
      setTimeout(() => {
        speakCharacter('hero', `Soy ${heroName}. Malwarex está atacando las redes, pero juntos vamos a detenerlo.`);
      }, 450);
    }
  }

  enterComicBtn.addEventListener('click', startExperience);
  introNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') startExperience();
  });
  if (new URLSearchParams(window.location.search).get('skipintro') === '1') {
    introEl.classList.add('hidden-intro');
  }

  // ---------------- 5. REACCIONES AL TOCAR PERSONAJES ----------------
  const actorQuips = {
    hero: [
      () => `${heroName}: «¡Nadie va a robar mis cuentas de Roblox ni Free Fire!»`,
      () => `${heroName}: «¡Con el Doble Candado mi escudo es invencible!»`,
      () => `${heroName}: «¡Vamos por Malwarex!»`,
    ],
    nova: [
      () => `NOVA: «Bip-bop. Escaneando enlaces sospechosos para protegerte, ${heroName}.»`,
      () => `NOVA: «Recuerda: en TikTok e Instagram nunca envíes fotos privadas.»`,
    ],
    villain: [
      () => `MALWAREX: «¡Jajaja! ¿Crees que puedes detener mi código verde, ${heroName}?»`,
      () => `MALWAREX: «¡Dame tu contraseña de Roblox y te haré famoso... es broma, te la robaré!»`,
    ],
  };

  const actorToast = document.getElementById('actorToast');
  let toastTimeout = null;

  document.querySelectorAll('.clickable-char').forEach((el) => {
    el.addEventListener('click', () => {
      const actor = el.dataset.actor || 'hero';
      const list = actorQuips[actor] || actorQuips.hero;
      const line = list[Math.floor(Math.random() * list.length)]();

      el.classList.remove('hit-bounce');
      void el.offsetWidth;
      el.classList.add('hit-bounce');

      actorToast.textContent = line;
      actorToast.classList.add('show');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => actorToast.classList.remove('show'), 3200);

      speakCharacter(actor, line.replace(/^[^«]+«|»$/g, ''));
    });
  });

  // ---------------- 6. ESCUDOS Y EFECTOS DE IMPACTO ----------------
  const shieldCountEl = document.getElementById('shieldCount');
  const finalShieldsEl = document.getElementById('finalShields');
  const finalRankEl = document.getElementById('finalRank');

  function flashImpact() {
    if (hasGsap) {
      gsap.fromTo('#impactFlash', { opacity: 0.72 }, { opacity: 0, duration: 0.28, ease: 'power2.out' });
    }
  }

  function earnShield(key, panelId) {
    if (shields[key]) return;
    shields[key] = true;
    const panel = document.getElementById(panelId);
    if (panel) panel.classList.add('done');

    const count = Object.values(shields).filter(Boolean).length;
    shieldCountEl.textContent = String(count);
    finalShieldsEl.textContent = `${count} / 5`;

    if (hasGsap) {
      gsap.fromTo('#shieldHud', { scale: 1.35, rotation: -6 }, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(2)' });
    }

    if (count === 5) {
      finalRankEl.textContent = '👑 LEYENDA CIBER-HÉROE 5/5';
      soundFX.victory();
      if (typeof confetti === 'function') {
        confetti({ particleCount: 130, spread: 90, origin: { y: 0.6 } });
      }
    } else {
      soundFX.powerUp();
      if (typeof confetti === 'function') {
        confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 } });
      }
    }
  }

  // ---------------- 7. MISIÓN 1: 3 TRAMPAS EN ROBLOX / FREE FIRE ----------------
  const m1Set = new Set();
  const m1Found = document.getElementById('m1Found');
  const m1Msg = document.getElementById('m1Msg');

  document.querySelectorAll('.trap-spot').forEach((spot) => {
    spot.addEventListener('click', () => {
      const id = spot.dataset.m1;
      if (m1Set.has(id)) return;
      m1Set.add(id);
      spot.classList.add('found');
      m1Found.textContent = String(m1Set.size);
      soundFX.novaBeep();

      if (m1Set.size === 3) {
        m1Msg.className = 'mission-result ok';
        m1Msg.textContent =
          '💥 ¡TRAMPA DESTRUIDA! Ni Roblox ni Free Fire regalan monedas pidiendo tu contraseña ni desde páginas raras. ¡Escudo 1 ganado!';
        earnShield('m1', 'mission-1');
        speakCharacter('hero', 'Trampa detectada. Nadie regala Robux ni diamantes pidiendo tu contraseña.');
      } else {
        m1Msg.className = 'mission-result warn';
        m1Msg.textContent = `🔎 ¡Bien visto! Llevas ${m1Set.size} de 3 pistas falsas descubiertas.`;
      }
    });
  });

  // ---------------- 8. MISIÓN 2: CHAT DE TIKTOK / INSTAGRAM ----------------
  const m2Msg = document.getElementById('m2Msg');
  ['m2Bad1', 'm2Bad2'].forEach((id) => {
    document.getElementById(id).addEventListener('click', () => {
      soundFX.buzz();
      m2Msg.className = 'mission-result warn';
      m2Msg.textContent =
        '⚠️ ¡Peligro! Nunca envíes fotos privadas ni digas el nombre de tu escuela a desconocidos en TikTok o Instagram. ¡Intenta otra opción!';
      speakCharacter('villain', 'Jajaja, casi caes en mi trampa.');
    });
  });

  document.getElementById('m2Good').addEventListener('click', () => {
    m2Msg.className = 'mission-result ok';
    m2Msg.textContent =
      '🛡️ ¡EXCELENTE! Bloquear, reportar y contarle a un adulto de confianza rompe el plan de Malwarex. ¡Escudo 2 ganado!';
    earnShield('m2', 'mission-2');
    speakCharacter('nova', 'Excelente decisión. Perfil falso bloqueado y reportado.');
  });

  // ---------------- 9. MISIÓN 3: ESCÁNER DE ENLACES (FACEBOOK / WHATSAPP) ----------------
  let m3Count = 0;
  const m3Destroyed = document.getElementById('m3Destroyed');
  const m3Msg = document.getElementById('m3Msg');

  document.querySelectorAll('.link-card').forEach((card) => {
    const isToxic = card.dataset.toxic === 'true';
    const btn = card.querySelector('.link-action-btn');
    btn.addEventListener('click', () => {
      if (card.classList.contains('zapped')) return;
      if (isToxic) {
        card.classList.add('zapped');
        btn.textContent = '✅ ELIMINADO';
        m3Count += 1;
        m3Destroyed.textContent = String(m3Count);
        soundFX.laserBlast();
        flashImpact();
        if (m3Count === 2) {
          m3Msg.className = 'mission-result ok';
          m3Msg.textContent =
            '⚡ ¡ENLACES ENVENENADOS ELIMINADOS! Siempre revisa la dirección antes de tocar un enlace en Facebook o WhatsApp. ¡Escudo 3 ganado!';
          earnShield('m3', 'mission-3');
        }
      } else {
        soundFX.buzz();
        m3Msg.className = 'mission-result warn';
        m3Msg.textContent = '⚠️ ¡Alto! Ese enlace sí es oficial y seguro (https://www.roblox.com/support). Busca los 2 enlaces raros.';
      }
    });
  });

  // ---------------- 10. MISIÓN 4: BÓVEDA DE CONTRASEÑA + DOBLE CANDADO ----------------
  const keyParts = { w: '', n: '', s: '' };
  let twoFaOn = false;
  const vaultKeyOut = document.getElementById('vaultKeyOut');
  const vaultFill = document.getElementById('vaultFill');
  const twoFactorBtn = document.getElementById('twoFactorBtn');
  const m4Msg = document.getElementById('m4Msg');

  function refreshVault() {
    const score = (keyParts.w ? 1 : 0) + (keyParts.n ? 1 : 0) + (keyParts.s ? 1 : 0) + (twoFaOn ? 1 : 0);
    vaultKeyOut.textContent = keyParts.w || keyParts.n || keyParts.s ? `${keyParts.w}${keyParts.n}${keyParts.s}` : '_ _ _ _ _ _';
    vaultFill.style.width = `${score * 25}%`;
    vaultFill.style.background = score === 4 ? '#39ff14' : score >= 2 ? '#ffe600' : '#e62429';

    if (score === 4) {
      m4Msg.className = 'mission-result ok';
      m4Msg.textContent =
        '🔐 ¡BÓVEDA BLINDADA! Con clave fuerte + Doble Candado, tus cuentas de Roblox, Free Fire, TikTok, Instagram y Facebook están a salvo. ¡Escudo 4 ganado!';
      earnShield('m4', 'mission-4');
      speakCharacter('hero', 'Clave nivel vengador activada. Ahora vamos a derrotar a Malwarex.');
    }
  }

  document.querySelectorAll('.vault-chips').forEach((grp) => {
    const part = grp.dataset.part;
    grp.querySelectorAll('.v-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        grp.querySelectorAll('.v-chip').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        keyParts[part] = btn.dataset.val;
        soundFX.heroPop();
        refreshVault();
      });
    });
  });

  twoFactorBtn.addEventListener('click', () => {
    twoFaOn = !twoFaOn;
    twoFactorBtn.classList.toggle('on', twoFaOn);
    twoFactorBtn.textContent = twoFaOn
      ? '🔓 Doble Candado (Código al celular): ¡ACTIVADO!'
      : '🔒 Activar Doble Candado (Código al celular): APAGADO';
    soundFX.novaBeep();
    refreshVault();
  });

  // ---------------- 11. MISIÓN 5: BATALLA FINAL CONTRA MALWAREX (3 RONDAS) ----------------
  const bossRounds = [
    {
      title: 'RONDA 1 DE 3: ¡ATAQUE EN FREE FIRE Y ROBLOX!',
      prompt: 'Malwarex ofrece 100,000 diamantes y Robux si le prestas tu cuenta por 5 minutos. ¿Qué haces?',
      options: [
        { label: '⚡ ¡Jamás presto mi cuenta ni mi clave! Lo bloqueo.', ok: true },
        { label: '😅 Se la presto solo un minuto para probar.', ok: false },
      ],
    },
    {
      title: 'RONDA 2 DE 3: ¡TRAMPA EN TIKTOK E INSTAGRAM!',
      prompt: 'Un perfil que no conoces te pide tu número de teléfono y una foto de tu casa por mensaje privado.',
      options: [
        { label: '🏠 Le doy solo el nombre de mi calle.', ok: false },
        { label: '🛡️ ¡Rechazo, bloqueo, reporto y aviso a un adulto!', ok: true },
      ],
    },
    {
      title: 'RONDA 3 DE 3: ¡GOLPE FINAL EN FACEBOOK Y WHATSAPP!',
      prompt: 'Llega un enlace extraño diciendo "¡Mira este video tuyo!" desde la cuenta de un amigo.',
      options: [
        { label: '💥 ¡No hago clic! Le aviso a mi amigo por otro medio.', ok: true },
        { label: '👀 Entro rápido por curiosidad.', ok: false },
      ],
    },
  ];

  let bossStep = 0;
  let bossHp = 100;
  const bossRoundTitle = document.getElementById('bossRoundTitle');
  const bossPrompt = document.getElementById('bossPrompt');
  const bossChoices = document.getElementById('bossChoices');
  const bossHpBar = document.getElementById('bossHpBar');
  const bossHpText = document.getElementById('bossHpText');
  const bossSfx = document.getElementById('bossSfx');
  const m5Msg = document.getElementById('m5Msg');
  const finalBossState = document.getElementById('finalBossState');

  function renderBossRound() {
    if (bossStep >= bossRounds.length) {
      bossRoundTitle.textContent = '🏆 ¡MALWAREX HA SIDO DERROTADO!';
      bossPrompt.textContent = `¡Increíble, ${heroName}! Tu escudo digital destruyó las trampas de Malwarex. ¡Desliza para ver tu Credencial Oficial de Héroe!`;
      bossChoices.innerHTML = '';
      finalBossState.textContent = '¡DERROTADO! 💥';
      return;
    }

    const r = bossRounds[bossStep];
    bossRoundTitle.textContent = r.title;
    bossPrompt.textContent = r.prompt;
    bossChoices.innerHTML = '';

    r.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'boss-choice-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        if (opt.ok) {
          bossStep += 1;
          bossHp = Math.max(0, Math.round(((bossRounds.length - bossStep) / bossRounds.length) * 100));
          bossHpBar.style.width = `${bossHp}%`;
          bossHpText.textContent = `${bossHp}%`;

          soundFX.laserBlast();
          flashImpact();

          // Animación GSAP de golpe al villano + sacudida de cámara
          if (hasGsap) {
            gsap.fromTo('#bossStage', { x: -14 }, { x: 0, duration: 0.35, ease: 'elastic.out(1.2, 0.25)' });
            gsap.fromTo('#bossVillainEl', { x: 40, rotation: 10 }, { x: 0, rotation: 0, duration: 0.45, ease: 'power3.out' });
            bossSfx.textContent = bossHp === 0 ? '¡K.O.!' : '¡BOOM!';
            gsap.fromTo(bossSfx, { opacity: 1, scale: 0.5 }, { opacity: 0, scale: 1.5, duration: 0.75, ease: 'power2.out' });
          }

          if (bossHp === 0) {
            if (hasGsap) {
              gsap.to('#bossVillainEl', { y: -90, rotation: 28, opacity: 0.25, duration: 0.9, ease: 'power2.in' });
            } else {
              document.getElementById('bossVillainEl').style.opacity = '0.25';
            }
            m5Msg.className = 'mission-result ok';
            m5Msg.textContent = `💥 ¡VICTORIA TOTAL! ¡${heroName} venció a Malwarex y ganó el 5to escudo!`;
            earnShield('m5', 'mission-5');
            speakCharacter('villain', 'Nooo, mi energía verde se apaga. Me venciste.');
          } else {
            m5Msg.className = 'mission-result ok';
            m5Msg.textContent = '⚡ ¡GOLPE DIRECTO! Malwarex pierde energía oscura. ¡Sigue atacando!';
          }
          renderBossRound();
        } else {
          soundFX.buzz();
          if (hasGsap) {
            gsap.fromTo('#bossHeroEl', { x: -18 }, { x: 0, duration: 0.35, ease: 'elastic.out(1, 0.3)' });
          }
          m5Msg.className = 'mission-result warn';
          m5Msg.textContent = '😈 ¡Cuidado! Esa jugada le da ventaja a Malwarex. ¡Elige el contraataque seguro!';
          speakCharacter('villain', 'Jajaja, eso no me detiene.');
        }
      });
      bossChoices.appendChild(btn);
    });
  }
  renderBossRound();

  // ---------------- 12. BOTONES FINALES ----------------
  document.getElementById('finalFireworksBtn').addEventListener('click', () => {
    soundFX.victory();
    if (typeof confetti === 'function') {
      confetti({ particleCount: 150, spread: 100, origin: { y: 0.6 } });
    }
    speakCharacter('hero', `Misión cumplida. Soy ${heroName}, Guardián de la Red.`);
  });

  document.getElementById('restartComicBtn').addEventListener('click', () => {
    soundFX.heroPop();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // ---------------- 12B. NAVEGACIÓN POR CAPÍTULOS (BOTÓN SIGUIENTE / ANTERIOR + FLECHAS) ----------------
  const chapterOrder = [
    { id: 'portada', label: 'PORTADA (1 / 7)' },
    { id: 'cap-1', label: 'CAP. 1: ROBLOX/FF (2 / 7)' },
    { id: 'cap-2', label: 'CAP. 2: TIKTOK/IG (3 / 7)' },
    { id: 'cap-3', label: 'CAP. 3: FACEBOOK (4 / 7)' },
    { id: 'cap-4', label: 'CAP. 4: BÓVEDA (5 / 7)' },
    { id: 'cap-5', label: 'BATALLA FINAL (6 / 7)' },
    { id: 'cap-6', label: 'CREDENCIAL (7 / 7)' },
  ];
  let currentChapterIdx = 0;
  const dockPrevBtn = document.getElementById('dockPrevBtn');
  const dockNextBtn = document.getElementById('dockNextBtn');
  const dockChapterLabel = document.getElementById('dockChapterLabel');

  function goToChapterIndex(idx) {
    const safeIdx = Math.max(0, Math.min(chapterOrder.length - 1, idx));
    currentChapterIdx = safeIdx;
    const target = document.getElementById(chapterOrder[safeIdx].id);
    if (target) {
      soundFX.heroPop();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    updateDockUI();
  }

  function updateDockUI() {
    dockChapterLabel.textContent = chapterOrder[currentChapterIdx].label;
    dockPrevBtn.disabled = currentChapterIdx === 0;
    dockNextBtn.disabled = currentChapterIdx === chapterOrder.length - 1;
  }
  updateDockUI();

  dockPrevBtn.addEventListener('click', () => goToChapterIndex(currentChapterIdx - 1));
  dockNextBtn.addEventListener('click', () => goToChapterIndex(currentChapterIdx + 1));

  document.querySelectorAll('.nav-step-btn[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.go.replace('#', '');
      const idx = chapterOrder.findIndex((c) => c.id === targetId);
      if (idx !== -1) goToChapterIndex(idx);
    });
  });

  // Actualizar indicador automáticamente al deslizar
  const chapObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const idx = chapterOrder.findIndex((c) => c.id === entry.target.id);
          if (idx !== -1) {
            currentChapterIdx = idx;
            updateDockUI();
          }
        }
      });
    },
    { threshold: 0.35 }
  );
  chapterOrder.forEach((c) => {
    const el = document.getElementById(c.id);
    if (el) chapObserver.observe(el);
  });

  // ---------------- 13. COREOGRAFÍA GSAP + SCROLLTRIGGER (CON FALLBACK NATIVO) ----------------
  if (hasST) {
    gsap.to('#hudProgressFill', {
      width: '100%',
      ease: 'none',
      scrollTrigger: {
        trigger: '.comic-universe',
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
      },
    });

    document.querySelectorAll('.parallax-bg').forEach((bg) => {
      gsap.to(bg, {
        yPercent: 12,
        ease: 'none',
        scrollTrigger: {
          trigger: bg.closest('.panel-stage'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      });
    });

    document.querySelectorAll('.anim-left').forEach((el) => {
      gsap.from(el, {
        x: -95,
        rotation: -8,
        opacity: 0,
        duration: 0.85,
        ease: 'back.out(1.4)',
        scrollTrigger: { trigger: el.closest('.panel-stage'), start: 'top 78%' },
      });
    });

    document.querySelectorAll('.anim-right').forEach((el) => {
      gsap.from(el, {
        x: 95,
        rotation: 8,
        opacity: 0,
        duration: 0.85,
        ease: 'back.out(1.4)',
        scrollTrigger: { trigger: el.closest('.panel-stage'), start: 'top 78%' },
      });
    });

    const spokenChapters = new Set();
    document.querySelectorAll('.comic-chapter[data-auto-line]').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 60%',
        onEnter: () => {
          if (!autoVoiceOn || !introEl.classList.contains('hidden-intro')) return;
          if (spokenChapters.has(sec.id)) return;
          spokenChapters.add(sec.id);
          const actor = sec.dataset.autoActor || 'hero';
          const line = sec.dataset.autoLine.replace(/ALEX/g, heroName);
          speakCharacter(actor, line);
        },
      });
    });
  } else {
    window.addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(6, (window.scrollY / max) * 100)) : 6;
      document.getElementById('hudProgressFill').style.width = `${pct}%`;
    });
  }

  // Profundidad 3D interactiva con el mouse sobre los personajes
  window.addEventListener('mousemove', (e) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    document.querySelectorAll('.pop-char[data-depth]').forEach((ch) => {
      const d = Number(ch.dataset.depth || 0.16);
      if (hasGsap) {
        gsap.to(ch, { x: nx * 36 * d, y: ny * 24 * d, duration: 0.55, ease: 'power2.out', overwrite: 'auto' });
      } else {
        ch.style.transform = `translate3d(${(nx * 24 * d).toFixed(1)}px, ${(ny * 16 * d).toFixed(1)}px, 0)`;
      }
    });
  });
})();
