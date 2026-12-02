type IntroAudioState = {
  isPlaying: boolean;
  awaitingGesture: boolean;
};

type Listener = (state: IntroAudioState) => void;

class SwarIntroAudioController {
  private audio: HTMLAudioElement | null = null;
  private isPlayingState = false;
  private awaitingGestureState = false;
  private stoppedManually = false;
  private listeners = new Set<Listener>();
  private gestureBound = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;

  private ensureAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audio) {
      const el = new Audio('/audio/swar-intro.mp3');
      el.preload = 'auto';
      el.volume = 0.55;
      el.addEventListener('ended', () => {
        this.isPlayingState = false;
        this.awaitingGestureState = false;
        this.emit();
      });
      el.addEventListener('pause', () => {
        if (!this.fadeTimer) {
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

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private bindGestureUnlock() {
    if (this.gestureBound || typeof window === 'undefined') return;
    this.gestureBound = true;

    const unlock = () => {
      this.unbindGestureUnlock();
      if (!this.stoppedManually && !this.isPlayingState) {
        void this.start(true);
      }
    };

    window.addEventListener('pointerdown', unlock, { once: true, capture: true });
    window.addEventListener('keydown', unlock, { once: true, capture: true });
    window.addEventListener('touchstart', unlock, { once: true, capture: true });
  }

  private unbindGestureUnlock() {
    this.gestureBound = false;
  }

  public async start(force = false): Promise<boolean> {
    if (this.stoppedManually && !force) return false;
    if (this.isPlayingState) return true;

    const audio = this.ensureAudio();
    if (!audio) return false;

    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }

    this.stoppedManually = false;
    audio.volume = 0.55;

    try {
      await audio.play();
      this.isPlayingState = true;
      this.awaitingGestureState = false;
      this.unbindGestureUnlock();
      this.emit();
      return true;
    } catch (err: any) {
      if (err?.name === 'NotAllowedError') {
        this.awaitingGestureState = true;
        this.emit();
        this.bindGestureUnlock();
      }
      return false;
    }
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

    if (!fadeOut || audio.paused) {
      audio.pause();
      audio.currentTime = 0;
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
        audio.currentTime = 0;
        audio.volume = 0.55;
        this.isPlayingState = false;
        this.emit();
      }
    }, 35);
  }
}

export const swarIntroAudio = new SwarIntroAudioController();
