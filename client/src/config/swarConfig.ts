/**
 * SWAR Central Configuration & Tunables
 * Contains all master parameters for:
 * - Brand design tokens & palette (light, dark, CSS variables)
 * - Web Audio API (frequencies, drone LFO, analyser fftSize, mood roots)
 * - 3D Turntable Scene (Three.js materials, lights, 64 radial bars, tonearm, sprites)
 * - GSAP ScrollTrigger horizontal slide journey & snap timings
 * - Custom magnetic cursor & particle physics
 */

export const SWAR_CONFIG = {
  // Master switches & debug
  enabled: true,
  debug: false,
  maxDpr: 2, // Cap device pixel ratio for performance (prevents GPU thermal throttling)

  // Brand Palette (Analog Music Studio: Studio Black, Warm Charcoal, Warm Ivory, Antique Brass, Deep Burgundy)
  colors: {
    blue: '#B18A50',
    ice: '#F0EADF',
    marigold: '#B18A50',
    brass: '#B18A50',
    burgundy: '#713D48',
    ivory: '#F0EADF',
    mutedGrey: '#8C8981',
    
    // Light mode tokens (Warm Ivory Paper)
    light: {
      bg: '#F0EADF',
      bg2: '#E6DFD1',
      bgCard: '#F7F3EB',
      bgSurface: '#EBE3D5',
      text: '#171614',
      textMuted: '#66635B',
      border: 'rgba(23, 22, 20, 0.13)',
      marigold: '#9A743B',
      marigoldHover: '#B18A50',
      blue: '#9A743B',
      ice: '#171614',
      recordLabel: '#713D48',
      vinylBody: '#171614'
    },

    // Dark mode tokens (Studio Black & Warm Charcoal)
    dark: {
      bg: '#171614',
      bg2: '#1E1C19',
      bgCard: '#292723',
      bgSurface: '#32302B',
      text: '#F0EADF',
      textMuted: '#8C8981',
      border: 'rgba(240, 234, 223, 0.11)',
      marigold: '#B18A50',
      marigoldHover: '#C49D62',
      blue: '#B18A50',
      ice: '#F0EADF',
      recordLabel: '#713D48',
      vinylBody: '#12110F'
    }
  },

  // Typography
  fonts: {
    heading: '"Fraunces", Georgia, serif',
    body: '"Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    devanagari: '"Tiro Devanagari Hindi", serif',
    mono: '"Space Mono", monospace'
  },

  // Audio Engine Constants (Web Audio API)
  audio: {
    // Master analyser
    fftSize: 128, // 128 FFT yields 64 discrete frequency bins
    smoothingTimeConstant: 0.82,
    minDecibels: -90,
    maxDecibels: -10,

    // Ambient Drone (4-oscillator sawtooth through LFO-modulated lowpass filter)
    drone: {
      defaultRootFreq: 73.42, // D2 fundamental
      harmonics: [1, 1.5, 2, 3], // Root, fifth, octave, twelfth (perfect harmonic drone)
      lfoFreq: 0.15, // Slow breathing LFO modulation in Hz
      lfoMinCutoff: 180, // Hz
      lfoMaxCutoff: 650, // Hz
      resonance: 4.5, // Q factor for warm Indian classical resonance
      gain: 0.22
    },

    // Triangle Pluck (Fast attack, ~1.2s exponential decay)
    pluck: {
      attackTime: 0.008,
      decayTime: 1.25,
      gain: 0.42
    },

    // Swara Frequencies (Standard Middle Octave D-scale tuning)
    swaras: [
      { id: 'sa', name: 'Sa', hindi: 'सा', key: 'A', note: 'D3', freq: 146.83, discipline: 'Singers and vocalists', roleFilter: 'Singer & Vocalist' },
      { id: 're', name: 'Re', hindi: 'रे', key: 'S', note: 'E3', freq: 164.81, discipline: 'Violinists and strings', roleFilter: 'Violinist' },
      { id: 'ga', name: 'Ga', hindi: 'ग', key: 'D', note: 'F#3', freq: 185.00, discipline: 'Tabla and percussion', roleFilter: 'Drummer & Percussionist' },
      { id: 'ma', name: 'Ma', hindi: 'म', key: 'F', note: 'G3', freq: 196.00, discipline: 'Guitarists and bass', roleFilter: 'Guitarist' },
      { id: 'pa', name: 'Pa', hindi: 'प', key: 'G', note: 'A3', freq: 220.00, discipline: 'Lyricists and poets', roleFilter: 'Lyricist' },
      { id: 'dha', name: 'Dha', hindi: 'ध', key: 'H', note: 'B3', freq: 246.94, discipline: 'Music producers', roleFilter: 'Music Producer' }
    ],

    // Mood Tunings (Retunes drone root, recolors turntable, plays root note)
    moods: [
      {
        id: 'morning',
        name: 'Morning raga',
        desc: 'Raag Bhairav / Bilawal',
        rootFreq: 73.42, // D2
        labelColor: '#B18A50',
        lightColor: '#C49D62',
        turntableAccent: '#B18A50'
      },
      {
        id: 'midnight',
        name: 'Midnight',
        desc: 'Raag Darbari / Malkauns',
        rootFreq: 65.41, // C2
        labelColor: '#713D48',
        lightColor: '#8C8981',
        turntableAccent: '#B18A50'
      },
      {
        id: 'monsoon',
        name: 'Monsoon',
        desc: 'Raag Megh / Malhar',
        rootFreq: 82.41, // E2
        labelColor: '#292723',
        lightColor: '#F0EADF',
        turntableAccent: '#B18A50'
      },
      {
        id: 'festival',
        name: 'Festival',
        desc: 'Kafi / Desh / Dhun',
        rootFreq: 87.31, // F2
        labelColor: '#713D48',
        lightColor: '#B18A50',
        turntableAccent: '#B18A50'
      }
    ]
  },

  // 3D Turntable Scene Constants (Three.js r187 PBR)
  turntable: {
    // Vinyl Geometry
    vinylRadius: 2.2,
    vinylHeight: 0.08,
    labelRadius: 0.85,
    grooveCount: 6,
    rotationSpeed: 0.38, // Radians per second (~33.3 RPM)

    // 64 Radial Equalizer Bars
    barCount: 64,
    barInnerRadius: 2.35,
    barMaxHeight: 1.15,
    barWidth: 0.05,
    barDepth: 0.04,
    idleWaveSpeed: 2.2,
    idleWaveHeight: 0.12,

    // Tonearm
    tonearmRestAngle: 0.42, // Radians (~24 deg off record)
    tonearmPlayAngle: 0.02, // Radians (~1 deg on outer groove)
    tonearmTransitionDuration: 0.8, // Seconds

    // Floating Note Particles (♪ ♫ ♩ ♬)
    noteCount: 16,
    noteSymbols: ['♪', '♫', '♩', '♬'],
    noteRiseSpeed: 0.018,
    noteSwayAmplitude: 0.14,

    // Marigold Ambient Dust Field
    dustCount: 75,
    dustRadius: 6.0,
    dustDriftSpeed: 0.003,

    // Camera & Transform
    cameraFov: 40,
    cameraPosition: [0, 1.7, 7.5] as [number, number, number],
    tiltMaxAngle: 0.12, // Radians of mouse tilt
    springDamping: 0.05,

    // Slide Drift across the 7 horizontal slides
    // Slide 1 (Home): centered on right half with >40px clear margin from text, whole tonearm in viewport
    // Slides 2-7: strictly 0 opacity (Three.js render loop halted, no grey ghost record)
    slideDrift: [
      { x: 2.15, y: 0.12, z: 0.0, scale: 0.98, opacity: 1.0 },   // Slide 1: Home
      { x: 2.15, y: 0.12, z: 0.0, scale: 0.98, opacity: 0.0 },   // Slide 2: Moves
      { x: 2.15, y: 0.12, z: 0.0, scale: 0.98, opacity: 0.0 },   // Slide 3: Discover
      { x: 2.15, y: 0.12, z: 0.0, scale: 0.98, opacity: 0.0 },   // Slide 4: Artists
      { x: 2.15, y: 0.12, z: 0.0, scale: 0.98, opacity: 0.0 },   // Slide 5: Studio
      { x: 2.15, y: 0.12, z: 0.0, scale: 0.98, opacity: 0.0 },   // Slide 6: The Stage
      { x: 2.15, y: 0.12, z: 0.0, scale: 0.98, opacity: 0.0 }    // Slide 7: Join
    ]
  },

  // Horizontal Journey (GSAP ScrollTrigger Pinned Horizontal Carousel)
  journey: {
    slideCount: 7,
    slideNames: ['home', 'moves', 'discover', 'artists', 'studio', 'stage', 'join'],
    snapTiming: {
      minDuration: 0.3,
      maxDuration: 0.9,
      ease: 'power2.inOut'
    },
    staggerEntrance: {
      y: 36,
      opacity: 0,
      duration: 0.55,
      stagger: 0.06,
      ease: 'power2.out'
    }
  },

  // Custom Cursor
  cursor: {
    dotSize: 8,
    ringSize: 36,
    hoverScale: 1.75,
    spring: {
      stiffness: 420,
      damping: 26,
      mass: 0.2
    }
  },

  // 3D Card Tilt on Hover
  tiltCard: {
    maxTiltDeg: 7,
    glareOpacity: 0.16,
    perspective: 1000
  }
};

/**
 * Check if user prefers reduced motion.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
