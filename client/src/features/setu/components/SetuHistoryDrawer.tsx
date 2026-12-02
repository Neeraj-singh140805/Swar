import React from 'react';
import { MessageSquare, Plus, Trash2, X, Clock } from 'lucide-react';
import { SetuConversationSummary } from '../types';

interface SetuHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: SetuConversationSummary[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
}

export const SetuHistoryDrawer: React.FC<SetuHistoryDrawerProps> = ({
  isOpen,
  onClose,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation
}) => {
  if (!isOpen) return null;

  return (
    <div className="absolute inset-0 bg-[#171614] z-30 flex flex-col rounded-2xl overflow-hidden border border-[#F0EADF]/14 shadow-studio-lg animate-fade-in text-[#F0EADF]">
      {/* Header */}
      <div className="p-4 border-b border-[#F0EADF]/10 bg-[#292723] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#B18A50]" />
          <h3 className="font-serif font-bold text-sm text-[#F0EADF]">
            Past Conversations
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-[#8C8981] hover:text-[#F0EADF] hover:bg-[#171614] transition-colors cursor-pointer"
          title="Close history"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* New Session Button */}
      <div className="p-3 border-b border-[#F0EADF]/10">
        <button
          onClick={() => {
            onNewChat();
            onClose();
          }}
          className="w-full py-2.5 px-3 bg-[#F0EADF] hover:bg-[#E2DACB] text-[#171614] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Creative Session</span>
        </button>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 bg-[#171614]">
        {conversations.length === 0 ? (
          <div className="text-center py-10 px-4 text-[#8C8981]">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#B18A50]" />
            <p className="text-xs font-medium">No past conversations yet.</p>
            <p className="text-[11px] mt-1 text-[#8C8981]/80">
              Start chatting with SETU to discover musicians or craft lyrics.
            </p>
          </div>
        ) : (
          conversations.map(conv => {
            const isActive = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                onClick={() => {
                  onSelectConversation(conv.id);
                  onClose();
                }}
                className={`group flex items-center justify-between p-2.5 rounded-xl text-xs cursor-pointer border transition-colors ${
                  isActive
                    ? 'bg-[#713D48]/30 border-[#B18A50]/50 text-[#F0EADF] font-medium'
                    : 'bg-[#292723] hover:bg-[#32302B] border-[#F0EADF]/10 text-[#F0EADF]/80 hover:text-[#F0EADF]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#B18A50]' : 'text-[#8C8981]'}`} />
                  <span className="truncate">
                    {conv.title || 'Untitled Session'}
                  </span>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm('Delete this conversation history?')) {
                      onDeleteConversation(conv.id);
                    }
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 text-swar-muted hover:text-rose-400 rounded transition-all shrink-0 cursor-pointer"
                  title="Delete conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
