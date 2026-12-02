import React, { useEffect, useRef } from 'react';
import { useAudioEngine } from '../../context/AudioContext';

export const LiveWaveformStrip: React.FC<{ className?: string }> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { getWaveformData, droneOn, isStemPlaying } = useAudioEngine();

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;

    let animId: number;
    const waveBuf = new Uint8Array(64);
    let time = 0;

    const render = () => {
      animId = requestAnimationFrame(render);
      if (document.hidden) return;

      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      getWaveformData(waveBuf);
      time += 0.04;

      const isSoundActive = droneOn || isStemPlaying;

      ctx.lineWidth = 1.75;
      ctx.strokeStyle = isSoundActive ? 'rgba(242, 163, 58, 0.85)' : 'rgba(242, 163, 58, 0.35)';
      ctx.beginPath();

      const sliceWidth = width / waveBuf.length;
      let x = 0;

      for (let i = 0; i < waveBuf.length; i++) {
        let v = (waveBuf[i] - 128) / 128; // -1.0 to 1.0

        // If muted/idle, add subtle gentle sine motion
        if (!isSoundActive) {
          v = Math.sin(time + (i / waveBuf.length) * Math.PI * 4) * 0.14;
        }

        const y = (height / 2) + v * (height * 0.42);

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        x += sliceWidth;
      }

      ctx.lineTo(width, height / 2);
      ctx.stroke();
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [getWaveformData, droneOn, isStemPlaying]);

  return (
    <div className={`w-full overflow-hidden flex items-center ${className}`}>
      <canvas
        ref={canvasRef}
        width={600}
        height={32}
        className="w-full h-8 block"
      />
    </div>
  );
};
