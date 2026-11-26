/* Main Game Logic, Chat Engine & Polyphonic Voice Engine for AYNEN SİMÜLATÖR */

(function () {
  "use strict";

  // ==========================================
  // 1. AUDIO ENGINE (Polyphonic + Pitch Jitter)
  // ==========================================
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.buffers = [];
      this.htmlAudioTemplates = [];
      this.unlocked = false;
      this.muted = false;
      this.hasVoiceAssets = false;
      this.onFallbackWarning = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
    }

    async loadVoices() {
      this.ensureContext();
      let candidateFiles = [];

      // Check manifest first so missing optional variants don't cause 404 console spam
      try {
        const manifestRes = await fetch("./assets/sounds.json", { cache: "no-store" });
        if (manifestRes.ok) {
          const data = await manifestRes.json();
          const list = Array.isArray(data) ? data : data && Array.isArray(data.voices) ? data.voices : [];
          if (list.length > 0) {
            candidateFiles = list.map((name) => `./assets/${name}`);
          }
          if (data && typeof data.streamer === "string" && data.streamer.trim()) {
            scene.tryLoadStreamerAsset(data.streamer.trim());
          }
        }
      } catch (_) {
        // Ignore; fallback below handles both HTTP without manifest and file://
      }

      if (candidateFiles.length === 0) {
        candidateFiles = [
          "./assets/aynen.mp3",
          "./assets/aynen1.mp3",
          "./assets/aynen2.mp3",
          "./assets/aynen3.mp3"
        ];
      }

      // Attempt Web Audio API decode (ideal for polyphonic + pitch shift)
      if (this.ctx) {
        const loaded = await Promise.all(
          candidateFiles.map(async (url) => {
            try {
              const res = await fetch(url);
              if (!res.ok) return null;
              const arr = await res.arrayBuffer();
              return await this.ctx.decodeAudioData(arr);
            } catch (_) {
              return null;
            }
          })
        );
        this.buffers = loaded.filter(Boolean);
      }

      // Fallback HTMLAudio templates (e.g. if opened via file:// where fetch is blocked)
      if (this.buffers.length === 0) {
        const audioLoaded = await Promise.all(
          candidateFiles.map(
            (url) =>
              new Promise((resolve) => {
                const a = new Audio();
                a.preload = "auto";
                a.src = url;
                const timer = setTimeout(() => resolve(null), 1500);
                a.addEventListener(
                  "canplaythrough",
                  () => {
                    clearTimeout(timer);
                    resolve(a);
                  },
                  { once: true }
                );
                a.addEventListener(
                  "error",
                  () => {
                    clearTimeout(timer);
                    resolve(null);
                  },
                  { once: true }
                );
              })
          )
        );
        this.htmlAudioTemplates = audioLoaded.filter(Boolean);
      }

      this.hasVoiceAssets = this.buffers.length > 0 || this.htmlAudioTemplates.length > 0;
      if (!this.hasVoiceAssets && typeof this.onFallbackWarning === "function") {
        this.onFallbackWarning();
      }
    }

    playAynen() {
      if (this.muted) return;
      this.ensureContext();

      // Natural slight pitch variation between 0.95 and 1.08
      const rate = 0.95 + Math.random() * 0.13;

      if (this.buffers.length > 0 && this.ctx) {
        const buffer = this.buffers[Math.floor(Math.random() * this.buffers.length)];
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.playbackRate.value = rate;

        const gain = this.ctx.createGain();
        gain.gain.value = 0.95;

        src.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(0);
        return;
      }

      if (this.htmlAudioTemplates.length > 0) {
        const tmpl = this.htmlAudioTemplates[Math.floor(Math.random() * this.htmlAudioTemplates.length)];
        const clone = tmpl.cloneNode(true);
        clone.preservesPitch = false;
        clone.playbackRate = rate;
        clone.play().catch(() => {});
        return;
      }

      // Cute Web Audio API pop/beep fallback if no mp3 files exist
      this.playSynthPop(rate);
    }

    playSynthPop(rate = 1) {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420 * rate, now);
      osc.frequency.exponentialRampToValueAtTime(760 * rate, now + 0.08);

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playMissBeep() {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    }

    setMuted(muted) {
      this.muted = muted;
    }
  }

  // ==========================================
  // 2. DOM ELEMENTS & STATE
  // ==========================================
  const els = {
    canvas: document.getElementById("gameCanvas"),
    fxLayer: document.getElementById("fxLayer"),
    startOverlay: document.getElementById("startOverlay"),
    startStreamBtn: document.getElementById("startStreamBtn"),
    modeChips: document.querySelectorAll(".mode-chip"),
    modeMarathonBtn: document.getElementById("modeMarathonBtn"),
    modeEndlessBtn: document.getElementById("modeEndlessBtn"),
    timerPill: document.getElementById("timerPill"),
    timerLabel: document.getElementById("timerLabel"),
    timerValue: document.getElementById("timerValue"),
    viewerCount: document.getElementById("viewerCount"),
    pendingHint: document.getElementById("pendingHint"),
    likeBtn: document.getElementById("likeBtn"),
    likeCount: document.getElementById("likeCount"),
    muteBtn: document.getElementById("muteBtn"),
    muteIcon: document.getElementById("muteIcon"),
    muteText: document.getElementById("muteText"),
    headerComboPill: document.getElementById("headerComboPill"),
    headerComboVal: document.getElementById("headerComboVal"),
    chatComboBadge: document.getElementById("chatComboBadge"),
    aynenCountBadge: document.getElementById("aynenCountBadge"),
    mentionAlertStrip: document.getElementById("mentionAlertStrip"),
    mentionAlertText: document.getElementById("mentionAlertText"),
    chatMessages: document.getElementById("chatMessages"),
    aynenBtn: document.getElementById("aynenBtn"),
    audioWarningToast: document.getElementById("audioWarningToast"),
    closeAudioWarning: document.getElementById("closeAudioWarning"),
    reportModal: document.getElementById("reportModal"),
    reportRank: document.getElementById("reportRank"),
    reportTotal: document.getElementById("reportTotal"),
    reportCombo: document.getElementById("reportCombo"),
    reportTraps: document.getElementById("reportTraps"),
    reportTrapNote: document.getElementById("reportTrapNote"),
    reportPeak: document.getElementById("reportPeak"),
    trapRecapBox: document.getElementById("trapRecapBox"),
    trapRecapList: document.getElementById("trapRecapList"),
    copyScoreBtn: document.getElementById("copyScoreBtn"),
    restartBtn: document.getElementById("restartBtn")
  };

  const scene = new window.GameCanvasScene(els.canvas);

  const audio = new AudioEngine();
  audio.onFallbackWarning = () => {
    els.audioWarningToast.classList.remove("hidden");
  };

  const MENTION_WINDOW_MS = 4000;
  const MAX_CHAT_ITEMS = 60;

  const state = {
    started: false,
    ended: false,
    mode: "marathon", // "marathon" | "endless"
    elapsed: 0,
    timeRemaining: 60.0,
    totalAynen: 0,
    combo: 0,
    maxCombo: 0,
    trapsHit: 0,
    trapTags: [],
    viewers: 1248,
    peakViewers: 1248,
    likes: 412,
    pendingMentions: [], // { id, el, fillEl, isTrap, trapTag, expiresAt, duration }
    nextNormalChatAt: 0,
    nextMentionAt: 0,
    nextDialogueAt: 7,
    nextViewerDriftAt: 1.5,
    mentionSeq: 0,
    lastComboMilestone: 0
  };

  // ==========================================
  // 3. HELPERS & FORMATTING
  // ==========================================
  function formatNumber(n) {
    return Math.round(n).toLocaleString("tr-TR");
  }

  function randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function setMode(mode) {
    state.mode = mode;
    els.modeMarathonBtn.classList.toggle("active", mode === "marathon");
    els.modeEndlessBtn.classList.toggle("active", mode === "endless");
    els.modeChips.forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.mode === mode);
    });

    if (state.started) {
      resetAndStartRun();
    } else {
      updateTimerUI();
    }
  }

  function updateTimerUI() {
    if (state.mode === "endless") {
      els.timerLabel.textContent = "MOD";
      els.timerValue.textContent = "∞ SONSUZ";
      els.timerPill.classList.remove("urgent");
    } else {
      els.timerLabel.textContent = "SÜRE";
      const secs = Math.max(0, Math.ceil(state.timeRemaining));
      const mm = String(Math.floor(secs / 60)).padStart(2, "0");
      const ss = String(secs % 60).padStart(2, "0");
      els.timerValue.textContent = `${mm}:${ss}`;
      els.timerPill.classList.toggle("urgent", state.started && !state.ended && secs <= 10);
    }
  }

  function updateHudUI() {
    els.viewerCount.textContent = formatNumber(state.viewers);
    els.likeCount.textContent = formatNumber(state.likes);
    els.headerComboVal.textContent = `x${state.combo}`;
    els.chatComboBadge.textContent = `Kombo: x${state.combo}`;
    els.aynenCountBadge.textContent = `${state.totalAynen} Aynen`;

    els.headerComboPill.classList.toggle("hot", state.combo >= 3 && state.combo < 10);
    els.headerComboPill.classList.toggle("overdrive", state.combo >= 10);
    els.aynenBtn.classList.toggle("overdrive", state.combo >= 10);

    const pendingCount = state.pendingMentions.length;
    if (pendingCount > 0) {
      els.mentionAlertStrip.classList.add("has-pending");
      els.mentionAlertText.textContent = `⚡ ${pendingCount} @Betül mesajı yanıt bekliyor!`;
      els.pendingHint.textContent = `${pendingCount} etiket bekliyor!`;
    } else {
      els.mentionAlertStrip.classList.remove("has-pending");
      els.mentionAlertText.textContent = "💬 @Betül etiketlerini yakala!";
      els.pendingHint.textContent = "Chat akıyor";
    }

    scene.hud.combo = state.combo;
  }

  // ==========================================
  // 4. CHAT RENDERING & SPAWNING
  // ==========================================
  function appendChatNode(node) {
    els.chatMessages.appendChild(node);
    while (els.chatMessages.children.length > MAX_CHAT_ITEMS) {
      const first = els.chatMessages.firstElementChild;
      if (!first) break;
      // Remove from pending list if somehow still there
      state.pendingMentions = state.pendingMentions.filter((m) => m.el !== first);
      first.remove();
    }
    els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
  }

  function createAuthorPrefix(userObj) {
    const frag = document.createDocumentFragment();
    if (userObj.badge === "mod") {
      const b = document.createElement("span");
      b.className = "chat-msg-badge badge-mod";
      b.textContent = "MOD";
      frag.appendChild(b);
    } else if (userObj.badge === "member") {
      const b = document.createElement("span");
      b.className = "chat-msg-badge badge-member";
      b.textContent = "★";
      frag.appendChild(b);
    }

    const author = document.createElement("span");
    author.className = "chat-msg-author";
    author.style.color = userObj.color;
    author.textContent = userObj.name;
    frag.appendChild(author);
    return frag;
  }

  function spawnNormalChat(customText = null, extraClass = "") {
    const user = randomItem(window.AYNEN_DATA.users);
    const text = customText || randomItem(window.AYNEN_DATA.normalMessages);

    const div = document.createElement("div");
    div.className = `chat-msg ${extraClass}`.trim();
    div.appendChild(createAuthorPrefix(user));

    const span = document.createElement("span");
    span.className = "chat-msg-text";
    span.textContent = text;
    div.appendChild(span);

    appendChatNode(div);

    // Occasionally mirror normal chatter in canvas mini-chat
    if (!customText && Math.random() < 0.22) {
      scene.pushMiniChat(user.name.split("_")[0], text, false);
    }
  }

  function spawnMentionChat() {
    const user = randomItem(window.AYNEN_DATA.users);
    const isTrap = Math.random() < 0.25;
    let rawText = "";
    let trapTag = "";

    if (isTrap) {
      const trap = randomItem(window.AYNEN_DATA.mentionTraps);
      rawText = trap.text;
      trapTag = trap.tag;
    } else {
      rawText = randomItem(window.AYNEN_DATA.mentionNormal);
    }

    const div = document.createElement("div");
    div.className = `chat-msg mention${isTrap ? " trap-warning" : ""}`;
    div.appendChild(createAuthorPrefix(user));

    const tagSpan = document.createElement("span");
    tagSpan.className = "mention-tag";
    tagSpan.textContent = "@Betül";
    div.appendChild(tagSpan);

    const bodySpan = document.createElement("span");
    bodySpan.className = "chat-msg-text";
    bodySpan.textContent = rawText.replace(/^@Betül\s*/i, "");
    div.appendChild(bodySpan);

    const statusPill = document.createElement("span");
    statusPill.className = "mention-status-pill hidden";
    div.appendChild(statusPill);

    const track = document.createElement("div");
    track.className = "mention-timer-track";
    const fill = document.createElement("div");
    fill.className = "mention-timer-fill";
    track.appendChild(fill);
    div.appendChild(track);

    appendChatNode(div);

    const now = performance.now();
    state.pendingMentions.push({
      id: ++state.mentionSeq,
      el: div,
      statusPill,
      trackEl: track,
      fillEl: fill,
      isTrap,
      trapTag,
      createdAt: now,
      expiresAt: now + MENTION_WINDOW_MS
    });

    updateHudUI();
  }

  // ==========================================
  // 5. VISUAL FX & AYNEN ACTION
  // ==========================================
  function spawnFloatingAynen(text, isOverdrive = false) {
    const el = document.createElement("span");
    el.className = "floating-aynen";
    el.textContent = text;
    el.style.left = `${22 + Math.random() * 56}%`;
    el.style.top = `${42 + Math.random() * 28}%`;
    if (isOverdrive) {
      el.style.color = "#ffd666";
      el.style.fontSize = "clamp(1.2rem, 2.8vw, 1.9rem)";
    }
    els.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  function spawnComboBanner(combo) {
    const el = document.createElement("div");
    el.className = "floating-combo-banner";
    el.textContent = combo >= 10 ? `🔥 x${combo} AYNEN OVERDRIVE!` : `⚡ x${combo} KOMBO!`;
    els.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 1120);
  }

  function pressAynenButtonFeedback() {
    els.aynenBtn.classList.add("is-pressed");
    setTimeout(() => els.aynenBtn.classList.remove("is-pressed"), 110);
    if (navigator.vibrate) {
      try {
        navigator.vibrate(25);
      } catch (_) {}
    }
  }

  function handleAynenPress() {
    if (!state.started) {
      startStream();
      return;
    }
    if (state.ended) return;

    pressAynenButtonFeedback();
    audio.playAynen();

    state.totalAynen += 1;

    // Check oldest pending @Betül message
    const pending = state.pendingMentions.shift();
    if (pending) {
      pending.el.classList.add("answered");
      pending.trackEl.classList.add("hidden");
      pending.statusPill.textContent = "✓ Aynenlendi";
      pending.statusPill.classList.remove("hidden");

      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      // Boost viewers & gold
      const viewerBoost = 18 + Math.floor(Math.random() * 28) + state.combo * 6;
      state.viewers += viewerBoost;
      if (state.viewers > state.peakViewers) state.peakViewers = state.viewers;

      scene.hud.gold += 10 + Math.min(40, state.combo * 2);
      scene.hud.sleep = Math.min(100, scene.hud.sleep + 1.5);

      // Floating effects
      const floatTexts = state.combo >= 10
        ? ["AYNEN OVERDRIVE!", "AYNENNN 🔥", "AYNEN x" + state.combo]
        : ["aynen!", "aynenn", "✓ aynen"];
      spawnFloatingAynen(randomItem(floatTexts), state.combo >= 10);

      if (state.combo === 5 || state.combo === 10 || (state.combo > 10 && state.combo % 5 === 0)) {
        if (state.lastComboMilestone !== state.combo) {
          state.lastComboMilestone = state.combo;
          spawnComboBanner(state.combo);
        }
      }

      // Trap reaction burst!
      if (pending.isTrap) {
        state.trapsHit += 1;
        state.trapTags.push(pending.trapTag);

        const reactionCount = 2 + (Math.random() < 0.5 ? 1 : 0);
        const shuffled = [...window.AYNEN_DATA.trapReactions].sort(() => Math.random() - 0.5);
        for (let i = 0; i < reactionCount; i++) {
          const line = shuffled[i];
          setTimeout(() => {
            if (!state.ended) spawnNormalChat(line, "trap-laugh");
          }, 160 + i * 210);
        }
      }
    } else {
      // Pressing Aynen without pending mention: still fun & plays voice, no combo gain
      spawnFloatingAynen("aynen", false);
    }

    scene.triggerAynen(state.combo);
    updateHudUI();
  }

  // ==========================================
  // 6. RUN LIFECYCLE & REPORT CARD
  // ==========================================
  function resetAndStartRun() {
    state.ended = false;
    state.elapsed = 0;
    state.timeRemaining = 60.0;
    state.totalAynen = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.trapsHit = 0;
    state.trapTags = [];
    state.viewers = 1248;
    state.peakViewers = 1248;
    state.pendingMentions = [];
    state.nextNormalChatAt = 0.25;
    state.nextMentionAt = 1.6;
    state.nextDialogueAt = 6.5;
    state.nextViewerDriftAt = 1.2;
    state.lastComboMilestone = 0;

    scene.hud.gold = 479;
    scene.hud.hp = 100;
    scene.hud.energy = 262;
    scene.hud.sleep = 75;
    scene.hud.inGameMinutes = 10 * 60 + 1;
    scene.hud.dialogueIndex = 0;

    els.chatMessages.innerHTML = "";
    els.reportModal.classList.add("hidden");

    // Seed initial chat messages
    spawnNormalChat("yayın başladı hoş geldin betül!");
    spawnNormalChat("hotel trakia devlog #14 hype");
    updateTimerUI();
    updateHudUI();
  }

  async function startStream() {
    if (state.started) return;
    state.started = true;
    audio.ensureContext();
    audio.loadVoices();
    els.startOverlay.classList.add("hidden");
    resetAndStartRun();
  }

  function getRankTitle(total, maxCombo) {
    if (total >= 35 || maxCombo >= 15) return "Efsanevi Aynen Makinesi";
    if (total >= 22 || maxCombo >= 9) return "Otomatik Pilot Betül";
    if (total >= 10 || maxCombo >= 5) return "Hızlı Aynenci";
    return "Çaylak Kafa Sallayıcı";
  }

  function openReportCard() {
    state.ended = true;
    const rank = getRankTitle(state.totalAynen, state.maxCombo);

    els.reportRank.textContent = rank;
    els.reportTotal.textContent = String(state.totalAynen);
    els.reportCombo.textContent = `x${state.maxCombo}`;
    els.reportTraps.textContent = String(state.trapsHit);
    els.reportPeak.textContent = formatNumber(state.peakViewers);

    if (state.trapsHit === 0) {
      els.reportTrapNote.textContent = "Hiçbir tuzağa düşmedin!";
      els.trapRecapBox.classList.add("hidden");
    } else {
      els.reportTrapNote.textContent = `${state.trapsHit} kez dinlemeden onayladın!`;
      els.trapRecapList.innerHTML = "";
      state.trapTags.slice(0, 5).forEach((tag) => {
        const li = document.createElement("li");
        li.textContent = `Betül ${tag}`;
        els.trapRecapList.appendChild(li);
      });
      els.trapRecapBox.classList.remove("hidden");
    }

    els.reportModal.classList.remove("hidden");
  }

  function copyScoreSummary() {
    const rank = els.reportRank.textContent;
    const trapPart = state.trapsHit > 0
      ? `😈 Tuzaklara ${state.trapsHit} kez "Aynen" dedim`
      : `🛡️ 0 tuzağa düştüm`;

    const shareText =
      `🔴 AYNEN SİMÜLATÖR — Yayın Karnem\n` +
      `🏆 Unvan: ${rank}\n` +
      `🗣️ Toplam Aynen: ${state.totalAynen}\n` +
      `⚡ En Yüksek Kombo: x${state.maxCombo}\n` +
      `${trapPart}\n` +
      `👀 Zirve İzleyici: ${formatNumber(state.peakViewers)}\n` +
      `#AynenSimülatör #HotelTrakia`;

    const doneFeedback = () => {
      const prev = els.copyScoreBtn.textContent;
      els.copyScoreBtn.textContent = "✓ Kopyalandı!";
      setTimeout(() => {
        els.copyScoreBtn.textContent = prev;
      }, 1800);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareText).then(doneFeedback).catch(() => {
        fallbackCopy(shareText, doneFeedback);
      });
    } else {
      fallbackCopy(shareText, doneFeedback);
    }
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      cb();
    } catch (_) {}
    ta.remove();
  }

  // ==========================================
  // 7. MAIN LOOP (60 FPS)
  // ==========================================
  let lastFrameTime = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    // Always animate the pixel-art cozy scene even behind start screen
    scene.update(dt);

    if (state.started && !state.ended) {
      state.elapsed += dt;

      // In-game clock flows (~1 in-game minute every 2.4 real seconds)
      scene.hud.inGameMinutes += dt * 0.42;

      // Timer in 60s Marathon mode
      if (state.mode === "marathon") {
        state.timeRemaining -= dt;
        updateTimerUI();
        if (state.timeRemaining <= 0) {
          state.timeRemaining = 0;
          updateTimerUI();
          openReportCard();
        }
      }

      // Dynamic chat pacing (ramps smoothly as stream continues)
      const intensity = Math.min(1, state.elapsed / 55);

      if (state.elapsed >= state.nextNormalChatAt) {
        spawnNormalChat();
        const interval = (0.85 - intensity * 0.35) + Math.random() * 0.45;
        state.nextNormalChatAt = state.elapsed + interval;
      }

      if (state.elapsed >= state.nextMentionAt) {
        spawnMentionChat();
        const mentionInterval = (2.4 - intensity * 1.15) + Math.random() * 0.7;
        state.nextMentionAt = state.elapsed + mentionInterval;
      }

      // Rotate Tolunay Kaptan's funny dev dialogues
      if (state.elapsed >= state.nextDialogueAt) {
        scene.hud.dialogueIndex += 1;
        state.nextDialogueAt = state.elapsed + 7.5;
      }

      // Subtle live viewer count fluctuation
      if (state.elapsed >= state.nextViewerDriftAt) {
        const delta = Math.floor((Math.random() - 0.42) * 26);
        state.viewers = Math.max(420, state.viewers + delta);
        if (state.viewers > state.peakViewers) state.peakViewers = state.viewers;
        state.nextViewerDriftAt = state.elapsed + 1.4;
        updateHudUI();
      }

      // Update pending mention countdown bars & handle expirations
      let expiredAny = false;
      for (let i = state.pendingMentions.length - 1; i >= 0; i--) {
        const m = state.pendingMentions[i];
        const left = m.expiresAt - now;
        if (left <= 0) {
          state.pendingMentions.splice(i, 1);
          m.el.classList.add("missed");
          m.trackEl.classList.add("hidden");
          m.statusPill.textContent = "✗ Kaçırıldı";
          m.statusPill.classList.remove("hidden");
          expiredAny = true;
        } else {
          const pct = Math.max(0, Math.min(1, left / MENTION_WINDOW_MS));
          m.fillEl.style.transform = `scaleX(${pct})`;
        }
      }

      if (expiredAny) {
        state.combo = 0;
        state.lastComboMilestone = 0;
        state.viewers = Math.max(350, state.viewers - 32);
        scene.hud.sleep = Math.max(5, scene.hud.sleep - 7);
        audio.playMissBeep();
        spawnNormalChat(randomItem(window.AYNEN_DATA.missedReactions), "missed-chatter");
        updateHudUI();
      }
    }

    scene.render();
    requestAnimationFrame(tick);
  }

  // ==========================================
  // 8. INPUT & EVENT BINDINGS
  // ==========================================
  els.startStreamBtn.addEventListener("click", startStream);

  els.modeChips.forEach((chip) => {
    chip.addEventListener("click", () => setMode(chip.dataset.mode));
  });
  els.modeMarathonBtn.addEventListener("click", () => setMode("marathon"));
  els.modeEndlessBtn.addEventListener("click", () => setMode("endless"));

  // Instant response on pointerdown for zero-latency spam (works seamlessly on mobile & desktop)
  let pointerHandled = false;
  els.aynenBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    pointerHandled = true;
    handleAynenPress();
  });
  els.aynenBtn.addEventListener("click", (e) => {
    if (pointerHandled) {
      pointerHandled = false;
      return;
    }
    e.preventDefault();
    handleAynenPress();
  });

  // Keyboard shortcuts: Space / Enter -> AYNEN, M -> Mute
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (e.code === "Space" || e.code === "Enter") {
      // Allow modal buttons to work normally with Enter if focused
      if (state.ended && document.activeElement && document.activeElement.tagName === "BUTTON") {
        return;
      }
      e.preventDefault();
      handleAynenPress();
    } else if (e.key === "m" || e.key === "M") {
      toggleMute();
    }
  });

  function toggleMute() {
    const nextMuted = !audio.muted;
    audio.setMuted(nextMuted);
    els.muteBtn.classList.toggle("muted", nextMuted);
    els.muteIcon.textContent = nextMuted ? "🔇" : "🔊";
    els.muteText.textContent = nextMuted ? "Ses Kapalı" : "Ses Açık";
  }

  els.muteBtn.addEventListener("click", toggleMute);

  els.likeBtn.addEventListener("click", () => {
    state.likes += 1;
    state.viewers += 4;
    if (state.viewers > state.peakViewers) state.peakViewers = state.viewers;
    updateHudUI();
  });

  els.closeAudioWarning.addEventListener("click", () => {
    els.audioWarningToast.classList.add("hidden");
  });

  els.copyScoreBtn.addEventListener("click", copyScoreSummary);
  els.restartBtn.addEventListener("click", () => {
    resetAndStartRun();
  });

  // Start rendering loop immediately
  updateTimerUI();
  updateHudUI();
  requestAnimationFrame(tick);
})();
