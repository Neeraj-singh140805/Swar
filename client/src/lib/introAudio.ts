type IntroAudioState = {
  isPlaying: boolean;
  awaitingGesture: boolean;
};

type Listener = (state: IntroAudioState) => void;

const GESTURE_UNLOCK_EVENTS = ['click', 'touchend', 'pointerup', 'keydown'] as const;

class SwarIntroAudioController {
  private audio: HTMLAudioElement | null = null;
  private isPlayingState = false;
  private awaitingGestureState = false;
  private stoppedManually = false;
  private listeners = new Set<Listener>();
  private unlockHandler: (() => void) | null = null;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private startInFlight: Promise<boolean> | null = null;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio('/audio/swar-intro.mp3');
      el.preload = 'auto';
      el.volume = 0.55;
      (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      el.addEventListener('ended', () => {
        this.isPlayingState = false;
        this.awaitingGestureState = false;
        this.unbindGestureUnlock();
        this.emit();
      });
      el.addEventListener('pause', () => {
        // Ignore pauses on muted pre-roll or active fade-out transitions
        if (!this.fadeTimer && !el.muted) {
          this.isPlayingState = false;
          this.emit();
        }
      });
      this.audio = el;
    }
    return this.audio;
  }

  private emit() {
    const state = this.getState();
    this.listeners.forEach((cb) => cb(state));
  }

  public getState(): IntroAudioState {
    return {
      isPlaying: this.isPlayingState,
      awaitingGesture: this.awaitingGestureState
    };
  }

  public preload() {
    const audio = this.ensureAudio();
    if (audio && audio.readyState === 0) {
      audio.load();
    }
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

    const unlock = () => {
      if (this.stoppedManually) {
        this.unbindGestureUnlock();
        return;
      }

      const audio = this.ensureAudio();
      if (!audio) return;

      // Perform unmute + play synchronously within the user-activation call stack
      audio.muted = false;
      audio.volume = 0.55;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.isPlayingState = true;
            this.awaitingGestureState = false;
            this.unbindGestureUnlock();
            this.emit();
          })
          .catch(() => {
            // Keep listeners attached until a browser-trusted activation event unlocks audio
            audio.muted = true;
          });
      }
    };

    this.unlockHandler = unlock;
    for (const evt of GESTURE_UNLOCK_EVENTS) {
      window.addEventListener(evt, unlock, { capture: true });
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

    if (this.isPlayingState && !audio.muted && !audio.paused) return true;
    if (this.startInFlight) return this.startInFlight;

    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    this.stoppedManually = false;
    audio.muted = false;
    audio.volume = 0.55;

    this.startInFlight = (async () => {
      try {
        await audio.play();
        if (this.stoppedManually) {
          audio.pause();
          audio.currentTime = 0;
          return false;
        }
        this.isPlayingState = true;
        this.awaitingGestureState = false;
        this.unbindGestureUnlock();
        this.emit();
        return true;
      } catch (err: any) {
        if (err?.name === 'NotAllowedError') {
          this.isPlayingState = false;
          this.awaitingGestureState = true;
          this.bindGestureUnlock();
          this.emit();

          // Warm up silent pre-roll when permitted so unmuting on first interaction is instantaneous
          try {
            audio.muted = true;
            await audio.play();
          } catch {
            audio.muted = false;
          }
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
    this.awaitingGestureState = false;
    this.unbindGestureUnlock();

    const audio = this.audio;
    if (!audio) {
      this.isPlayingState = false;
      this.emit();
      return;
    }

    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    if (!fadeOut || audio.paused || audio.muted) {
      audio.pause();
      audio.muted = false;
      audio.currentTime = 0;
      audio.volume = 0.55;
      this.isPlayingState = false;
      this.emit();
      return;
    }

    const startVol = audio.volume;
    let step = 0;
    const totalSteps = 8;
    this.fadeTimer = setInterval(() => {
      step += 1;
      const nextVol = Math.max(0, startVol * (1 - step / totalSteps));
      audio.volume = nextVol;
      if (step >= totalSteps) {
        if (this.fadeTimer) {
          clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        audio.pause();
        audio.muted = false;
        audio.currentTime = 0;
        audio.volume = 0.55;
        this.isPlayingState = false;
        this.emit();
      }
    }, 35);
  }
}

export const swarIntroAudio = new SwarIntroAudioController();
