import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Download, 
  Share2, 
  Copy, 
  Check, 
  Sparkles, 
  Trophy, 
  Layers, 
  Music,
  Award
} from 'lucide-react';
import { useToast } from '../common/Toast';

export type ShareCardType = 'RANK' | 'ENTRY' | 'RELEASE';

export interface ShareCardData {
  type: ShareCardType;
  title: string;
  subtitle?: string;
  userName: string;
  userUsername?: string;
  avatarUrl?: string;
  rank?: number;
  xpTier?: string;
  points?: number;
  streakDays?: number;
  genre?: string;
  credits?: string[];
}

export const ShareCardModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  data: ShareCardData;
}> = ({ isOpen, onClose, data }) => {
  const { showToast } = useToast();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Draw Card on Canvas
  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dimensions for high-res social card: 1200 x 630 (standard OG 1.91:1)
    canvas.width = 1200;
    canvas.height = 630;

    // 1. Midnight Blue to Black Gradient Background
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 630);
    bgGrad.addColorStop(0, '#05070D');
    bgGrad.addColorStop(0.5, '#0A1226');
    bgGrad.addColorStop(1, '#05070D');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 630);

    // 2. Soft Radial Glow behind card elements
    const radial = ctx.createRadialGradient(900, 200, 50, 900, 200, 450);
    radial.addColorStop(0, 'rgba(76, 125, 255, 0.25)');
    radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, 1200, 630);

    // 3. Decorative Gold Accent Border
    ctx.strokeStyle = 'rgba(242, 163, 58, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, 1136, 566);

    // Subtle inner corner accents
    ctx.fillStyle = '#F2A33A';
    const corners = [[32, 32], [1168, 32], [32, 598], [1168, 598]];
    corners.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // 4. Header: Brand Logo & Type Badge
    ctx.font = 'bold 36px "Fraunces", serif';
    ctx.fillStyle = '#F2A33A';
    ctx.fillText('SWAR • स्वर', 80, 100);

    ctx.font = '16px "Instrument Sans", sans-serif';
    ctx.fillStyle = '#8FB8FF';
    ctx.fillText('THE INDIAN ACOUSTIC COLLECTIVE', 80, 130);

    // Type Badge Pill
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.roundRect(850, 75, 260, 44, 22);
    ctx.fill();
    ctx.font = 'bold 15px "Instrument Sans", sans-serif';
    ctx.fillStyle = '#EAF0FF';
    ctx.textAlign = 'center';
    const badgeText = data.type === 'RANK' ? 'LEADERBOARD RANK' : data.type === 'ENTRY' ? 'DAILY CHALLENGE' : 'RELAY COLLECTIVE';
    ctx.fillText(badgeText, 980, 103);
    ctx.textAlign = 'left';

    // 5. Main Content by Card Type
    if (data.type === 'RANK') {
      // Big Rank Number
      ctx.font = 'bold 130px "Fraunces", serif';
      ctx.fillStyle = '#F2A33A';
      ctx.fillText(`#${data.rank || 1}`, 80, 310);

      // User details
      ctx.font = 'bold 44px "Fraunces", serif';
      ctx.fillStyle = '#EAF0FF';
      ctx.fillText(data.userName, 80, 385);

      ctx.font = '22px "Instrument Sans", sans-serif';
      ctx.fillStyle = '#93A0C4';
      ctx.fillText(`${data.xpTier || 'Maestro'} • ${data.points || 0} Season Points`, 80, 425);

      // Streak badge if available
      if (data.streakDays) {
        ctx.fillStyle = 'rgba(242, 163, 58, 0.15)';
        ctx.roundRect(80, 460, 220, 44, 12);
        ctx.fill();
        ctx.font = 'bold 16px "Instrument Sans", sans-serif';
        ctx.fillStyle = '#F2A33A';
        ctx.fillText(`🔥 ${data.streakDays} Day Daily Streak`, 100, 488);
      }
    } else if (data.type === 'ENTRY') {
      // Challenge title
      ctx.font = 'bold 44px "Fraunces", serif';
      ctx.fillStyle = '#EAF0FF';
      ctx.fillText(data.title, 80, 260);

      ctx.font = '24px "Instrument Sans", sans-serif';
      ctx.fillStyle = '#8FB8FF';
      ctx.fillText(`By ${data.userName} • ${data.genre || 'Indian Classical'}`, 80, 310);

      if (data.subtitle) {
        ctx.font = '18px "Instrument Sans", sans-serif';
        ctx.fillStyle = '#93A0C4';
        ctx.fillText(`"${data.subtitle.slice(0, 80)}"`, 80, 360);
      }

      // Points & Streak stats
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.roundRect(80, 420, 400, 80, 16);
      ctx.fill();

      ctx.font = 'bold 28px "Fraunces", serif';
      ctx.fillStyle = '#F2A33A';
      ctx.fillText(`+${data.points || 50} Points`, 110, 470);

      ctx.font = '16px "Instrument Sans", sans-serif';
      ctx.fillStyle = '#EAF0FF';
      ctx.fillText(data.streakDays ? `🔥 ${data.streakDays} Day Streak` : 'Verified Submission', 290, 470);
    } else {
      // Relay release
      ctx.font = 'bold 46px "Fraunces", serif';
      ctx.fillStyle = '#EAF0FF';
      ctx.fillText(data.title, 80, 260);

      ctx.font = '24px "Instrument Sans", sans-serif';
      ctx.fillStyle = '#A855F7';
      ctx.fillText(`Relay Master Release • ${data.genre || 'Fusion'}`, 80, 310);

      ctx.font = 'bold 18px "Instrument Sans", sans-serif';
      ctx.fillStyle = '#93A0C4';
      ctx.fillText('COLLECTIVE CO-CREDITS:', 80, 380);

      ctx.font = '20px "Instrument Sans", sans-serif';
      ctx.fillStyle = '#EAF0FF';
      const creditsStr = data.credits?.join(' • ') || data.userName;
      ctx.fillText(creditsStr.slice(0, 80), 80, 415);
    }

    // 6. Footer: Watermark & Verification
    ctx.font = '14px "Instrument Sans", sans-serif';
    ctx.fillStyle = '#93A0C4';
    ctx.fillText('Verified Real Production on SWAR Music Platform • swar.music', 80, 560);
  }, [isOpen, data]);

  const downloadCardImage = () => {
    if (!canvasRef.current) return;
    setDownloading(true);
    try {
      const dataUrl = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `swar-${data.type.toLowerCase()}-card.png`;
      link.href = dataUrl;
      link.click();
      showToast('Share card downloaded!', { type: 'success' });
    } catch {
      showToast('Failed to download card image', { type: 'error' });
    } finally {
      setDownloading(false);
    }
  };

  const copyCardToClipboard = async () => {
    if (!canvasRef.current) return;
    try {
      canvasRef.current.toBlob(async (blob) => {
        if (blob && navigator.clipboard && (window as any).ClipboardItem) {
          await navigator.clipboard.write([
            new (window as any).ClipboardItem({ 'image/png': blob })
          ]);
          setCopied(true);
          showToast('Card image copied to clipboard!', { type: 'success' });
          setTimeout(() => setCopied(false), 2000);
        } else {
          // Fallback: copy link
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          showToast('Link copied to clipboard!', { type: 'success' });
          setTimeout(() => setCopied(false), 2000);
        }
      });
    } catch {
      showToast('Could not copy to clipboard', { type: 'error' });
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl space-y-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/15 text-[var(--accent)] flex items-center justify-center">
                <Share2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-medium text-[var(--text)]">Official SWAR Share Card</h3>
                <p className="text-xs text-[var(--muted)]">Download or share your achievements and releases</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Live Canvas Preview */}
          <div className="rounded-2xl overflow-hidden border border-[var(--border)] bg-black shadow-inner flex items-center justify-center">
            <canvas
              ref={canvasRef}
              className="w-full h-auto object-contain max-h-[340px]"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <span className="text-xs text-[var(--muted)] font-mono">
              1200 × 630 High Resolution PNG
            </span>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                onClick={copyCardToClipboard}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-all"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy Image'}
              </button>

              <button
                onClick={downloadCardImage}
                disabled={downloading}
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[var(--accent)] text-black hover:opacity-90 transition-all shadow-md shadow-[var(--accent)]/20"
              >
                <Download className="w-4 h-4" />
                {downloading ? 'Generating...' : 'Download Card'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
export default ShareCardModal;