/**
 * Spoken confirmation via Web Speech Synthesis (TTS) + subtle Web Audio API micro-chimes.
 *
 * Follows Design Studio Media rules:
 * - Chimes are synthesized in code with Web Audio API, quiet and brief, unlocked only
 *   after a user gesture, and controllable via an explicit mute toggle.
 * - TTS returns a Promise so the caller can mute the VAD microphone during speech to
 *   prevent echo loops.
 */

let chimeAudioCtx = null;

function ensureChimeContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!chimeAudioCtx || chimeAudioCtx.state === 'closed') {
    chimeAudioCtx = new AudioCtx();
  }
  if (chimeAudioCtx.state === 'suspended') {
    chimeAudioCtx.resume().catch(() => {});
  }
  return chimeAudioCtx;
}

/**
 * Plays a very short, low-volume Web Audio tone.
 * @param {'confirm' | 'warn' | 'start'} kind
 */
export function playFeedbackChime(kind = 'confirm') {
  try {
    const ctx = ensureChimeContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    if (kind === 'warn') {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    } else if (kind === 'start') {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.08);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else {
      // Frequent confirmation event: extra quiet and brief
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(780, now + 0.07);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  } catch {
    // Ignore audio context restrictions
  }
}

export function cancelSpokenFeedback() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancellation errors
    }
  }
}

/**
 * Speaks a concise confirmation using the browser's speechSynthesis engine.
 * Always resolves (even on error or unsupported browsers) so VAD gating never stalls.
 *
 * @param {string} text
 * @param {{ locale?: string, rate?: number, onStart?: () => void, onEnd?: () => void }} [options]
 */
export function speakConfirmation(text, options = {}) {
  const { locale = 'es', rate = 1.05, onStart, onEnd } = options;

  if (!text || typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    onEnd?.();
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      onEnd?.();
      resolve();
    };

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale.startsWith('en') ? 'en-US' : 'es-ES';
      utterance.rate = rate;
      utterance.pitch = 1.0;

      // Safety timeout in case a browser speech engine never fires onend
      const timeoutMs = Math.min(12000, Math.max(2500, text.length * 95));
      const safetyTimer = window.setTimeout(finish, timeoutMs);

      utterance.onstart = () => {
        onStart?.();
      };
      utterance.onend = () => {
        window.clearTimeout(safetyTimer);
        finish();
      };
      utterance.onerror = () => {
        window.clearTimeout(safetyTimer);
        finish();
      };

      onStart?.();
      window.speechSynthesis.speak(utterance);
    } catch {
      finish();
    }
  });
}
