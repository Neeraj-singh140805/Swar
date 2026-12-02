import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Send, 
  Square, 
  Paperclip, 
  RotateCcw, 
  Maximize2, 
  Minimize2, 
  Clock, 
  Sparkles, 
  Plus, 
  Music,
  Disc,
  AlertCircle,
  Activity
} from 'lucide-react';
import { useSetuChat } from '../useSetuChat';
import { SetuArtistCard } from './SetuArtistCard';
import { SetuProposalCard } from './SetuProposalCard';
import { SetuAudioCard } from './SetuAudioCard';
import { SetuHistoryDrawer } from './SetuHistoryDrawer';
import type { SetuOrbState } from '../../../components/3d/SetuSoundOrb3D';

const SetuSoundOrb3D = React.lazy(() => 
  import('../../../components/3d/SetuSoundOrb3D').then(m => ({ default: m.SetuSoundOrb3D }))
);

interface SetuChatPanelProps {
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Find me a Hindi vocalist who specializes in indie and Sufi music',
  'Help me write lyrics and rhymes for an indie acoustic song',
  'Draft a structured collaboration proposal for a cross-genre track',
  'What are standard stem delivery formats and 50/50 royalty splits?'
];

export const SetuChatPanel: React.FC<SetuChatPanelProps> = ({ onClose }) => {
  const {
    messages,
    isStreaming,
    currentToolStatus,
    conversationId,
    conversations,
    isHistoryOpen,
    isAudioAnalyzing,
    error,
    setIsHistoryOpen,
    sendMessage,
    stopGeneration,
    confirmAction,
    cancelAction,
    uploadAndAnalyzeAudio,
    startNewChat,
    loadConversation,
    deleteConversation
  } = useSetuChat();

  const [input, setInput] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [showVisualStage, setShowVisualStage] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Derive the 5-state 3D Orb visual condition directly from chat events
  const orbState: SetuOrbState = error
    ? 'error'
    : currentToolStatus || isAudioAnalyzing
    ? 'thinking'
    : isStreaming
    ? 'responding'
    : isInputFocused
    ? 'listening'
    : 'idle';

  // Automatically show the visual stage when SETU is actively thinking or responding
  useEffect(() => {
    if (isStreaming || isAudioAnalyzing || currentToolStatus) {
      setShowVisualStage(true);
    }
  }, [isStreaming, isAudioAnalyzing, currentToolStatus]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentToolStatus, isStreaming]);

  // Handle send
  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    const text = input;
    setInput('');
    sendMessage(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadAndAnalyzeAudio(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Helper to format basic markdown-like content safely
  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-bold text-white">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={i} className="px-1.5 py-0.5 rounded bg-[#171614] font-mono text-[11px] text-[#B18A50] border border-[#F0EADF]/12">
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={i} className="italic text-slate-200">{part.slice(1, -1)}</em>;
      }
      return part;
    });
  };

  const renderMessageContent = (content: string) => {
    const paragraphs = content.split('\n\n');
    return paragraphs.map((para, pIdx) => {
      if (para.startsWith('> ')) {
        return (
          <blockquote key={pIdx} className="border-l-2 border-[#B18A50] pl-3 py-1.5 my-2 bg-[#292723] text-[#F0EADF]/90 italic rounded-r text-xs">
            {renderInline(para.replace(/^>\s*/, ''))}
          </blockquote>
        );
      }

      if (para.startsWith('- ') || para.startsWith('* ')) {
        const items = para.split(/\n[-*]\s+/).map(it => it.replace(/^[-*]\s+/, ''));
        return (
          <ul key={pIdx} className="list-disc list-inside space-y-1 my-1.5 text-slate-300">
            {items.map((item, idx) => (
              <li key={idx} className="leading-relaxed">{renderInline(item)}</li>
            ))}
          </ul>
        );
      }

      return (
        <p key={pIdx} className="my-1.5 leading-relaxed first:mt-0 last:mb-0">
          {renderInline(para)}
        </p>
      );
    });
  };

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex flex-col bg-[#171614] text-[#F0EADF] rounded-2xl border border-[#F0EADF]/14 shadow-studio-lg overflow-hidden transition-all duration-300 ${
        isExpanded
          ? 'w-[95vw] md:w-[700px] h-[85vh] max-h-[820px]'
          : 'w-[95vw] sm:w-[460px] h-[82vh] max-h-[660px]'
      }`}
    >
      {/* Past Conversations Drawer */}
      <SetuHistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        conversations={conversations}
        activeConversationId={conversationId}
        onSelectConversation={loadConversation}
        onNewChat={startNewChat}
        onDeleteConversation={deleteConversation}
      />

      {/* Header with 3D Sound Orb Visualizer */}
      <div className="px-4 py-3 bg-[#292723] text-[#F0EADF] flex items-center justify-between border-b border-[#F0EADF]/10 shrink-0">
        <div className="flex items-center gap-3">
          {/* Header 3D Mini-Orb */}
          <div 
            onClick={() => setShowVisualStage(prev => !prev)}
            className="w-10 h-10 rounded-full bg-[#171614] border border-[#B18A50]/50 flex items-center justify-center relative overflow-hidden cursor-pointer hover:border-[#B18A50] transition-colors"
            title="Click to toggle 3D Sound Orb visualizer"
          >
            <React.Suspense fallback={<div className="w-5 h-5 rounded-full border border-[#B18A50] border-t-transparent animate-spin" />}>
              <SetuSoundOrb3D size={40} state={orbState} interactive={false} />
            </React.Suspense>
            <span className={`absolute top-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#292723] ${
              orbState === 'error' ? 'bg-[#B35252]' : orbState === 'responding' ? 'bg-[#B18A50] animate-ping' : 'bg-[#B18A50]'
            }`} />
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-serif font-bold text-sm text-[#F0EADF] tracking-wide">SETU</h3>
              <span className="text-[11px] text-[#B18A50] font-devanagari">(सेतु)</span>
              <span className="px-1.5 py-0.5 bg-[#713D48]/30 text-[#F0EADF] text-[9px] font-mono font-bold rounded border border-[#713D48]/60">
                STUDIO GUIDE
              </span>
            </div>
            <p className="text-[10px] text-[#8C8981]">
              Music Collaboration & Creative Assistant
            </p>
          </div>
        </div>

        {/* Header Controls */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowVisualStage(prev => !prev)}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${showVisualStage ? 'bg-[#713D48]/35 text-[#F0EADF]' : 'text-[#8C8981] hover:text-[#F0EADF] hover:bg-[#171614]/60'}`}
            title="Toggle 3D Sound Orb stage"
          >
            <Activity className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsHistoryOpen(prev => !prev)}
            className="p-1.5 rounded-lg text-swar-muted hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            title="Past conversations"
          >
            <Clock className="w-4 h-4" />
          </button>

          <button
            onClick={startNewChat}
            className="p-1.5 rounded-lg text-swar-muted hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            title="New session"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsExpanded(prev => !prev)}
            className="p-1.5 rounded-lg text-swar-muted hover:text-white hover:bg-white/[0.05] transition-colors hidden sm:block cursor-pointer"
            title={isExpanded ? 'Collapse width' : 'Expand width'}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-swar-muted hover:text-white hover:bg-white/[0.05] transition-colors ml-1 cursor-pointer"
            title="Close SETU"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Sound Orb Visualizer Stage (Collapsible) */}
      {showVisualStage && (
        <div className="bg-[#1E1C19] p-4 flex flex-col items-center justify-center border-b border-[#F0EADF]/10 transition-all duration-300 relative overflow-hidden">
          <button 
            onClick={() => setShowVisualStage(false)}
            className="absolute top-2 right-2 text-[#8C8981] hover:text-[#F0EADF] text-xs p-1 cursor-pointer"
            title="Hide stage"
          >
            <X size={14} />
          </button>
          
          <div className="relative">
            <React.Suspense fallback={<div className="w-16 h-16 rounded-full border-2 border-[#B18A50] border-t-transparent animate-spin my-6" />}>
              <SetuSoundOrb3D size={135} state={orbState} interactive={true} showStatusLabel={true} />
            </React.Suspense>
          </div>
          <p className="text-[10px] font-sans text-[#8C8981] mt-1">
            {orbState === 'idle' && 'Acoustic core resting & attentive'}
            {orbState === 'listening' && 'Listening to input stream & frequencies...'}
            {orbState === 'thinking' && 'Synthesizing musical context & artist graph...'}
            {orbState === 'responding' && 'Streaming harmonic advice & collaboration data...'}
            {orbState === 'error' && 'Harmonic anomaly detected — please retry'}
          </p>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#171614]">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} animate-fade-in`}
            >
              {/* Message Bubble */}
              <div
                className={`max-w-[88%] p-3.5 rounded-xl text-xs ${
                  isUser
                    ? 'bg-[#F0EADF] text-[#171614] rounded-tr-xs font-semibold'
                    : 'bg-[#292723] border border-[#F0EADF]/10 text-[#F0EADF] rounded-tl-xs'
                }`}
              >
                {/* Text Content */}
                {renderMessageContent(msg.content)}

                {/* Inlined Matched Artist Cards */}
                {msg.artistCards && msg.artistCards.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-[#F0EADF]/10 space-y-2">
                    <div className="text-[11px] font-semibold text-[#B18A50] uppercase tracking-wider mb-1 flex items-center gap-1">
                      <Music className="w-3 h-3 text-[#B18A50]" />
                      <span>Matching Musicians in SWAR ({msg.artistCards.length})</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {msg.artistCards.map(artist => (
                        <SetuArtistCard
                          key={artist.id}
                          artist={artist}
                          onDraftProposal={(username) => {
                            sendMessage(`Draft a collaboration proposal to @${username} for an indie sufi track`);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Inlined Consequential Action Review Card */}
                {msg.pendingAction && (
                  <SetuProposalCard
                    action={msg.pendingAction}
                    onConfirm={confirmAction}
                    onCancel={cancelAction}
                  />
                )}

                {/* Inlined Audio Intelligence Card */}
                {msg.audioAnalysis && (
                  <SetuAudioCard analysis={msg.audioAnalysis} />
                )}

                {/* Streaming Typing Indicator */}
                {msg.isStreaming && !msg.content && (
                  <div className="flex items-center gap-1.5 py-1 text-[#8C8981]">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#B18A50] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1.5 h-1.5 rounded-full bg-[#B18A50] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1.5 h-1.5 rounded-full bg-[#B18A50] animate-bounce" style={{ animationDelay: '300ms' }} />
                    <span className="text-[11px] text-[#B18A50] ml-1 font-mono">SETU is composing...</span>
                  </div>
                )}

                {/* Error Banner if generation failed */}
                {msg.error && (
                  <div className="mt-1.5 p-2 rounded-xl bg-[#713D48]/25 border border-[#713D48] text-[#F0EADF] text-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <AlertCircle size={14} className="shrink-0 text-[#B18A50]" />
                      <span>{msg.error}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Tool Execution Status Badge */}
        {currentToolStatus && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#292723] border border-[#B18A50]/35 rounded-full w-fit text-[11px] text-[#B18A50] font-medium">
            <Sparkles className="w-3 h-3 text-[#B18A50]" />
            <span>{currentToolStatus}</span>
          </div>
        )}

        {/* Audio Analyzing Indicator */}
        {isAudioAnalyzing && (
          <div className="flex items-center gap-2 p-3 bg-[#292723] border border-[#B18A50]/35 rounded-xl text-xs text-[#F0EADF] font-medium">
            <Disc className="w-4 h-4 animate-spin text-[#B18A50]" />
            <span>Analyzing audio harmonics and tempo via Librosa engine...</span>
          </div>
        )}

        {/* Global Error Banner */}
        {error && (
          <div className="p-2.5 bg-[#713D48]/25 border border-[#713D48] rounded-xl text-xs text-[#F0EADF] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#B18A50] shrink-0 mt-0.5" />
            <div className="flex-1">
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Welcome State Quick Chips */}
        {messages.length === 1 && (
          <div className="pt-2">
            <p className="text-[11px] font-sans font-semibold text-[#8C8981] mb-2">
              Suggested creative directions:
            </p>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => sendMessage(prompt)}
                  className="p-2.5 bg-[#292723] hover:bg-[#32302B] text-[#F0EADF] text-left rounded-xl border border-[#F0EADF]/10 text-xs transition-colors hover:border-[#B18A50]/50 cursor-pointer"
                >
                  <span className="text-[#B18A50] font-serif mr-1.5">✦</span>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar & Footer */}
      <div className="p-3 bg-[#1E1C19] border-t border-[#F0EADF]/10 shrink-0">
        {/* Hidden Audio File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".wav,.mp3,audio/wav,audio/mpeg,audio/mp3"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="flex items-end gap-2 bg-[#292723] border border-[#F0EADF]/12 rounded-xl p-2 focus-within:border-[#B18A50] transition-colors">
          {/* Audio Upload Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isStreaming || isAudioAnalyzing}
            className="p-2 rounded-lg text-[#8C8981] hover:text-[#F0EADF] hover:bg-[#171614] transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
            title="Upload audio stem (WAV/MP3) for analysis"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
            onKeyDown={handleKeyDown}
            placeholder="Ask SETU (e.g. 'Find a Sufi singer' or 'Draft proposal to @artist')..."
            rows={1}
            disabled={isStreaming}
            className="flex-1 bg-transparent border-0 resize-none text-xs text-[#F0EADF] placeholder-[#8C8981] focus:outline-none max-h-24 py-1 leading-relaxed"
          />

          {/* Send / Stop Action */}
          {isStreaming ? (
            <button
              onClick={stopGeneration}
              className="p-2 bg-[#713D48] hover:bg-[#864956] text-[#F0EADF] rounded-lg transition-colors shrink-0 cursor-pointer"
              title="Stop generation"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
            </button>
          ) : (
            <button
              onClick={handleSend}
              disabled={!input.trim()}
              className="p-2 bg-[#F0EADF] hover:bg-[#E2DACB] text-[#171614] rounded-lg transition-colors active:scale-95 shrink-0 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="Send message"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Safety Disclaimer Footer */}
        <p className="text-[10px] text-center text-swar-muted mt-2 font-sans">
          SETU advises on music craft & collaboration. Consequential proposals always require your confirmation.
        </p>
      </div>
    </div>
  );
};
