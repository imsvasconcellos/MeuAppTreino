/**
 * Offline Web Audio API synthesizer + vibration alerts for training timers.
 * Gracefully degrades in headless/test environments without throwing.
 */

type AudioContextConstructor = typeof AudioContext;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx: AudioContextConstructor | undefined =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    return new AudioCtx();
  } catch {
    return null;
  }
}

export function triggerVibration(pattern: number | number[] = [200, 100, 200]): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore vibration errors on unsupported devices/browsers
  }
}

function playToneSequence(
  notes: Array<{ freq: number; durationMs: number; delayMs: number; type?: OscillatorType }>
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    let maxEnd = 0;

    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = note.type ?? 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.delayMs / 1000);

      const startTime = now + note.delayMs / 1000;
      const endTime = startTime + note.durationMs / 1000;
      if (endTime > maxEnd) maxEnd = endTime;

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.28, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, endTime);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(endTime + 0.02);
    }

    setTimeout(() => {
      try {
        void ctx.close();
      } catch {
        // Ignore close errors
      }
    }, Math.ceil((maxEnd - now) * 1000) + 150);
  } catch {
    try {
      void ctx.close();
    } catch {
      // Ignore
    }
  }
}

/**
 * Plays a triple ascending chime and vibrates when the Neural Rest Timer hits 00:00.
 */
export function playTimerFinishBeep(): void {
  triggerVibration([200, 100, 200, 100, 300]);
  playToneSequence([
    { freq: 587.33, durationMs: 140, delayMs: 0, type: 'triangle' }, // D5
    { freq: 783.99, durationMs: 140, delayMs: 170, type: 'triangle' }, // G5
    { freq: 1046.5, durationMs: 280, delayMs: 340, type: 'triangle' }, // C6
  ]);
}

/**
 * Plays distinct high-energy cues for Bike Sprint transitions ('work' vs 'rest').
 */
export function playSprintTransitionBeep(phase: 'work' | 'rest' | 'finish' = 'work'): void {
  if (phase === 'work') {
    triggerVibration([250, 80, 250]);
    playToneSequence([
      { freq: 880, durationMs: 120, delayMs: 0, type: 'sawtooth' }, // A5
      { freq: 1174.66, durationMs: 260, delayMs: 140, type: 'sawtooth' }, // D6
    ]);
  } else if (phase === 'rest') {
    triggerVibration([180, 100, 180]);
    playToneSequence([
      { freq: 783.99, durationMs: 140, delayMs: 0, type: 'sine' }, // G5
      { freq: 523.25, durationMs: 240, delayMs: 160, type: 'sine' }, // C5
    ]);
  } else {
    triggerVibration([200, 100, 200, 100, 400]);
    playToneSequence([
      { freq: 523.25, durationMs: 120, delayMs: 0, type: 'triangle' },
      { freq: 659.25, durationMs: 120, delayMs: 140, type: 'triangle' },
      { freq: 783.99, durationMs: 120, delayMs: 280, type: 'triangle' },
      { freq: 1046.5, durationMs: 320, delayMs: 420, type: 'triangle' },
    ]);
  }
}

/**
 * Formats seconds into MM:SS string (e.g. 180 -> "03:00").
 */
export function formatSecondsMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
