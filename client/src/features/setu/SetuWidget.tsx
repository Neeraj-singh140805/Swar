import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { SetuChatPanel } from './components/SetuChatPanel';
import { tokenStorage } from '../../lib/api';

const SetuSoundOrb3D = React.lazy(() => 
  import('../../components/3d/SetuSoundOrb3D').then(m => ({ default: m.SetuSoundOrb3D }))
);

export const SetuWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const currentUser = tokenStorage.getUser();

  return (
    <>
      {/* Floating Launcher Button with 3D Ambient Sound Orb */}
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 group">
          {/* Tooltip Badge */}
          <div className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 bg-[#292723] text-[#F0EADF] text-xs font-semibold rounded-full shadow-studio-md opacity-0 group-hover:opacity-100 transition-all duration-200 pointer-events-none translate-x-1 group-hover:translate-x-0 border border-[#F0EADF]/12">
            <Sparkles className="w-3.5 h-3.5 text-[#B18A50]" />
            <span>Chat with SETU</span>
          </div>

          {/* 3D Orb Launcher */}
          <button
            onClick={() => setIsOpen(true)}
            aria-label="Open SETU Collaboration Assistant"
            className="relative w-16 h-16 rounded-full bg-[#171614] text-[#F0EADF] shadow-studio-lg flex items-center justify-center border border-[#B18A50]/60 hover:border-[#B18A50] hover:scale-105 active:scale-95 transition-all duration-300 group-focus:ring-2 group-focus:ring-[#B18A50]/40 overflow-hidden cursor-pointer"
          >
            {/* Embedded 3D Sound Orb (Lazy Loaded) */}
            <div className="w-full h-full flex items-center justify-center pointer-events-none">
              <React.Suspense fallback={<div className="w-8 h-8 rounded-full border-2 border-[#B18A50] border-t-transparent animate-spin" />}>
                <SetuSoundOrb3D size={58} state="idle" interactive={false} />
              </React.Suspense>
            </div>

            {/* Glyph overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none bg-black/20">
              <span className="font-serif font-bold text-lg text-[#F0EADF] leading-none select-none">
                स
              </span>
              <span className="text-[7.5px] font-mono tracking-widest text-[#B18A50] uppercase font-bold mt-0.5">
                SETU
              </span>
            </div>

            {/* Subtle Brass Status Indicator */}
            <span className="absolute top-1 right-1 w-3 h-3 bg-[#B18A50] rounded-full border-2 border-[#171614]" />
          </button>
        </div>
      )}

      {/* Expandable Chat Panel */}
      {isOpen && (
        <SetuChatPanel onClose={() => setIsOpen(false)} />
      )}
    </>
  );
};
