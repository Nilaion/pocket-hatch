// ============================================================
// WEB AUDIO API MELODY & SFX ENGINE (Zero external audio files needed)
// ============================================================
const SoundFX = (() => {
  let ctx = null;
  let muted = false;
  let lowHpInterval = null;

  function getCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function playNote(freq, startOffset, duration, type = 'triangle', gainVal = 0.14) {
    if (muted) return;
    const c = getCtx();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime + startOffset);
    gain.gain.setValueAtTime(0.001, c.currentTime + startOffset);
    gain.gain.exponentialRampToValueAtTime(gainVal, c.currentTime + startOffset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + startOffset + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + startOffset);
    osc.stop(c.currentTime + startOffset + duration + 0.02);
  }

  return {
    toggleMute() {
      muted = !muted;
      if (muted) this.stopLowHp();
      return muted;
    },
    isMuted() { return muted; },

    click() {
      playNote(580, 0, 0.06, 'sine', 0.08);
    },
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
