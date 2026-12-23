// ============================================================
// WEB AUDIO API MELODY & SFX ENGINE (Mobile iOS/Android Unlock Ready)
// ============================================================
const SoundFX = (() => {
  let ctx = null;
  let muted = false;
  let lowHpInterval = null;
  let unlocked = false;

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function unlock() {
    if (unlocked) return;
    const c = getCtx();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().catch(() => {});
    }
    try {
      const buf = c.createBuffer(1, 1, 22050);
      const src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      src.start(0);
      unlocked = true;
    } catch (e) {}
  }

  ['touchstart', 'touchend', 'click', 'pointerdown'].forEach(evt => {
    window.addEventListener(evt, unlock, { passive: true });
  });

  function playNote(freq, startOffset, duration, type = 'triangle', gainVal = 0.14) {
    if (muted) return;
    const c = getCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  }

  return {
    unlock,
    toggleMute() {
      unlock();
      muted = !muted;
      if (muted) this.stopLowHp();
      return muted;
    },
    isMuted() { return muted; },
    click() { unlock(); playNote(580, 0, 0.06, 'sine', 0.08); },
    skillCast() {
      playNote(392, 0, 0.09, 'triangle', 0.14);
      playNote(523, 0.07, 0.10, 'triangle', 0.14);
      playNote(659, 0.14, 0.16, 'sawtooth', 0.10);
    },
    superEffective() {
      playNote(523, 0, 0.08, 'square', 0.11);
      playNote(659, 0.08, 0.08, 'square', 0.11);
      playNote(784, 0.16, 0.10, 'square', 0.12);
      playNote(1046, 0.25, 0.22, 'triangle', 0.15);
    },
    hitEnemy() {
      playNote(190, 0, 0.09, 'sawtooth', 0.15);
      playNote(130, 0.06, 0.12, 'square', 0.12);
    },
    wrongAnswer() {
      playNote(240, 0, 0.16, 'sawtooth', 0.12);
      playNote(180, 0.14, 0.24, 'sawtooth', 0.12);
    },
    heal() {
      playNote(523, 0, 0.12, 'sine', 0.12);
      playNote(659, 0.10, 0.12, 'sine', 0.12);
      playNote(784, 0.20, 0.22, 'sine', 0.14);
    },
    itemDrop() {
      playNote(659, 0, 0.09, 'triangle', 0.13);
      playNote(880, 0.09, 0.09, 'triangle', 0.13);
      playNote(1174, 0.18, 0.25, 'sine', 0.15);
    },
    victory() {
      this.stopLowHp();
      const notes = [523, 659, 784, 1046, 784, 1046];
      const times = [0, 0.12, 0.24, 0.36, 0.54, 0.66];
      const durs  = [0.11, 0.11, 0.11, 0.16, 0.10, 0.35];
      notes.forEach((n, i) => playNote(n, times[i], durs[i], 'triangle', 0.14));
    },
    eggHatch() {
      const notes = [440, 494, 554, 659, 880, 1108];
      notes.forEach((n, i) => playNote(n, i * 0.10, 0.18, 'triangle', 0.14));
    },
    bossAlert() {
      playNote(220, 0, 0.20, 'sawtooth', 0.13);
      playNote(207, 0.22, 0.20, 'sawtooth', 0.13);
      playNote(196, 0.44, 0.35, 'sawtooth', 0.14);
    },
    // --- ELEMENTAL & ACTION SKILL SFX ---
    playSkill(element = 'normal', action = 'hit') {
      unlock();
      if (muted) return;
      const e = String(element || 'normal').toLowerCase();
      const a = String(action || 'hit').toLowerCase();

      if (a === 'bite' || a === 'fang') {
        playNote(280, 0, 0.05, 'sawtooth', 0.16);
        playNote(140, 0.05, 0.08, 'square', 0.18);
        playNote(95, 0.10, 0.09, 'sawtooth', 0.14);
        return;
      }
      if (a === 'punch' || a === 'bash' || a === 'ram' || a === 'tackle') {
        playNote(160, 0, 0.06, 'square', 0.18);
        playNote(110, 0.04, 0.12, 'sawtooth', 0.20);
        playNote(65, 0.09, 0.14, 'triangle', 0.16);
        return;
      }
      if (a === 'slash' || a === 'claw') {
        playNote(920, 0, 0.05, 'sawtooth', 0.11);
        playNote(620, 0.04, 0.06, 'sawtooth', 0.12);
        playNote(380, 0.08, 0.09, 'square', 0.10);
        return;
      }

      switch (e) {
        case 'fire':
          playNote(220, 0, 0.09, 'sawtooth', 0.13);
          playNote(310, 0.06, 0.14, 'sawtooth', 0.15);
          playNote(180, 0.14, 0.18, 'square', 0.10);
          break;
        case 'water':
          playNote(340, 0, 0.07, 'sine', 0.13);
          playNote(480, 0.06, 0.09, 'sine', 0.14);
          playNote(290, 0.13, 0.14, 'triangle', 0.12);
          break;
        case 'grass':
        case 'bug':
          playNote(540, 0, 0.06, 'triangle', 0.12);
          playNote(680, 0.06, 0.07, 'triangle', 0.12);
          playNote(460, 0.12, 0.12, 'sine', 0.11);
          break;
        case 'electric':
          playNote(880, 0, 0.04, 'square', 0.12);
          playNote(1180, 0.04, 0.05, 'sawtooth', 0.13);
          playNote(520, 0.09, 0.08, 'square', 0.12);
          playNote(980, 0.14, 0.09, 'sawtooth', 0.11);
          break;
        case 'ice':
          playNote(1100, 0, 0.06, 'sine', 0.12);
          playNote(1320, 0.05, 0.08, 'triangle', 0.12);
          playNote(880, 0.11, 0.12, 'sine', 0.11);
          break;
        case 'fighting':
          playNote(180, 0, 0.06, 'square', 0.18);
          playNote(120, 0.06, 0.10, 'sawtooth', 0.19);
          playNote(80, 0.12, 0.14, 'triangle', 0.16);
          break;
        case 'poison':
          playNote(260, 0, 0.09, 'sawtooth', 0.11);
          playNote(235, 0.08, 0.11, 'sine', 0.12);
          playNote(190, 0.16, 0.14, 'sawtooth', 0.10);
          break;
        case 'ground':
        case 'rock':
          playNote(130, 0, 0.12, 'sawtooth', 0.18);
          playNote(95, 0.08, 0.16, 'square', 0.16);
          playNote(70, 0.16, 0.18, 'triangle', 0.15);
          break;
        case 'flying':
          playNote(600, 0, 0.06, 'sine', 0.11);
          playNote(900, 0.05, 0.08, 'triangle', 0.11);
          playNote(420, 0.11, 0.12, 'sine', 0.10);
          break;
        case 'psychic':
          playNote(440, 0, 0.08, 'sine', 0.12);
          playNote(660, 0.07, 0.09, 'sine', 0.13);
          playNote(880, 0.14, 0.14, 'triangle', 0.12);
          break;
        case 'ghost':
        case 'dark':
          playNote(310, 0, 0.10, 'triangle', 0.13);
          playNote(230, 0.09, 0.12, 'sawtooth', 0.12);
          playNote(150, 0.18, 0.18, 'sine', 0.11);
          break;
        case 'dragon':
          playNote(240, 0, 0.10, 'sawtooth', 0.16);
          playNote(360, 0.08, 0.12, 'square', 0.14);
          playNote(180, 0.16, 0.22, 'sawtooth', 0.15);
          break;
        case 'steel':
          playNote(740, 0, 0.05, 'square', 0.13);
          playNote(1080, 0.04, 0.09, 'triangle', 0.14);
          playNote(520, 0.11, 0.12, 'square', 0.11);
          break;
        case 'fairy':
          playNote(784, 0, 0.08, 'sine', 0.11);
          playNote(988, 0.06, 0.09, 'sine', 0.12);
          playNote(1318, 0.12, 0.16, 'triangle', 0.13);
          break;
        default:
          this.skillCast();
      }
    },
    faint() {
      this.stopLowHp();
      playNote(440, 0, 0.12, 'sawtooth', 0.12);
      playNote(330, 0.12, 0.14, 'sawtooth', 0.12);
      playNote(220, 0.26, 0.20, 'triangle', 0.13);
      playNote(140, 0.44, 0.30, 'sine', 0.11);
    },
    startLowHp() {
      if (lowHpInterval || muted) return;
      lowHpInterval = setInterval(() => {
        if (muted) return;
        playNote(680, 0, 0.10, 'sine', 0.07);
        playNote(520, 0.14, 0.10, 'sine', 0.07);
      }, 1500);
    },
    stopLowHp() {
      if (lowHpInterval) {
        clearInterval(lowHpInterval);
        lowHpInterval = null;
      }
    }
  };
})();
