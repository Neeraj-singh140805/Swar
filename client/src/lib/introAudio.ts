export type IntroAudioState = {
  isPlaying: boolean;
  error: string | null;
};

type Listener = (state: IntroAudioState) => void;

const TARGET_VOLUME = 0.55;
const FADE_IN_DURATION_MS = 900;
const FADE_OUT_DURATION_MS = 320;
const FADE_STEP_INTERVAL_MS = 30;
const INITIAL_FADE_VOLUME = 0.01;

/**
 * Singleton controller for SWAR's background theme audio (`/audio/swar-intro.mp3`).
 * Pre-buffers the theme track and starts playback cleanly from user entry
 * with a smooth analog fade-in, deduplication across re-renders, and fade-out.
 */
class SwarIntroAudioController {
  private audio: HTMLAudioElement | null = null;
  private isPlayingState = false;
  private errorState: string | null = null;
  private stoppedManually = false;
  private listeners = new Set<Listener>();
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
      error: this.errorState
    };
  }

  /**
   * Warm up network buffering while the Sound Welcome Screen is displayed,
   * so clicking "ENTER SWAR" begins playback instantaneously.
   */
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

  public start(force = false): Promise<boolean> {
    if (this.stoppedManually && !force) return Promise.resolve(false);

    const audio = this.ensureAudio();
    if (!audio) return Promise.resolve(false);

    if (this.isPlayingState && !audio.paused) return Promise.resolve(true);
    if (this.startInFlight) return this.startInFlight;

    this.clearFadeTimer();
    this.stoppedManually = false;
    this.errorState = null;
    audio.muted = false;
    audio.volume = INITIAL_FADE_VOLUME;

    // Call audio.play() synchronously inside the user-interaction call stack
    let playPromise: Promise<void>;
    try {
      playPromise = audio.play();
    } catch (err: any) {
      if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') {
        this.errorState = err?.message || 'Unable to play background theme audio.';
        this.emit();
      }
      return Promise.resolve(false);
    }

    this.startInFlight = Promise.resolve(playPromise)
      .then(() => {
        if (this.stoppedManually) {
          audio.pause();
          audio.currentTime = 0;
          return false;
        }
        this.isPlayingState = true;
        this.fadeVolume(audio, INITIAL_FADE_VOLUME, TARGET_VOLUME, FADE_IN_DURATION_MS);
        this.emit();
        return true;
      })
      .catch((err: any) => {
        this.isPlayingState = false;
        if (err?.name !== 'NotAllowedError' && err?.name !== 'AbortError') {
          this.errorState = err?.message || 'Unable to play background theme audio.';
          this.emit();
        }
        return false;
      })
      .finally(() => {
        this.startInFlight = null;
      });

    return this.startInFlight;
  }

  public stop(fadeOut = true) {
    this.stoppedManually = true;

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
