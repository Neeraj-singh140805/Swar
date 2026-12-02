import React, { useState } from 'react';

export const GeneratedChallengeCover: React.FC<{ title: string; genre?: string; coverUrl?: string }> = ({ title, coverUrl }) => {
  const isCustomUpload = coverUrl && (coverUrl.startsWith('/uploads/') || coverUrl.startsWith('/api/uploads/') || coverUrl.startsWith('data:audio') || coverUrl.startsWith('blob:') || coverUrl.startsWith('http'));
  const [imgError, setImgError] = useState(!isCustomUpload);

  if (isCustomUpload && !imgError) {
    return (
      <img
        src={coverUrl}
        alt={title}
        onError={() => setImgError(true)}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
    );
  }

  // Deterministic seed from title
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash << 5) - hash + title.charCodeAt(i);
    hash |= 0;
  }
  const colorSchemes = [
    { from: '#171614', via: '#292723', to: '#1D1B18', stroke: '#B18A50' },
    { from: '#1A1816', via: '#3A2328', to: '#171614', stroke: '#F0EADF' },
    { from: '#171614', via: '#2B2620', to: '#292723', stroke: '#B18A50' },
    { from: '#201D1A', via: '#2F2326', to: '#171614', stroke: '#B18A50' }
  ];
  const scheme = colorSchemes[Math.abs(hash) % colorSchemes.length];

  const bars = Array.from({ length: 32 }, (_, i) => {
    const v = Math.abs(Math.sin((i + Math.abs(hash)) * 0.45) * 60 + Math.cos(i * 0.7) * 30);
    return Math.max(15, Math.min(85, v));
  });

  return (
    <div 
      className="w-full h-full relative overflow-hidden flex items-center justify-center select-none"
      style={{
        background: `linear-gradient(135deg, ${scheme.from} 0%, ${scheme.via} 50%, ${scheme.to} 100%)`
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(177,138,80,0.1)_0%,_transparent_70%)]" />
      <div className="flex items-center justify-center gap-1.5 px-6 w-full opacity-60 group-hover:opacity-85 transition-opacity">
        {bars.map((h, idx) => (
          <span 
            key={idx}
            className="w-1.5 rounded-full transition-all duration-300"
            style={{
              height: `${h}%`,
              backgroundColor: scheme.stroke
            }}
          />
        ))}
      </div>
    </div>
  );
};

export const GeneratedCover = GeneratedChallengeCover;
