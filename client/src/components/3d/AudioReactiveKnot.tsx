import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { MOTION_CONFIG, prefersReducedMotion } from '../../config/motion';

interface AudioReactiveKnotProps {
  className?: string;
  onAudioToggle?: (isPlaying: boolean) => void;
}

export const AudioReactiveKnot: React.FC<AudioReactiveKnotProps> = ({
  className = '',
  onAudioToggle
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(false);
  const [webGLSupported, setWebGLSupported] = useState(true);

  // Web Audio Context refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const synthNodesRef = useRef<{ osc1: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = prefersReducedMotion();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      setWebGLSupported(false);
      return;
    }

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 550;

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MOTION_CONFIG.maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.8);

    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // 1. Central Matte Charcoal & Burgundy Sculpture
    const knotGeo = new THREE.TorusKnotGeometry(1.65, 0.42, 220, 36, 2, 3);
    const origPositions = knotGeo.attributes.position.clone();

    const knotMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x292723), // Warm Charcoal
      emissive: new THREE.Color(0x171614),
      roughness: 0.28,
      metalness: 0.65,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      wireframe: false
    });

    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    mainGroup.add(knotMesh);

    // 2. Antique Brass Wire Accent Ribbons
    const wireGeo = new THREE.TorusKnotGeometry(1.68, 0.09, 150, 24, 3, 4);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xB18A50), // Antique Brass
      wireframe: true,
      transparent: true,
      opacity: 0.55
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    mainGroup.add(wireMesh);

    // 3. Floating Soundwave Particles
    const particleCount = MOTION_CONFIG.three.heroKnot.particleCount;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleBaseScales = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const radius = 2.4 + Math.random() * 2.6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[i * 3 + 2] = radius * Math.cos(phi);

      particleBaseScales[i] = 0.04 + Math.random() * 0.06;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    // Particle Texture with marigold and ice blue aura
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 64;
    pCanvas.height = 64;
    const pCtx = pCanvas.getContext('2d');
    if (pCtx) {
      const grad = pCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(242, 163, 58, 1)'); // Marigold
      grad.addColorStop(0.35, 'rgba(76, 125, 255, 0.85)'); // Royal Blue
      grad.addColorStop(1, 'rgba(143, 184, 255, 0)');
      pCtx.fillStyle = grad;
      pCtx.beginPath();
      pCtx.arc(32, 32, 32, 0, Math.PI * 2);
      pCtx.fill();
    }
    const particleTex = new THREE.CanvasTexture(pCanvas);

    const particleMat = new THREE.PointsMaterial({
      size: 0.14,
      map: particleTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    mainGroup.add(particles);

    // 4. Lighting Rig
    const ambientLight = new THREE.AmbientLight(0x1A2955, 2.0);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xEAF0FF, 2.8);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const goldRim = new THREE.PointLight(0xF2A33A, 4.2, 14);
    goldRim.position.set(-4, -4, 4);
    scene.add(goldRim);

    const forestRim = new THREE.PointLight(0x27523C, 2.5, 12);
    forestRim.position.set(4, -3, -3);
    scene.add(forestRim);

    // Mouse Tracking
    let targetRotX = 0;
    let targetRotY = 0;

    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetRotY = x * 0.75;
      targetRotX = -y * 0.5;
    };

    container.addEventListener('mousemove', handlePointerMove);

    // Scroll-Linked Camera / Object Transform
    let scrollY = 0;
    const handleScroll = () => {
      scrollY = window.scrollY || 0;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Visibility Observer to halt loop when scrolled off
    let isVisible = true;
    const visibilityObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => isVisible = e.isIntersecting);
    }, { threshold: 0.05 });
    visibilityObserver.observe(container);

    // Frequency buffer array
    const freqData = new Uint8Array(64);

    // Animation Loop
    let animId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const time = clock.getElapsedTime();
      const speed = reducedMotion ? 0.15 : MOTION_CONFIG.three.heroKnot.ambientRotationSpeed * 200;

      // Calculate audio amplitude (either from analyser or harmonic simulation)
      let audioAmp = 0;
      if (analyserRef.current) {
        analyserRef.current.getByteFrequencyData(freqData);
        // Average low-frequency bass energy
        let sum = 0;
        for (let i = 0; i < 16; i++) sum += freqData[i];
        audioAmp = (sum / 16 / 255) * MOTION_CONFIG.three.heroKnot.audioReactivityIntensity;
      } else {
        // Natural musical breathing wave when muted
        audioAmp = (Math.sin(time * 2.2) * 0.5 + 0.5) * 0.25;
      }

      // Base rotation + lag
      mainGroup.rotation.y += 0.0035 * speed;
      mainGroup.rotation.x += 0.0018 * speed;

      mainGroup.rotation.y += (targetRotY - (mainGroup.rotation.y % (Math.PI * 2))) * 0.045;
      mainGroup.rotation.x += (targetRotX - mainGroup.rotation.x) * 0.045;

      wireMesh.rotation.y -= 0.007 * speed;
      wireMesh.rotation.z += 0.004 * speed;

      // Scroll-linked transform: scales and tilts downward smoothly
      const scrollProgress = Math.min(1.2, scrollY / 700);
      mainGroup.position.y = -scrollProgress * 1.5;
      mainGroup.position.z = -scrollProgress * 2.0;
      mainGroup.rotation.z = scrollProgress * 0.5;

      // Dynamic vertex deformation reacting to audio amplitude
      if (!reducedMotion) {
        const posAttr = knotGeo.attributes.position;
        const origArray = origPositions.array as Float32Array;
        const posArray = posAttr.array as Float32Array;
        const vertexCount = posAttr.count;

        const pulseScale = 1 + audioAmp * 0.18;
        knotMesh.scale.set(pulseScale, pulseScale, pulseScale);
        wireMesh.scale.set(pulseScale * 1.02, pulseScale * 1.02, pulseScale * 1.02);

        for (let i = 0; i < vertexCount; i += 3) {
          const idx = i * 3;
          const ox = origArray[idx];
          const oy = origArray[idx + 1];
          const oz = origArray[idx + 2];

          const wave = Math.sin(ox * 2.2 + time * 2.0) * Math.cos(oy * 2.2 + time * 1.8) * (0.06 + audioAmp * 0.1);
          posArray[idx] = ox + (ox / 1.65) * wave;
          posArray[idx + 1] = oy + (oy / 1.65) * wave;
          posArray[idx + 2] = oz + (oz / 1.65) * wave;
        }

        posAttr.needsUpdate = true;
        knotGeo.computeVertexNormals();

        // Particles pulse to bass
        particles.rotation.y = time * 0.05 + audioAmp * 0.2;
        particles.rotation.x = Math.sin(time * 0.1) * 0.15;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      container.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);

      knotGeo.dispose();
      origPositions.dispose();
      knotMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      particleTex.dispose();
      renderer.dispose();

      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Toggle ambient procedural audio synthesizer
  const toggleAmbientSound = () => {
    if (isAudioEnabled) {
      // Mute audio
      if (synthNodesRef.current) {
        synthNodesRef.current.gain.gain.setTargetAtTime(0, audioCtxRef.current!.currentTime, 0.1);
        setTimeout(() => {
          synthNodesRef.current?.osc1.stop();
          synthNodesRef.current?.osc2.stop();
          synthNodesRef.current = null;
        }, 150);
      }
      setIsAudioEnabled(false);
      onAudioToggle?.(false);
    } else {
      // Start Web Audio Ambient Tanpura/Drone (D Minor 144Hz & 216Hz)
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = audioCtxRef.current || new AudioCtx();
        audioCtxRef.current = ctx;

        if (ctx.state === 'suspended') {
          ctx.resume();
        }

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyserRef.current = analyser;

        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        // D2 fundamental (73.4Hz) + A2 fifth (110Hz) for harmonic Indian classical resonance
        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(73.4, ctx.currentTime);

        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(110.0, ctx.currentTime);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450, ctx.currentTime);

        gain.gain.setValueAtTime(0.01, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 1.2);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(analyser);
        analyser.connect(ctx.destination);

        osc1.start();
        osc2.start();

        synthNodesRef.current = { osc1, osc2, gain };
        setIsAudioEnabled(true);
        onAudioToggle?.(true);
      } catch (err) {
        console.warn('Could not initialize audio synthesizer:', err);
      }
    }
  };

  if (!webGLSupported) {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        <div className="w-64 h-64 rounded-full border border-[var(--swar-border)] flex items-center justify-center bg-gradient-to-tr from-[var(--swar-surface)] via-[var(--swar-accent)]/10 to-transparent">
          <span className="font-serif font-black text-5xl text-[var(--swar-accent)]">स्वर</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative select-none ${className}`}>
      {/* 3D Canvas Container */}
      <div 
        ref={mountRef} 
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Floating Audio-Reactivity Toggle Pill */}
      <div className="absolute bottom-4 right-4 z-20">
        <button
          onClick={toggleAmbientSound}
          className={`px-3.5 py-1.5 rounded-full backdrop-blur-md border text-xs font-sans font-semibold transition-all flex items-center gap-2 shadow-lg active:scale-95 ${
            isAudioEnabled
              ? 'bg-[var(--swar-accent)] text-[#05070D] border-[var(--swar-accent)] shadow-[var(--swar-accent)]/30'
              : 'bg-[var(--swar-surface)] text-[var(--swar-text)] border-[var(--swar-border)] hover:bg-[var(--swar-surface-2)]'
          }`}
          title={isAudioEnabled ? 'Mute ambient harmonic drone' : 'Enable ambient sound to see 3D knot pulse to audio'}
        >
          {isAudioEnabled ? (
            <>
              <Volume2 size={14} className="animate-pulse" />
              <span>Sound Reactive (Active)</span>
            </>
          ) : (
            <>
              <VolumeX size={14} />
              <span>Enable Sound (Muted)</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
