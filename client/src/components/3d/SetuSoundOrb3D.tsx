import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type SetuOrbState = 'idle' | 'listening' | 'thinking' | 'responding' | 'error';

interface SetuSoundOrb3DProps {
  state?: SetuOrbState;
  size?: number; // pixel width/height (defaults to 180)
  interactive?: boolean;
  className?: string;
  showStatusLabel?: boolean;
}

export const SetuSoundOrb3D: React.FC<SetuSoundOrb3DProps> = ({
  state = 'idle',
  size = 180,
  interactive = true,
  className = '',
  showStatusLabel = false
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<SetuOrbState>(state);
  const [webGLSupported, setWebGLSupported] = useState(true);

  // Keep stateRef fresh without recreating WebGL context
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
    camera.position.z = 4.2;

    const orbGroup = new THREE.Group();
    scene.add(orbGroup);

    // 1. Core Organic Icosahedron Sphere with procedural vertex deformation
    const sphereGeometry = new THREE.IcosahedronGeometry(1.2, 5);
    const origSpherePositions = sphereGeometry.attributes.position.clone();

    // Brushed Warm Charcoal Sphere with Antique Brass resonance tint
    const sphereMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x292723), // Warm Charcoal
      emissive: new THREE.Color(0xB18A50), // Antique Brass
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.72,
      clearcoat: 0.75,
      clearcoatRoughness: 0.2,
      wireframe: false
    });

    const sphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
    orbGroup.add(sphereMesh);

    // 2. Outer Wireframe Harmonic Resonance Cage
    const cageGeometry = new THREE.IcosahedronGeometry(1.35, 2);
    const cageMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xB18A50),
      wireframe: true,
      transparent: true,
      opacity: 0.32
    });
    const cageMesh = new THREE.Mesh(cageGeometry, cageMaterial);
    orbGroup.add(cageMesh);

    // 3. Expanding Sound Rings (Used during 'listening' & 'responding' states)
    const ringCount = 3;
    const ringMeshes: THREE.Mesh[] = [];
    for (let r = 0; r < ringCount; r++) {
      const ringGeo = new THREE.RingGeometry(1.4 + r * 0.25, 1.45 + r * 0.25, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xB18A50),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2.4;
      orbGroup.add(ringMesh);
      ringMeshes.push(ringMesh);
    }

    // 4. Harmonic Swirling Particles (Used during 'thinking' state)
    const particleCount = 70;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleAngles = new Float32Array(particleCount);
    const particleSpeeds = new Float32Array(particleCount);
    const particleRadii = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.35 + Math.random() * 0.7;
      particleAngles[i] = angle;
      particleRadii[i] = radius;
      particleSpeeds[i] = 0.5 + Math.random() * 1.5;

      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 0.8;
      particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    // Glow dot texture
    const pCanvas = document.createElement('canvas');
    pCanvas.width = 32;
    pCanvas.height = 32;
    const pCtx = pCanvas.getContext('2d');
    if (pCtx) {
      const grad = pCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.3, 'rgba(217, 119, 54, 0.9)');
      grad.addColorStop(1, 'rgba(27, 59, 43, 0)');
      pCtx.fillStyle = grad;
      pCtx.beginPath();
      pCtx.arc(16, 16, 16, 0, Math.PI * 2);
      pCtx.fill();
    }
    const particleTex = new THREE.CanvasTexture(pCanvas);

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.12,
      map: particleTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particles = new THREE.Points(particleGeo, particleMaterial);
    orbGroup.add(particles);

    // 5. Studio Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const keyLight = new THREE.PointLight(0xF0EADF, 2.5, 10);
    keyLight.position.set(2, 3, 3);
    scene.add(keyLight);

    const burgundyRim = new THREE.PointLight(0x713D48, 2.8, 10);
    burgundyRim.position.set(-3, -2, -2);
    scene.add(burgundyRim);

    // Pointer hover interaction
    let mouseX = 0;
    let mouseY = 0;
    let targetRotX = 0;
    let targetRotY = 0;

    const handlePointerMove = (e: MouseEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseX = x;
      mouseY = y;
      targetRotY = x * 0.8;
      targetRotX = -y * 0.6;
    };

    container.addEventListener('mousemove', handlePointerMove);

    // Visibility Observer
    let isVisible = true;
    const visibilityObserver = new IntersectionObserver((entries) => {
      entries.forEach(e => isVisible = e.isIntersecting);
    }, { threshold: 0.1 });
    visibilityObserver.observe(container);

    // Animation Loop
    let animId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const time = clock.getElapsedTime();
      const currentState = stateRef.current;
      const speedMultiplier = prefersReducedMotion ? 0.2 : 1.0;

      // Base rotation
      orbGroup.rotation.y += 0.008 * speedMultiplier;
      cageMesh.rotation.y -= 0.012 * speedMultiplier;
      cageMesh.rotation.z += 0.006 * speedMultiplier;

      // Cursor lag
      orbGroup.rotation.y += (targetRotY - (orbGroup.rotation.y % (Math.PI * 2))) * 0.05;
      orbGroup.rotation.x += (targetRotX - orbGroup.rotation.x) * 0.05;

      const posAttr = sphereGeometry.attributes.position;
      const origArray = origSpherePositions.array as Float32Array;
      const posArray = posAttr.array as Float32Array;
      const vertexCount = posAttr.count;

      // State-specific procedural behaviors
      switch (currentState) {
        case 'idle': {
          // Gentle breathing: low-frequency pulsation & emerald-amber balance
          const breath = Math.sin(time * 1.8) * 0.05;
          sphereMesh.scale.set(1 + breath, 1 + breath, 1 + breath);
          sphereMaterial.emissive.setHex(0xB18A50);
          sphereMaterial.emissiveIntensity = 0.24 + breath * 1.5;
          cageMaterial.opacity = 0.25;

          // Hide sound rings
          ringMeshes.forEach(r => {
            (r.material as THREE.MeshBasicMaterial).opacity = 0;
          });

          // Gentle vertex breathing
          if (!prefersReducedMotion) {
            for (let i = 0; i < vertexCount; i += 3) {
              const idx = i * 3;
              const ox = origArray[idx];
              const oy = origArray[idx + 1];
              const oz = origArray[idx + 2];
              const wave = Math.sin(ox * 2 + time * 1.5) * 0.03;
              posArray[idx] = ox + (ox / 1.2) * wave;
              posArray[idx + 1] = oy + (oy / 1.2) * wave;
              posArray[idx + 2] = oz + (oz / 1.2) * wave;
            }
            posAttr.needsUpdate = true;
          }
          break;
        }

        case 'listening': {
          // Expanding sound rings radiating outwards
          sphereMesh.scale.set(1.05, 1.05, 1.05);
          sphereMaterial.emissive.setHex(0x713D48);
          sphereMaterial.emissiveIntensity = 0.55;

          ringMeshes.forEach((ring, idx) => {
            const phase = (time * 1.6 + idx * 0.4) % 1.0;
            const currentScale = 1 + phase * 0.6;
            ring.scale.set(currentScale, currentScale, 1);
            (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - phase) * 0.65);
            (ring.material as THREE.MeshBasicMaterial).color.setHex(0xB18A50);
          });

          // High frequency acoustic ripple
          if (!prefersReducedMotion) {
            for (let i = 0; i < vertexCount; i += 3) {
              const idx = i * 3;
              const ox = origArray[idx];
              const oy = origArray[idx + 1];
              const oz = origArray[idx + 2];
              const ripple = Math.sin(oy * 6 + time * 6) * 0.06;
              posArray[idx] = ox + ox * ripple;
              posArray[idx + 1] = oy + oy * ripple;
              posArray[idx + 2] = oz + oz * ripple;
            }
            posAttr.needsUpdate = true;
          }
          break;
        }

        case 'thinking': {
          // Accelerated rotation, swirling particle vortex, harmonic node fluctuations
          orbGroup.rotation.y += 0.025 * speedMultiplier;
          cageMesh.rotation.x += 0.03 * speedMultiplier;
          sphereMaterial.emissive.setHex(0x8FA336); // Lime-Gold harmonic tint
          sphereMaterial.emissiveIntensity = 0.55 + Math.sin(time * 4) * 0.25;

          // Swirl particles rapidly around equator
          const pPositions = particleGeo.attributes.position.array as Float32Array;
          for (let i = 0; i < particleCount; i++) {
            particleAngles[i] += particleSpeeds[i] * 0.03 * speedMultiplier;
            const rad = particleRadii[i] + Math.sin(time * 3 + i) * 0.15;
            pPositions[i * 3] = Math.cos(particleAngles[i]) * rad;
            pPositions[i * 3 + 1] = Math.sin(particleAngles[i] * 2 + time * 2) * 0.4;
            pPositions[i * 3 + 2] = Math.sin(particleAngles[i]) * rad;
          }
          particleGeo.attributes.position.needsUpdate = true;

          // Pulsing harmonic nodes on sphere surface
          if (!prefersReducedMotion) {
            for (let i = 0; i < vertexCount; i += 3) {
              const idx = i * 3;
              const ox = origArray[idx];
              const oy = origArray[idx + 1];
              const oz = origArray[idx + 2];
              const wave = Math.sin(ox * 3 + time * 4) * Math.cos(oz * 3 + time * 4) * 0.09;
              posArray[idx] = ox + (ox / 1.2) * wave;
              posArray[idx + 1] = oy + (oy / 1.2) * wave;
              posArray[idx + 2] = oz + (oz / 1.2) * wave;
            }
            posAttr.needsUpdate = true;
          }
          break;
        }

        case 'responding': {
          // Dynamic pulsing musical waveform: high amplitude acoustic beats
          const pulse = Math.abs(Math.sin(time * 5)) * 0.12;
          sphereMesh.scale.set(1.0 + pulse, 1.0 + pulse, 1.0 + pulse);
          sphereMaterial.emissive.setHex(0xD97736); // Rich Amber
          sphereMaterial.emissiveIntensity = 0.8 + pulse * 2.5;

          // Sound rings vibrating outward rapidly
          ringMeshes.forEach((ring, idx) => {
            const phase = (time * 3.0 + idx * 0.3) % 1.0;
            const currentScale = 1.05 + phase * 0.8;
            ring.scale.set(currentScale, currentScale, 1);
            (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - phase) * 0.85);
            (ring.material as THREE.MeshBasicMaterial).color.setHex(0xE87D3E);
          });

          // Waveform displacement ripples
          if (!prefersReducedMotion) {
            for (let i = 0; i < vertexCount; i += 3) {
              const idx = i * 3;
              const ox = origArray[idx];
              const oy = origArray[idx + 1];
              const oz = origArray[idx + 2];
              const freqWave = (Math.sin(ox * 4 + time * 8) + Math.cos(oy * 4 + time * 8)) * 0.08;
              posArray[idx] = ox + (ox / 1.2) * freqWave;
              posArray[idx + 1] = oy + (oy / 1.2) * freqWave;
              posArray[idx + 2] = oz + (oz / 1.2) * freqWave;
            }
            posAttr.needsUpdate = true;
          }
          break;
        }

        case 'error': {
          // Erratic warning vibration & deep crimson-amber pulse
          const jitter = (Math.random() - 0.5) * 0.04;
          sphereMesh.position.set(jitter, jitter, 0);
          sphereMaterial.emissive.setHex(0xE11D48); // Rose / Crimson
          sphereMaterial.emissiveIntensity = 0.9 + Math.sin(time * 8) * 0.4;
          cageMaterial.color.setHex(0xE11D48);

          ringMeshes.forEach(r => {
            (r.material as THREE.MeshBasicMaterial).opacity = 0;
          });
          break;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      visibilityObserver.disconnect();
      container.removeEventListener('mousemove', handlePointerMove);

      sphereGeometry.dispose();
      origSpherePositions.dispose();
      sphereMaterial.dispose();
      cageGeometry.dispose();
      cageMaterial.dispose();
      ringMeshes.forEach(r => {
        r.geometry.dispose();
        (r.material as THREE.Material).dispose();
      });
      particleGeo.dispose();
      particleMaterial.dispose();
      particleTex.dispose();
      renderer.dispose();

      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [size, interactive]);

  const stateLabels: Record<SetuOrbState, { text: string; color: string; dot: string }> = {
    idle: { text: 'SETU Ready', color: 'text-[var(--swar-accent)]', dot: 'bg-[var(--swar-accent)]' },
    listening: { text: 'SETU Listening...', color: 'text-[var(--swar-ice)]', dot: 'bg-[var(--swar-ice)] animate-ping' },
    thinking: { text: 'SETU Thinking...', color: 'text-[var(--swar-blue)]', dot: 'bg-[var(--swar-blue)] animate-spin' },
    responding: { text: 'SETU Responding', color: 'text-[var(--swar-accent)]', dot: 'bg-[var(--swar-accent)] animate-pulse' },
    error: { text: 'SETU Attention Needed', color: 'text-rose-400', dot: 'bg-rose-500' }
  };

  if (!webGLSupported) {
    return (
      <div className={`flex flex-col items-center justify-center ${className}`}>
        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[var(--swar-bg-2)] via-[var(--swar-surface)] to-[var(--swar-accent)]/40 flex items-center justify-center text-white font-serif font-black text-2xl shadow-lg animate-pulse">
          स
        </div>
        {showStatusLabel && (
          <span className="text-[10px] font-sans mt-1 text-[var(--swar-muted)]">
            {stateLabels[state].text}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col items-center justify-center select-none ${className}`}>
      <div 
        ref={mountRef} 
        style={{ width: size, height: size }}
        className="flex items-center justify-center"
      />

      {showStatusLabel && (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--swar-surface)]/80 backdrop-blur-md border border-[var(--swar-border)] shadow-xs text-[10px] font-sans mt-1">
          <span className={`w-1.5 h-1.5 rounded-full ${stateLabels[state].dot}`} />
          <span className={`font-semibold ${stateLabels[state].color}`}>
            {stateLabels[state].text}
          </span>
        </div>
      )}
    </div>
  );
};
