import { useEffect } from 'react';
import { useAudioEngine } from '../context/AudioContext';
import { SWAR_CONFIG } from '../config/swarConfig';
import { useToast } from '../components/common/Toast';

export function useKeyboardSwara() {
  const { playSwara } = useAudioEngine();
  const { showToast } = useToast();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger swaras if typing in input, textarea, or contentEditable
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Don't trigger if meta/ctrl keys are held (e.g. Cmd+A, Ctrl+S)
      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      const key = e.key.toUpperCase();
      const matched = SWAR_CONFIG.audio.swaras.find(s => s.key === key);

      if (matched) {
        playSwara(matched.id);
        showToast(`${matched.name} (${matched.hindi}) — ${matched.note}`, {
          type: 'swara',
          subtext: `${matched.discipline} [Key ${matched.key}]`
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playSwara, showToast]);
}
