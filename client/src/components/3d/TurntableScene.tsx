import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useLocation } from 'react-router-dom';
import { SWAR_CONFIG, prefersReducedMotion } from '../../config/swarConfig';
import { useAudioEngine } from '../../context/AudioContext';
import { useAuth } from '../../context/AuthContext';

export const TurntableScene: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const location = useLocation();
  const { user, loading } = useAuth();
  const isLanding = location.pathname === '/' && !user && !loading;
  const isReduced = prefersReducedMotion();

  const { droneOn, isStemPlaying, currentMoodId, getFrequencyData } = useAudioEngine();

  // Keep latest audio & mood state accessible inside the RAF loop without recreating it
  const audioStateRef = useRef({
    droneOn,
    isStemPlaying,
    currentMoodId
  });

  useEffect(() => {
    audioStateRef.current = { droneOn, isStemPlaying, currentMoodId };
  }, [droneOn, isStemPlaying, currentMoodId]);

  useEffect(() => {
    if (!canvasRef.current || !isLanding || isReduced) return;

    const canvas = canvasRef.current;
    let animFrameId: number;
    let isDisposed = false;

    // --- 1. Scene, Camera, Renderer Setup (Three.js r187 PBR) ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      SWAR_CONFIG.turntable.cameraFov,
      window.innerWidth / window.innerHeight,
      0.1,
      50
    );
    camera.position.set(...SWAR_CONFIG.turntable.cameraPosition);
    camera.lookAt(new THREE.Vector3(0.35, 0.15, 0));

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, SWAR_CONFIG.maxDpr));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace; // r187 standard
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      console.log('[SWAR 3D] WebGL Turntable Initialized Successfully.');
    } catch (e) {
      console.error('[SWAR 3D] WebGL Failed to Initialize:', e);
      return;
    }

    // Set initial canvas opacity to 1.0
    canvas.style.opacity = '1.0';

    // --- 2. Studio Lighting (Warm ivory key light, antique brass rim, burgundy studio fill) ---
    const ambientLight = new THREE.AmbientLight(0x292723, 2.2);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xf0eadf, 2.6); // Warm ivory key light
    dirLight.position.set(5, 8, 4);
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0xb18a50, 2.4); // Antique brass rim light
    rimLight.position.set(-6, 3, -4);
    scene.add(rimLight);

    const pointLight = new THREE.PointLight(0x713d48, 2.6, 14); // Deep burgundy ambient fill
    pointLight.position.set(1.5, 3.2, 2.0);
    scene.add(pointLight);

    // --- 3. Master Turntable Group ---
    const turntableGroup = new THREE.Group();
    turntableGroup.position.set(
      SWAR_CONFIG.turntable.slideDrift[0].x,
      SWAR_CONFIG.turntable.slideDrift[0].y,
      SWAR_CONFIG.turntable.slideDrift[0].z
    );
    turntableGroup.rotation.set(0.56, -0.20, -0.05);
    scene.add(turntableGroup);

    // --- 4. Vinyl Record Geometry & Grooves (Studio Black Vinyl & Antique Brass Rim) ---
    const vinylRadius = SWAR_CONFIG.turntable.vinylRadius;
    const vinylGeom = new THREE.CylinderGeometry(vinylRadius, vinylRadius, 0.08, 64);
    const vinylMat = new THREE.MeshPhysicalMaterial({
      color: 0x11100e, // Matte-gloss Studio Black vinyl
      roughness: 0.24,
      metalness: 0.35,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16
    });
    const vinylMesh = new THREE.Mesh(vinylGeom, vinylMat);
    turntableGroup.add(vinylMesh);

    // Antique Brass Outer Rim Ring
    const rimGeom = new THREE.RingGeometry(vinylRadius - 0.02, vinylRadius + 0.02, 64);
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xb18a50,
      emissive: 0x713d48,
      emissiveIntensity: 0.2,
      roughness: 0.35,
      metalness: 0.6,
      side: THREE.DoubleSide
    });
    const rimMesh = new THREE.Mesh(rimGeom, rimMat);
    rimMesh.rotation.x = -Math.PI / 2;
    rimMesh.position.y = 0.042;
    vinylMesh.add(rimMesh);

    // Six Subtle Concentric Groove Rings
    const grooveMaterials: THREE.MeshStandardMaterial[] = [];
    const grooveMeshes: THREE.Mesh[] = [];
    for (let g = 0; g < SWAR_CONFIG.turntable.grooveCount; g++) {
      const gRadius = 1.05 + g * 0.18;
      const gGeom = new THREE.RingGeometry(gRadius, gRadius + 0.014, 64);
      const gMat = new THREE.MeshStandardMaterial({
        color: 0x292723,
        roughness: 0.8,
        metalness: 0.15,
        side: THREE.DoubleSide
      });
      grooveMaterials.push(gMat);
      const gMesh = new THREE.Mesh(gGeom, gMat);
      gMesh.rotation.x = -Math.PI / 2;
      gMesh.position.y = 0.041;
      vinylMesh.add(gMesh);
      grooveMeshes.push(gMesh);
    }

    // --- 5. "स्वर" Center Label Texture (Deep Burgundy to Studio Black Vinyl Pressing Label) ---
    const labelCanvas = document.createElement('canvas');
    labelCanvas.width = 512;
    labelCanvas.height = 512;
    const lCtx = labelCanvas.getContext('2d')!;

    const drawLabel = (accentTint = '#713D48') => {
      lCtx.clearRect(0, 0, 512, 512);

      // Studio Black core to Deep Burgundy pressing label with Antique Brass rim
      const grad = lCtx.createRadialGradient(256, 256, 20, 256, 256, 250);
      grad.addColorStop(0, '#171614');
      grad.addColorStop(0.55, accentTint || '#713D48');
      grad.addColorStop(0.88, '#292723');
      grad.addColorStop(1, '#B18A50');
      lCtx.fillStyle = grad;
      lCtx.beginPath();
      lCtx.arc(256, 256, 250, 0, Math.PI * 2);
      lCtx.fill();

      // Outer brass border ring
      lCtx.strokeStyle = '#B18A50';
      lCtx.lineWidth = 6;
      lCtx.stroke();

      // Inner subtle warm ivory pressing rings
      lCtx.strokeStyle = 'rgba(240, 234, 223, 0.25)';
      lCtx.lineWidth = 1.5;
      lCtx.beginPath();
      lCtx.arc(256, 256, 180, 0, Math.PI * 2);
      lCtx.arc(256, 256, 120, 0, Math.PI * 2);
      lCtx.stroke();

      // Center Spindle Hole (Studio Black with brass accent ring)
      lCtx.fillStyle = '#171614';
      lCtx.beginPath();
      lCtx.arc(256, 256, 26, 0, Math.PI * 2);
      lCtx.fill();
      lCtx.strokeStyle = '#B18A50';
      lCtx.lineWidth = 3.5;
      lCtx.stroke();

      // Devanagari Brand Mark "स्वर"
      lCtx.fillStyle = '#F0EADF';
      lCtx.font = 'bold 94px "Tiro Devanagari Hindi", "Fraunces", serif';
      lCtx.textAlign = 'center';
      lCtx.textBaseline = 'middle';
      lCtx.fillText('स्वर', 256, 175);

      // Sub-label text
      lCtx.fillStyle = '#B18A50';
      lCtx.font = 'bold 18px "Instrument Sans", sans-serif';
      lCtx.fillText('SWAR COLLECTIVE', 256, 310);

      lCtx.fillStyle = '#F0EADF';
      lCtx.font = '13px "Space Mono", monospace';
      lCtx.fillText('33⅓ RPM · ANALOG PRESS', 256, 340);
    };

    drawLabel();

    const labelTexture = new THREE.CanvasTexture(labelCanvas);
    labelTexture.colorSpace = THREE.SRGBColorSpace;

    const labelGeom = new THREE.CircleGeometry(SWAR_CONFIG.turntable.labelRadius, 64);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTexture,
      roughness: 0.55,
      metalness: 0.08,
      side: THREE.DoubleSide
    });
    const labelMesh = new THREE.Mesh(labelGeom, labelMat);
    labelMesh.rotation.x = -Math.PI / 2;
    labelMesh.position.y = 0.043;
    vinylMesh.add(labelMesh);

    // --- 6. 64 Radial VU Equalizer Bars (Warm Charcoal to Brass & Ivory Crest) ---
    const barCount = SWAR_CONFIG.turntable.barCount;
    const barRadius = SWAR_CONFIG.turntable.barInnerRadius;
    const barGeom = new THREE.BoxGeometry(
      SWAR_CONFIG.turntable.barWidth,
      1.0,
      SWAR_CONFIG.turntable.barDepth
    );
    // Shift origin to bottom so scale.y extends outwards
    barGeom.translate(0, 0.5, 0);

    const barGradCanvas = document.createElement('canvas');
    barGradCanvas.width = 16;
    barGradCanvas.height = 256;
    const bgCtx = barGradCanvas.getContext('2d')!;
    const barGrad = bgCtx.createLinearGradient(0, 256, 0, 0);
    barGrad.addColorStop(0, '#713D48'); // Deep burgundy base
    barGrad.addColorStop(0.45, '#B18A50'); // Antique brass body
    barGrad.addColorStop(1, '#F0EADF'); // Warm ivory crest
    bgCtx.fillStyle = barGrad;
    bgCtx.fillRect(0, 0, 16, 256);

    const barTexture = new THREE.CanvasTexture(barGradCanvas);
    barTexture.colorSpace = THREE.SRGBColorSpace;

    const barMat = new THREE.MeshStandardMaterial({
      map: barTexture,
      emissiveMap: barTexture,
      emissive: 0xffffff,
      emissiveIntensity: 0.28,
      roughness: 0.35,
      metalness: 0.25
    });

    const bars: THREE.Mesh[] = [];
    for (let i = 0; i < barCount; i++) {
      const angle = (i / barCount) * Math.PI * 2;
      const bar = new THREE.Mesh(barGeom, barMat);
      bar.position.set(
        Math.cos(angle) * barRadius,
        0.04,
        Math.sin(angle) * barRadius
      );
      bar.rotation.y = -angle + Math.PI / 2;
      bar.scale.y = 0.08;
      turntableGroup.add(bar);
      bars.push(bar);
    }

    // --- 7. Tonearm Assembly ---
    const tonearmGroup = new THREE.Group();
    tonearmGroup.position.set(1.95, 0.35, -1.5);
    turntableGroup.add(tonearmGroup);

    // Pivot Base Pillar
    const basePillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 0.45, 24),
      new THREE.MeshStandardMaterial({ color: 0x333735, metalness: 0.8, roughness: 0.2 })
    );
    tonearmGroup.add(basePillar);

    // Arm Tube & Needle Headshell
    const armTubeGroup = new THREE.Group();
    tonearmGroup.add(armTubeGroup);

    const tubeGeom = new THREE.CylinderGeometry(0.035, 0.035, 2.7, 16);
    tubeGeom.translate(0, 1.35, 0);
    tubeGeom.rotateX(Math.PI / 2);
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xd4d8d6, metalness: 0.9, roughness: 0.15 });
    const tubeMesh = new THREE.Mesh(tubeGeom, tubeMat);
    armTubeGroup.add(tubeMesh);

    // Headshell Cartridge (Antique Brass Accent)
    const headshell = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.08, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xb18a50, roughness: 0.35, metalness: 0.65 })
    );
    headshell.position.set(0, -0.04, 2.7);
    armTubeGroup.add(headshell);

    // Set initial tonearm angle
    let currentTonearmAngle = SWAR_CONFIG.turntable.tonearmRestAngle;
    armTubeGroup.rotation.y = currentTonearmAngle;

    // --- 10. Mouse Tilt & Slide Drift State ---
    let mouseX = 0;
    let mouseY = 0;
    let targetTiltX = 0.56;
    let targetTiltY = -0.20;

    const handleMouseMove = (e: MouseEvent) => {
      const normX = (e.clientX / window.innerWidth) * 2 - 1;
      const normY = -(e.clientY / window.innerHeight) * 2 + 1;
      mouseX = normX;
      mouseY = normY;
      targetTiltX = 0.56 - normY * SWAR_CONFIG.turntable.tiltMaxAngle;
      targetTiltY = -0.20 + normX * SWAR_CONFIG.turntable.tiltMaxAngle;
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Handle mood change event (updates label color & light accent)
    const handleMoodChange = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail && detail.labelColor) {
        drawLabel(detail.labelColor);
        labelTexture.needsUpdate = true;
        if (detail.lightColor) {
          pointLight.color.set(detail.lightColor);
        }
        if (detail.turntableAccent) {
          barMat.color.set(detail.turntableAccent);
          rimMat.color.set(detail.turntableAccent);
        }
      }
    };
    window.addEventListener('swar-mood-change', handleMoodChange);

    // Handle click ripple event (gives vinyl and radial bars a small pulse)
    let ripplePulse = 0;
    const handleRippleEvent = () => {
      ripplePulse = 0.28;
    };
    window.addEventListener('swar-cursor-ripple', handleRippleEvent);

    // Slide Drift State (Smoothly interpolates across the 6 horizontal slides)
    let currentSlideDrift = { ...SWAR_CONFIG.turntable.slideDrift[0] };
    let canvasOpacity = 1.0;
    let isSceneVisible = true;

    // Strict turntable visibility: Slide 1 (Home) = 1.0 (fades out as we leave); Slides 2-6 = strictly 0.0 (stop rendering, clear buffer)
    const handleJourneyProgress = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail) return;
      const { progress = 0, slideIndex = 0 } = detail;
      const drifts = SWAR_CONFIG.turntable.slideDrift;
      const clampedIdx = Math.max(0, Math.min(drifts.length - 1, slideIndex));
      currentSlideDrift = drifts[clampedIdx] || drifts[0];

      let targetOpacity = 0;
      if (slideIndex === 0) {
        // Linear fade out as we leave slide 0 (fully invisible by progress 0.08)
        targetOpacity = Math.max(0, 1.0 - (progress / 0.08));
      } else {
        // Slides 1, 2, 3, 4, 5 (all slides after Home): strictly 0 opacity
        targetOpacity = 0.0;
      }

      canvasOpacity = targetOpacity;
      isSceneVisible = targetOpacity > 0.001;

      if (canvasRef.current) {
        canvasRef.current.style.opacity = targetOpacity.toFixed(3);
        canvasRef.current.style.display = isSceneVisible ? 'block' : 'none';
        canvasRef.current.style.visibility = isSceneVisible ? 'visible' : 'hidden';
      }

      // Clear WebGL framebuffer when invisible so no ghost image lingers
      if (!isSceneVisible && renderer) {
        renderer.clear();
      }
    };
    window.addEventListener('swar-journey-progress', handleJourneyProgress);

    // Handle Window Resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, SWAR_CONFIG.maxDpr));
    };
    window.addEventListener('resize', handleResize);

    // Frequency buffer for 64 radial bars
    const freqBuf = new Uint8Array(64);
    let time = 0;

    // --- 11. Single Continuous Animation Loop ---
    const animate = () => {
      if (isDisposed) return;
      animFrameId = requestAnimationFrame(animate);

      // Stop rendering if document is hidden OR if canvas is completely transparent (not on Home or Join)
      if (document.hidden || !isSceneVisible) return;

      time += 0.016;

      // Spin Vinyl Record (33.3 RPM)
      vinylMesh.rotation.y += SWAR_CONFIG.turntable.rotationSpeed * 0.016;

      // Smooth Spring Tilt to Cursor
      turntableGroup.rotation.x += (targetTiltX - turntableGroup.rotation.x) * 0.05;
      turntableGroup.rotation.y += (targetTiltY - turntableGroup.rotation.y) * 0.05;

      // Smooth Lerp Position & Scale based on Slide Drift
      turntableGroup.position.x += (currentSlideDrift.x - turntableGroup.position.x) * 0.04;
      turntableGroup.position.y += (currentSlideDrift.y - turntableGroup.position.y) * 0.04;
      turntableGroup.position.z += (currentSlideDrift.z - turntableGroup.position.z) * 0.04;
      const targetScale = currentSlideDrift.scale;
      turntableGroup.scale.set(targetScale, targetScale, targetScale);

      // Tonearm Swing Animation (drops onto record when sound is on, lifts when muted)
      const isSoundActive = audioStateRef.current.droneOn || audioStateRef.current.isStemPlaying;
      const targetTonearm = isSoundActive
        ? SWAR_CONFIG.turntable.tonearmPlayAngle
        : SWAR_CONFIG.turntable.tonearmRestAngle;

      currentTonearmAngle += (targetTonearm - currentTonearmAngle) * 0.04;
      armTubeGroup.rotation.y = currentTonearmAngle;

      // Audio Reactivity on 64 Radial Equalizer Bars
      getFrequencyData(freqBuf);
      if (ripplePulse > 0) ripplePulse *= 0.9;

      bars.forEach((bar, i) => {
        // Mirrored spectrum index for symmetrical radial aesthetic
        const specIdx = i < 32 ? i * 2 : (63 - i) * 2;
        const freqVal = freqBuf[specIdx] || 0;

        if (isSoundActive) {
          const targetHeight = 0.08 + (freqVal / 255) * SWAR_CONFIG.turntable.barMaxHeight + ripplePulse;
          bar.scale.y += (targetHeight - bar.scale.y) * 0.25;
        } else {
          // Gentle idle sine wave when muted
          const idleWave = Math.sin(time * SWAR_CONFIG.turntable.idleWaveSpeed + i * 0.18) * SWAR_CONFIG.turntable.idleWaveHeight;
          const targetHeight = Math.max(0.06, 0.09 + idleWave + ripplePulse);
          bar.scale.y += (targetHeight - bar.scale.y) * 0.15;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    // --- 12. Cleanup & Memory Disposal on Unmount ---
    return () => {
      isDisposed = true;
      cancelAnimationFrame(animFrameId);

      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('swar-mood-change', handleMoodChange);
      window.removeEventListener('swar-cursor-ripple', handleRippleEvent);
      window.removeEventListener('swar-journey-progress', handleJourneyProgress);
      window.removeEventListener('resize', handleResize);

      // Dispose Three.js objects
      vinylGeom.dispose();
      vinylMat.dispose();
      rimGeom.dispose();
      rimMat.dispose();
      labelGeom.dispose();
      labelMat.dispose();
      labelTexture.dispose();
      barTexture.dispose();
      barGeom.dispose();
      barMat.dispose();
      tubeGeom.dispose();
      tubeMat.dispose();

      grooveMeshes.forEach(m => m.geometry.dispose());
      grooveMaterials.forEach(m => m.dispose());

      renderer.dispose();
    };
  }, [isLanding, isReduced, getFrequencyData]);

  if (!isLanding || isReduced) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        width: '100vw',
        height: '100svh',
        display: 'block',
        transition: 'opacity 0.4s ease-out'
      }}
    />
  );
};
