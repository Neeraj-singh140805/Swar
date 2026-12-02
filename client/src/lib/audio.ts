// Web Audio API Synthesizer & Audio Engine for SWAR
// Generates realistic musical acoustic & electronic soundscapes on demand

class SwarAudioEngine {
  private ctx: AudioContext | null = null;
  private currentSourceNodes: { stop: () => void }[] = [];
  private isPlaying = false;
  private currentTrackId: string | null = null;
  private progressInterval: any = null;
  private progressCallback: ((currentTime: number, duration: number) => void) | null = null;
  private endCallback: (() => void) | null = null;
  private duration = 30; // standard 30s preview duration
  private currentTime = 0;

  private initContext() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public play(
    trackId: string,
    audioKey = 'acoustic_guitar_fingerstyle',
    onProgress?: (time: number, dur: number) => void,
    onEnded?: () => void
  ) {
    this.stop();
    this.initContext();
    if (!this.ctx) return;

    this.currentTrackId = trackId;
    this.isPlaying = true;
    this.currentTime = 0;
    this.progressCallback = onProgress || null;
    this.endCallback = onEnded || null;

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.35, now);
    masterGain.connect(ctx.destination);

    // Build musical arrangement based on audioKey
    this.synthesizeArchetype(audioKey, ctx, masterGain, now);

    // Track simulated progress
    this.progressInterval = setInterval(() => {
      this.currentTime += 0.5;
      if (this.progressCallback) {
        this.progressCallback(this.currentTime, this.duration);
      }
      if (this.currentTime >= this.duration) {
        this.stop();
        if (this.endCallback) this.endCallback();
      }
    }, 500);
  }

  public stop() {
    if (this.progressInterval) {
      clearInterval(this.progressInterval);
      this.progressInterval = null;
    }
    this.currentSourceNodes.forEach(node => {
      try {
        node.stop();
      } catch (e) {
        // node might already be stopped
      }
    });
    this.currentSourceNodes = [];
    this.isPlaying = false;
    this.currentTrackId = null;
    this.currentTime = 0;
    if (this.endCallback) {
      this.endCallback();
      this.endCallback = null;
    }
  }

  public getStatus() {
    return {
      isPlaying: this.isPlaying,
      currentTrackId: this.currentTrackId,
      currentTime: this.currentTime,
      duration: this.duration
    };
  }

  private synthesizeArchetype(key: string, ctx: AudioContext, destination: GainNode, startTime: number) {
    if (key.includes('raag') || key.includes('classical') || key.includes('sufi')) {
      // Indian Classical Raga Yaman / Sufi Alaap: Drone + Flute/Vocal Lead
      this.playTanpuraDrone(ctx, destination, startTime, 146.83); // D3 fundamental
      const notes = [220, 246.94, 277.18, 329.63, 370.0, 440, 493.88]; // D E F# A B C#
      this.playMelodicSequence(ctx, destination, startTime, notes, 'sine', 1.8);
    } else if (key.includes('synth') || key.includes('electronic')) {
      // Lush Prophet Analog Chords + Chill Arp
      const chords = [
        [130.81, 164.81, 196.0, 246.94], // Cmaj7
        [110.0, 130.81, 164.81, 196.0],  // Am7
        [146.83, 174.61, 220.0, 261.63], // Dm7
        [98.0, 123.47, 146.83, 196.0]    // G7
      ];
      this.playSynthPad(ctx, destination, startTime, chords);
    } else if (key.includes('piano') || key.includes('nocturne')) {
      // Felt Piano Nocturne in D Minor
      const pianoNotes = [146.83, 220.0, 261.63, 329.63, 349.23, 440.0];
      this.playPianoArpeggio(ctx, destination, startTime, pianoNotes);
    } else if (key.includes('tabla') || key.includes('percussion')) {
      // Dynamic Tabla & Kit Rhythm
      this.playTablaGroove(ctx, destination, startTime);
    } else if (key.includes('violin') || key.includes('strings')) {
      // Lush Bowed Neoclassical Violin Swells
      const violinNotes = [293.66, 329.63, 369.99, 440.0, 587.33];
      this.playViolinEnsemble(ctx, destination, startTime, violinNotes);
    } else if (key.includes('bass') || key.includes('funk')) {
      // Funky Slap Bass + Groove
      const bassNotes = [73.42, 82.41, 98.0, 110.0, 146.83];
      this.playBassGroove(ctx, destination, startTime, bassNotes);
    } else {
      // Acoustic Guitar Fingerstyle (DADGAD tunings)
      const guitarNotes = [146.83, 220.0, 293.66, 329.63, 440.0, 587.33];
      this.playAcousticFingerstyle(ctx, destination, startTime, guitarNotes);
    }
  }

  // Tanpura drone with rich harmonics
  private playTanpuraDrone(ctx: AudioContext, dest: GainNode, start: number, baseFreq: number) {
    [baseFreq, baseFreq * 1.5, baseFreq * 2, baseFreq * 3].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      
      // subtle detune for authentic shimmer
      osc.detune.setValueAtTime((idx - 1.5) * 6, start);

      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.08 / (idx + 1), start + 2);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      this.currentSourceNodes.push(osc);
    });
  }

  // Melodic flute / vocal phrasing with vibrato
  private playMelodicSequence(ctx: AudioContext, dest: GainNode, start: number, notes: number[], type: OscillatorType, noteDuration: number) {
    let t = start + 0.5;
    for (let i = 0; i < 20; i++) {
      const freq = notes[i % notes.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);

      // Add vocal vibrato
      const vibrato = ctx.createOscillator();
      const vibratoGain = ctx.createGain();
      vibrato.frequency.setValueAtTime(5.5, t); // 5.5 Hz vibrato
      vibratoGain.gain.setValueAtTime(4.0, t);
      vibrato.connect(osc.frequency);
      vibrato.start(t);
      this.currentSourceNodes.push(vibrato);

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.001, t + noteDuration);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(t);
      osc.stop(t + noteDuration);
      this.currentSourceNodes.push(osc);

      t += noteDuration * 0.85;
    }
  }

  // Warm synth pads
  private playSynthPad(ctx: AudioContext, dest: GainNode, start: number, chords: number[][]) {
    let t = start;
    chords.forEach((chord) => {
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.detune.setValueAtTime((idx - 1) * 8, t);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, t);
        filter.frequency.exponentialRampToValueAtTime(2200, t + 2);
        filter.frequency.exponentialRampToValueAtTime(700, t + 5);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.05, t + 1.2);
        gain.gain.linearRampToValueAtTime(0.001, t + 5);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);

        osc.start(t);
        osc.stop(t + 5);
        this.currentSourceNodes.push(osc);
      });
      t += 4.5;
    });
  }

  // Felt piano arpeggios
  private playPianoArpeggio(ctx: AudioContext, dest: GainNode, start: number, notes: number[]) {
    let t = start + 0.2;
    for (let cycle = 0; cycle < 8; cycle++) {
      notes.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.8);

        osc.connect(gain);
        gain.connect(dest);

        osc.start(t);
        osc.stop(t + 1.8);
        this.currentSourceNodes.push(osc);

        t += 0.38;
      });
    }
  }

  // Acoustic guitar plucks
  private playAcousticFingerstyle(ctx: AudioContext, dest: GainNode, start: number, notes: number[]) {
    let t = start + 0.1;
    for (let cycle = 0; cycle < 6; cycle++) {
      const pattern = [0, 2, 4, 1, 3, 5, 2, 4];
      pattern.forEach((idx) => {
        const freq = notes[idx % notes.length];
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(freq * 1.8, t);
        filter.Q.setValueAtTime(2.0, t);

        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.4);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);

        osc.start(t);
        osc.stop(t + 1.4);
        this.currentSourceNodes.push(osc);

        t += 0.28;
      });
    }
  }

  // Violin ensemble
  private playViolinEnsemble(ctx: AudioContext, dest: GainNode, start: number, notes: number[]) {
    let t = start + 0.3;
    notes.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 1.5);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 4.5);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(t);
      osc.stop(t + 4.5);
      this.currentSourceNodes.push(osc);
      t += 2.0;
    });
  }

  // Tabla groove
  private playTablaGroove(ctx: AudioContext, dest: GainNode, start: number) {
    let t = start + 0.2;
    for (let beat = 0; beat < 24; beat++) {
      const isGe = beat % 4 === 0;
      const freq = isGe ? 90 : 280;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isGe ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      if (isGe) {
        osc.frequency.exponentialRampToValueAtTime(60, t + 0.2); // pitch bend down like bayan
      }

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(isGe ? 0.25 : 0.14, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(t);
      osc.stop(t + 0.25);
      this.currentSourceNodes.push(osc);

      t += 0.35;
    }
  }

  // Bass groove
  private playBassGroove(ctx: AudioContext, dest: GainNode, start: number, notes: number[]) {
    let t = start + 0.2;
    for (let i = 0; i < 16; i++) {
      const freq = notes[i % notes.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(t);
      osc.stop(t + 0.4);
      this.currentSourceNodes.push(osc);
      t += 0.45;
    }
  }
}

export const swarAudio = new SwarAudioEngine();
