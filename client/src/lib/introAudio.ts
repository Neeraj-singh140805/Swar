export type IntroAudioState = {
  isPlaying: boolean;
  blockedByAutoplay: boolean;
  error: string | null;
};

type Listener = (state: IntroAudioState) => void;

const TARGET_VOLUME = 0.55;
const FADE_IN_DURATION_MS = 900;
const FADE_OUT_DURATION_MS = 320;
const FADE_STEP_INTERVAL_MS = 30;
const INITIAL_FADE_VOLUME = 0.01;
const GESTURE_UNLOCK_EVENTS = [
  'click',
  'pointerdown',
  'touchstart',
  'touchend',
  'keydown',
  'scroll'
] as const;

/**
 * Singleton controller for SWAR's background theme audio (`/audio/swar-intro.mp3`).
 * Attempts immediate unmuted playback with a smooth fade-in and falls back silently
 * to first-interaction recovery if the browser throws `NotAllowedError`.
 */
class SwarIntroAudioController {
  private audio: HTMLAudioElement | null = null;
  private isPlayingState = false;
  private blockedByAutoplayState = false;
  private errorState: string | null = null;
  private stoppedManually = false;
  private listeners = new Set<Listener>();
  private unlockHandler: ((event: Event) => void) | null = null;
  private unlockInFlight = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private startInFlight: Promise<boolean> | null = null;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio('/audio/swar-intro.mp3');
      el.preload = 'auto';
      el.volume = INITIAL_FADE_VOLUME;
      (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;

      el.addEventListener('ended', () => {
        this.clearFadeTimer();
        this.isPlayingState = false;
        this.blockedByAutoplayState = false;
        this.unbindGestureUnlock();
        this.emit();
      });

      el.addEventListener('pause', () => {
        if (!this.fadeTimer) {
          this.isPlayingState = false;
          this.emit();
        }
      });

      el.addEventListener('error', () => {
        this.clearFadeTimer();
        this.isPlayingState = false;
        this.errorState = 'Failed to load SWAR theme audio.';
        this.unbindGestureUnlock();
        this.emit();
      });

      this.audio = el;
    }
    return this.audio;
  }

  private clearFadeTimer() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  private fadeVolume(
    audio: HTMLAudioElement,
    fromVolume: number,
    toVolume: number,
    durationMs: number,
    onDone?: () => void
  ) {
    this.clearFadeTimer();
    const totalSteps = Math.max(1, Math.round(durationMs / FADE_STEP_INTERVAL_MS));
    let step = 0;
    audio.volume = Math.min(1, Math.max(0, fromVolume));

    this.fadeTimer = setInterval(() => {
      step += 1;
      const progress = Math.min(1, step / totalSteps);
      // Ease-out quadratic curve for a natural analog console swell
      const eased = 1 - (1 - progress) * (1 - progress);
      audio.volume = Math.min(1, Math.max(0, fromVolume + (toVolume - fromVolume) * eased));

      if (step >= totalSteps) {
        this.clearFadeTimer();
        audio.volume = Math.min(1, Math.max(0, toVolume));
        onDone?.();
      }
    }, FADE_STEP_INTERVAL_MS);
  }

  private emit() {
    const state = this.getState();
    this.listeners.forEach((cb) => cb(state));
  }

  public getState(): IntroAudioState {
    return {
      isPlaying: this.isPlayingState,
      blockedByAutoplay: this.blockedByAutoplayState,
      error: this.errorState
    };
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private bindGestureUnlock() {
    if (this.unlockHandler || typeof window === 'undefined') return;

    const unlock = (event: Event) => {
      if (this.stoppedManually) {
        this.unbindGestureUnlock();
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('[data-swar-sound-toggle="true"]')) {
        // Explicit header audio toggle should immediately switch to radio rather than racing intro audio
        this.stoppedManually = true;
        this.blockedByAutoplayState = false;
        this.unbindGestureUnlock();
        this.emit();
        return;
      }

      if (this.isPlayingState || this.unlockInFlight) return;
      const audio = this.ensureAudio();
      if (!audio) return;

      this.unlockInFlight = true;
      audio.muted = false;
      audio.volume = INITIAL_FADE_VOLUME;

      try {
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              this.unlockInFlight = false;
              if (this.stoppedManually) {
                audio.pause();
                audio.currentTime = 0;
                return;
              }
              this.isPlayingState = true;
              this.blockedByAutoplayState = false;
              this.errorState = null;
              this.unbindGestureUnlock();
              this.fadeVolume(audio, INITIAL_FADE_VOLUME, TARGET_VOLUME, FADE_IN_DURATION_MS);
              this.emit();
            })
            .catch((err: any) => {
              this.unlockInFlight = false;
              if (err?.name === 'NotAllowedError') {
                // Keep listeners active if this event (e.g., scroll/touchstart) wasn't trusted for audio activation
                return;
              }
              if (err?.name !== 'AbortError') {
                this.errorState = err?.message || 'Unable to start background theme audio.';
                this.unbindGestureUnlock();
                this.emit();
              }
            });
        } else {
          this.unlockInFlight = false;
        }
      } catch (err: any) {
        this.unlockInFlight = false;
        if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') {
          this.errorState = err?.message || 'Unable to start background theme audio.';
          this.unbindGestureUnlock();
          this.emit();
        }
      }
    };

    this.unlockHandler = unlock;
    for (const evt of GESTURE_UNLOCK_EVENTS) {
      window.addEventListener(evt, unlock, { capture: true, passive: true });
    }
  }

  private unbindGestureUnlock() {
    if (!this.unlockHandler || typeof window === 'undefined') return;
    for (const evt of GESTURE_UNLOCK_EVENTS) {
      window.removeEventListener(evt, this.unlockHandler, { capture: true });
    }
    this.unlockHandler = null;
  }

  public async start(force = false): Promise<boolean> {
    if (this.stoppedManually && !force) return false;

    const audio = this.ensureAudio();
    if (!audio) return false;

    if (this.isPlayingState && !audio.paused) return true;
    if (this.startInFlight) return this.startInFlight;

    this.clearFadeTimer();
    this.stoppedManually = false;
    this.errorState = null;
    audio.muted = false;
    audio.volume = INITIAL_FADE_VOLUME;

    this.startInFlight = (async () => {
      try {
        await audio.play();
        if (this.stoppedManually) {
          audio.pause();
          audio.currentTime = 0;
          return false;
        }
        this.isPlayingState = true;
        this.blockedByAutoplayState = false;
        this.unbindGestureUnlock();
        this.fadeVolume(audio, INITIAL_FADE_VOLUME, TARGET_VOLUME, FADE_IN_DURATION_MS);
        this.emit();
        return true;
      } catch (err: any) {
        if (err?.name === 'NotAllowedError') {
          this.isPlayingState = false;
          this.blockedByAutoplayState = true;
          this.bindGestureUnlock();
          this.emit();
        } else if (err?.name !== 'AbortError') {
          this.isPlayingState = false;
          this.errorState = err?.message || 'Unable to play background theme audio.';
          this.emit();
        }
        return false;
      } finally {
        this.startInFlight = null;
      }
    })();

    return this.startInFlight;
  }

  public stop(fadeOut = true) {
    this.stoppedManually = true;
    this.blockedByAutoplayState = false;
    this.unbindGestureUnlock();

    const audio = this.audio;
    if (!audio) {
      this.isPlayingState = false;
      this.emit();
      return;
    }

    this.clearFadeTimer();

    if (!fadeOut || audio.paused) {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = TARGET_VOLUME;
      this.isPlayingState = false;
      this.emit();
      return;
    }

    const startVol = audio.volume;
    this.fadeVolume(audio, startVol, 0, FADE_OUT_DURATION_MS, () => {
      audio.pause();
      audio.currentTime = 0;
      audio.volume = TARGET_VOLUME;
      this.isPlayingState = false;
      this.emit();
    });
  }
}

export const swarIntroAudio = new SwarIntroAudioController();
