/**
 * SWAR Central Motion & Visual Experience Configuration
 * Tune animation speeds, spring physics, cursor magnetism, and 3D rendering intensity from here.
 */

export const MOTION_CONFIG = {
  // Master switches & debug
  enabled: true,
  debug: false,
  maxDpr: 2, // Cap device pixel ratio for performance (prevents 3x battery drain on retina)

  // Global Timing Multipliers
  // Set to 0.5 for ultra-fast, 1.0 for default, 1.5 for cinematic slow motion
  speedMultiplier: 1.0,

  // Lenis Smooth Inertial Scroll Settings
  smoothScroll: {
    duration: 1.2,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // exponential out
    orientation: 'vertical' as const,
    gestureOrientation: 'vertical' as const,
    smoothWheel: true,
    wheelMultiplier: 1.0,
    touchMultiplier: 1.5
  },

  // Custom Magnetic Cursor Settings
  cursor: {
    dotSize: 8,
    ringSize: 38,
    hoverScale: 1.8,
    magneticRadius: 70, // Pixel proximity to snap toward target
    magneticStrength: 0.35, // Damped pull toward button/card center (0.0 to 1.0)
    springConfig: {
      stiffness: 450,
      damping: 28,
      mass: 0.2
    }
  },

  // Devanagari Preloader (3 Narrative Scenes + "स्वर" Draw & Curtain Reveal)
  preloader: {
    sceneDurationMs: 1450, // Each narrative scene (~1.45s)
    logoRevealMs: 1850, // Existing SWAR wordmark & SVG draw reveal
    drawDuration: 1.4, // Seconds to draw SVG stroke in Scene 4
    soundwaveStagger: 0.05,
    curtainRevealDuration: 0.8,
    minDisplayTimeMs: 1450 * 3 + 1850
  },

  // Page Transitions (Waveform wipe / fade)
  pageTransition: {
    duration: 0.45,
    ease: [0.22, 1, 0.36, 1] as [number, number, number, number]
  },

  // 3D Audio-Reactive Sculptures & Spheres
  three: {
    heroKnot: {
      ambientRotationSpeed: 0.003,
      interactiveRotationLerp: 0.05,
      audioReactivityIntensity: 1.4,
      particleCount: 160,
      wireframeSpeed: 0.006
    },
    setuOrb: {
      breathingFrequency: 1.8,
      audioWaveAmplitude: 0.12,
      particleCount: 75,
      thinkingRotationSpeed: 0.025
    }
  },

  // 3D Card Tilt & Specular Glare Settings
  tiltCard: {
    maxTiltDeg: 8, // Maximum tilt angle in degrees
    glareOpacity: 0.18,
    perspective: 1000,
    spring: {
      stiffness: 300,
      damping: 20
    }
  },

  // Framer Motion Spring Presets
  springs: {
    snappy: { type: 'spring', stiffness: 500, damping: 30 },
    gentle: { type: 'spring', stiffness: 260, damping: 24 },
    bouncy: { type: 'spring', stiffness: 400, damping: 15 },
    subtle: { type: 'spring', stiffness: 180, damping: 20 }
  }
};

/**
 * Check if user prefers reduced motion.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
