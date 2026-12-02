import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface SoundSculpture3DProps {
  className?: string;
}

export const SoundSculpture3D: React.FC<SoundSculpture3DProps> = ({ className = '' }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Check for prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Scene setup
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
    const height = container.clientHeight || 500;

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    // Group to hold all 3D musical objects for interactive rotation
    const group = new THREE.Group();
    scene.add(group);

    // 1. Central Harmonic Musical Wave Sculpture (Torus Knot with musical harmonics)
    const geometry = new THREE.TorusKnotGeometry(1.6, 0.38, 200, 36, 2, 3);
    
    // Store original position attribute for procedural wave displacement
    const originalPositions = geometry.attributes.position.clone();

    // Studio Black & Warm Charcoal Material with Antique Brass
    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x292723), // Warm Charcoal
      emissive: new THREE.Color(0x171614),
      roughness: 0.3,
      metalness: 0.65,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
      wireframe: false,
      flatShading: false
    });

    const sculptureMesh = new THREE.Mesh(geometry, material);
    group.add(sculptureMesh);

    // 2. Inner Antique Brass Resonance Core Ribbon
    const innerGeometry = new THREE.TorusKnotGeometry(1.58, 0.08, 140, 20, 3, 4);
    const innerMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xB18A50), // Antique Brass
      wireframe: true,
      transparent: true,
      opacity: 0.55
    });
    const innerMesh = new THREE.Mesh(innerGeometry, innerMaterial);
    group.add(innerMesh);

    // 3. Floating Musical Audio Particles (representing notes & harmonic frequencies)
    const particleCount = 140;
    const particleGeo = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleScales = new Float32Array(particleCount);
    const particlePhases = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const radius = 2.4 + Math.random() * 2.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);

      particlePositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePositions[i * 3 + 2] = radius * Math.cos(phi);

      particleScales[i] = 0.03 + Math.random() * 0.05;
      particlePhases[i] = Math.random() * Math.PI * 2;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

    // Create a circular smooth particle texture
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, 'rgba(242, 163, 58, 1)'); // Marigold
      gradient.addColorStop(0.4, 'rgba(76, 125, 255, 0.8)'); // Royal Blue
      gradient.addColorStop(1, 'rgba(143, 184, 255, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(32, 32, 32, 0, Math.PI * 2);
      ctx.fill();
    }
    const particleTexture = new THREE.CanvasTexture(canvas);

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.12,
      map: particleTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const particles = new THREE.Points(particleGeo, particleMaterial);
    group.add(particles);

    // 4. Studio Lighting Rig
    const ambientLight = new THREE.AmbientLight(0x1A2955, 1.8);
    scene.add(ambientLight);

    const mainKeyLight = new THREE.DirectionalLight(0xEAF0FF, 2.5);
    mainKeyLight.position.set(5, 6, 6);
    scene.add(mainKeyLight);

    const goldRimLight = new THREE.PointLight(0xF2A33A, 3.5, 12);
    goldRimLight.position.set(-4, -3, 3);
    scene.add(goldRimLight);

    const blueFillLight = new THREE.PointLight(0x4C7DFF, 2.4, 10);
    blueFillLight.position.set(3, -4, -3);
    scene.add(blueFillLight);

    // Mouse interaction tracking
    let targetRotationX = 0;
    let targetRotationY = 0;
    let mouseX = 0;
    let mouseY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseX = x;
      mouseY = y;
      targetRotationY = x * 0.7;
      targetRotationX = -y * 0.5;
    };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseenter', () => setIsInteracting(true));
    container.addEventListener('mouseleave', () => {
      setIsInteracting(false);
      targetRotationX = 0;
      targetRotationY = 0;
    });

    // Touch interaction for mobile
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        const rect = container.getBoundingClientRect();
        const x = ((touch.clientX - rect.left) / rect.width) * 2 - 1;
        const y = -(((touch.clientY - rect.top) / rect.height) * 2 - 1);
        targetRotationY = x * 0.6;
        targetRotationX = -y * 0.4;
      }
    };
    container.addEventListener('touchmove', handleTouchMove, { passive: true });

    // Window resize observer
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      if (newWidth === 0 || newHeight === 0) return;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Visibility observer to pause animation when offscreen
    let isVisible = true;
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
        });
      },
      { threshold: 0.05 }
    );
    visibilityObserver.observe(container);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      if (!isVisible) return;

      const elapsedTime = clock.getElapsedTime();
      const speed = prefersReducedMotion ? 0.1 : 0.65;

      // Organic continuous musical rotation
      group.rotation.y += 0.003 * speed;
      group.rotation.x += 0.0015 * speed;

      // Smooth damped lerp towards cursor target
      group.rotation.y += (targetRotationY - (group.rotation.y % (Math.PI * 2))) * 0.04;
      group.rotation.x += (targetRotationX - group.rotation.x) * 0.04;

      // Counter-rotation of inner core ribbon
      innerMesh.rotation.y -= 0.006 * speed;
      innerMesh.rotation.z += 0.004 * speed;

      // Dynamic vertex wave displacement: simulates acoustic standing waves
      if (!prefersReducedMotion) {
        const posAttr = geometry.attributes.position;
        const origArray = originalPositions.array as Float32Array;
        const posArray = posAttr.array as Float32Array;
        const vertexCount = posAttr.count;

        for (let i = 0; i < vertexCount; i += 3) {
          const idx = i * 3;
          const ox = origArray[idx];
          const oy = origArray[idx + 1];
          const oz = origArray[idx + 2];

          // Harmonic wave frequencies
          const wave = Math.sin(ox * 2.0 + elapsedTime * 1.8) *
                       Math.cos(oy * 2.0 + elapsedTime * 1.4) * 0.08;

          posArray[idx] = ox + (ox / 1.6) * wave;
          posArray[idx + 1] = oy + (oy / 1.6) * wave;
          posArray[idx + 2] = oz + (oz / 1.6) * wave;
        }
        posAttr.needsUpdate = true;
        geometry.computeVertexNormals();

        // Particle orbital pulse
        particles.rotation.y = elapsedTime * 0.06;
        particles.rotation.x = Math.sin(elapsedTime * 0.1) * 0.15;
      }

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup on unmount
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('touchmove', handleTouchMove);

      geometry.dispose();
      material.dispose();
      innerGeometry.dispose();
      innerMaterial.dispose();
      particleGeo.dispose();
      particleMaterial.dispose();
      particleTexture.dispose();
      renderer.dispose();

      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (!webGLSupported) {
    // Elegant SVG fallback for environments where WebGL is unavailable
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        <div className="w-72 h-72 rounded-full border border-[var(--swar-border)] animate-spin-slow flex items-center justify-center bg-gradient-to-tr from-[var(--swar-surface)] via-[var(--swar-accent)]/10 to-transparent">
          <div className="w-56 h-56 rounded-full border border-[var(--swar-accent)]/30 animate-pulse flex items-center justify-center">
            <span className="font-serif font-black text-5xl text-[var(--swar-accent)]">स्वर</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative select-none ${className}`}>
      {/* 3D Canvas Mount Point */}
      <div 
        ref={mountRef} 
        className="w-full h-full cursor-grab active:cursor-grabbing"
        title="Interactive Harmonic Sound Sculpture - Drag or move cursor to interact"
      />

      {/* Subtle Micro-Interactivity Pill */}
      <div className={`absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[var(--swar-surface)]/80 backdrop-blur-md border border-[var(--swar-border)] text-[11px] font-sans text-[var(--swar-muted)] pointer-events-none transition-opacity duration-300 flex items-center gap-1.5 ${isInteracting ? 'opacity-100' : 'opacity-60'}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-[var(--swar-accent)] animate-ping" />
        <span>Interactive 3D Harmonic Waveform</span>
      </div>
    </div>
  );
};
