import { useState, useEffect, useRef, useCallback } from 'react';
import { tokenStorage, apiUrl } from '../../lib/api';
import { SetuMessageItem, SetuConversationSummary, PendingActionCard, AudioAnalysisCard } from './types';

const INITIAL_WELCOME_MESSAGE: SetuMessageItem = {
  id: 'welcome-msg',
  role: 'assistant',
  content: `Namaste! I am **SETU (सेतु)**, your intelligent music collaboration assistant on **SWAR**.\n\nWhether you're looking for the perfect collaborator, exploring lyrics and meter, analyzing audio stems, or drafting collaboration proposals with fair royalty splits—I am here to assist your creative collective.\n\nHow can I help you today?`,
  timestamp: new Date().toISOString()
};

export function useSetuChat() {
  const [messages, setMessages] = useState<SetuMessageItem[]>([INITIAL_WELCOME_MESSAGE]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentToolStatus, setCurrentToolStatus] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<SetuConversationSummary[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAudioAnalyzing, setIsAudioAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Load conversation history on mount
  const fetchConversations = useCallback(async () => {
    const token = tokenStorage.get();
    if (!token) return;

    try {
      const res = await fetch(apiUrl('/api/setu/conversations'), {
        credentials: 'include',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          setConversations(data.data);
        }
      }
    } catch {
      // Ignore background fetch error
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Send a message to SETU with POST SSE streaming
  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;

    setError(null);
    setCurrentToolStatus(null);

    const userMessage: SetuMessageItem = {
      id: `usr_${Date.now()}`,
      role: 'user',
      content: content.trim(),
      timestamp: new Date().toISOString()
    };

    const assistantMsgId = `ast_${Date.now()}`;
    const initialAssistantMessage: SetuMessageItem = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      isStreaming: true
    };

    setMessages(prev => [...prev, userMessage, initialAssistantMessage]);
    setIsStreaming(true);

    const token = tokenStorage.get();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch(apiUrl('/api/setu/chat/stream'), {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({
          message: content.trim(),
          conversationId: conversationId || undefined
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({ message: 'Server communication error' }));
        throw new Error(errJson.message || `Request failed with status ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No streaming response body available');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          if (!evt.trim()) continue;

          let eventType = 'message';
          let dataStr = '';

          const lines = evt.split('\n');
          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventType = line.replace('event:', '').trim();
            } else if (line.startsWith('data:')) {
              dataStr = line.replace('data:', '').trim();
            }
          }

          if (!dataStr) continue;

          try {
            const data = JSON.parse(dataStr);

            if (eventType === 'token') {
              setMessages(prev => prev.map(msg => {
                if (msg.id === assistantMsgId) {
                  return {
                    ...msg,
                    content: msg.content + data.content
                  };
                }
                return msg;
              }));
            } else if (eventType === 'tool_start') {
              const label = data.toolName === 'search_musicians'
                ? 'Searching the SWAR collective...'
                : data.toolName === 'draft_collaboration_proposal'
                ? 'Drafting collaboration proposal...'
                : `Executing ${data.toolName}...`;
              setCurrentToolStatus(label);
            } else if (eventType === 'tool_result') {
              setCurrentToolStatus(null);
              if (data.toolName === 'search_musicians' && data.data?.results) {
                setMessages(prev => prev.map(msg => {
                  if (msg.id === assistantMsgId) {
                    return {
                      ...msg,
                      artistCards: data.data.results
                    };
                  }
                  return msg;
                }));
              }
            } else if (eventType === 'pending_action') {
              setMessages(prev => prev.map(msg => {
                if (msg.id === assistantMsgId) {
                  return {
                    ...msg,
                    pendingAction: data
                  };
                }
                return msg;
              }));
            } else if (eventType === 'done') {
              if (data.conversationId) {
                setConversationId(data.conversationId);
              }
              setMessages(prev => prev.map(msg => {
                if (msg.id === assistantMsgId) {
                  return {
                    ...msg,
                    isStreaming: false
                  };
                }
                return msg;
              }));
            } else if (eventType === 'error') {
              setError(data.message || 'Stream processing error');
            }
          } catch {
            // Ignore parse errors on individual SSE chunks
          }
        }
      }

      // Mark streaming complete
      setMessages(prev => prev.map(msg => {
        if (msg.id === assistantMsgId) {
          return { ...msg, isStreaming: false };
        }
        return msg;
      }));

      // Refresh conversations list in background
      fetchConversations();

    } catch (err: any) {
      if (err.name === 'AbortError') {
        setMessages(prev => prev.map(msg => {
          if (msg.id === assistantMsgId) {
            return {
              ...msg,
              content: msg.content + '\n\n*(Generation stopped)*',
              isStreaming: false
            };
          }
          return msg;
        }));
      } else {
        setError(err.message || 'Error communicating with SETU.');
        setMessages(prev => prev.map(msg => {
          if (msg.id === assistantMsgId) {
            return {
              ...msg,
              error: err.message,
              isStreaming: false
            };
          }
          return msg;
        }));
      }
    } finally {
      setIsStreaming(false);
      setCurrentToolStatus(null);
      abortControllerRef.current = null;
    }
  }, [conversationId, isStreaming, fetchConversations]);

  // Stop active generation
  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setCurrentToolStatus(null);
  }, []);

  // Confirm Consequential Pending Action (Send Collab Request)
  const confirmAction = useCallback(async (actionId: string, idempotencyKey?: string) => {
    const token = tokenStorage.get();
    if (!token) {
      setError('Please sign in to confirm this proposal.');
      return;
    }

    try {
      const res = await fetch(apiUrl(`/api/setu/actions/${actionId}/confirm`), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ idempotencyKey })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Confirmation failed');
      }

      // Update proposal status in message cards
      setMessages(prev => prev.map(msg => {
        if (msg.pendingAction?.id === actionId) {
          return {
            ...msg,
            pendingAction: {
              ...msg.pendingAction,
              status: 'CONFIRMED'
            }
          };
        }
        return msg;
      }));

      // Append confirmation note
      const notice: SetuMessageItem = {
        id: `conf_${Date.now()}`,
        role: 'assistant',
        content: `✅ **Proposal Successfully Dispatched!** \n\nYour collaboration proposal has been officially sent to **@${data.data?.recipientUsername || 'the artist'}**. They have been notified on SWAR. You can track this and other invitations anytime in your [Collaborations Dashboard](/dashboard/collaborations).`,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, notice]);

    } catch (err: any) {
      setError(err.message || 'Failed to dispatch proposal');
    }
  }, []);

  // Cancel / Dismiss Pending Action
  const cancelAction = useCallback(async (actionId: string) => {
    setMessages(prev => prev.map(msg => {
      if (msg.pendingAction?.id === actionId) {
        return {
          ...msg,
          pendingAction: {
            ...msg.pendingAction,
            status: 'CANCELLED'
          }
        };
      }
      return msg;
    }));
  }, []);

  // Upload and analyze audio file (WAV / MP3)
  const uploadAndAnalyzeAudio = useCallback(async (file: File) => {
    if (isAudioAnalyzing) return;

    if (file.size > 15 * 1024 * 1024) {
      setError('Audio file exceeds the maximum 15MB limit. Please upload a smaller snippet or MP3/WAV bounce.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'wav' && ext !== 'mp3') {
      setError('Only WAV and MP3 audio files are currently supported for acoustic harmonic analysis.');
      return;
    }

    setIsAudioAnalyzing(true);
    setError(null);

    // 1. Convert to Base64
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        const b64 = result.split(',')[1] || result;
        resolve(b64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const userPrompt: SetuMessageItem = {
      id: `audio_req_${Date.now()}`,
      role: 'user',
      content: `Uploaded audio stem for analysis: **${file.name}** (${(file.size / (1024 * 1024)).toFixed(1)} MB)`,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userPrompt]);

    const token = tokenStorage.get();
    try {
      const res = await fetch(apiUrl('/api/setu/analyze-audio'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          filename: file.name,
          audioBase64: base64
        })
      });

      const analysisData: AudioAnalysisCard = await res.json();
      if (!res.ok || !analysisData.success) {
        throw new Error(analysisData.error || 'Audio analysis failed.');
      }

      // Add assistant analysis message
      const assistantAnalysisMsg: SetuMessageItem = {
        id: `audio_res_${Date.now()}`,
        role: 'assistant',
        content: `I've analyzed your audio track **${file.name}** using our Librosa acoustic engine.\n\nTake a look at the detected musical features, harmonic key candidates, and acoustic timbre below:`,
        timestamp: new Date().toISOString(),
        audioAnalysis: analysisData
      };

      setMessages(prev => [...prev, assistantAnalysisMsg]);

    } catch (err: any) {
      setError(err.message || 'Audio analysis failed.');
      setMessages(prev => [...prev, {
        id: `audio_err_${Date.now()}`,
        role: 'assistant',
        content: `I encountered an issue analyzing **${file.name}**: ${err.message}`,
        timestamp: new Date().toISOString(),
        error: err.message
      }]);
    } finally {
      setIsAudioAnalyzing(false);
    }
  }, [isAudioAnalyzing]);

  // Start new clean chat session
  const startNewChat = useCallback(() => {
    stopGeneration();
    setConversationId(null);
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setError(null);
    setIsHistoryOpen(false);
  }, [stopGeneration]);

  // Load an existing past conversation
  const loadConversation = useCallback(async (id: string) => {
    const token = tokenStorage.get();
    if (!token) return;

    stopGeneration();
    setError(null);

    try {
      const res = await fetch(apiUrl(`/api/setu/conversations/${id}`), {
        credentials: 'include',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.data) {
          setConversationId(data.data.id);
          const rawMsgs = data.data.messages || [];
          if (rawMsgs.length > 0) {
            const mapped: SetuMessageItem[] = rawMsgs.map((m: any) => ({
              id: m.id,
              role: m.role.toLowerCase() as any,
              content: m.content,
              timestamp: m.createdAt
            }));
            setMessages(mapped);
          } else {
            setMessages([INITIAL_WELCOME_MESSAGE]);
          }
          setIsHistoryOpen(false);
        }
      }
    } catch (err: any) {
      setError('Failed to load past conversation.');
    }
  }, [stopGeneration]);

  // Delete conversation
  const deleteConversation = useCallback(async (id: string) => {
    const token = tokenStorage.get();
    if (!token) return;

    try {
      const res = await fetch(apiUrl(`/api/setu/conversations/${id}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setConversations(prev => prev.filter(c => c.id !== id));
        if (conversationId === id) {
          startNewChat();
        }
      }
    } catch {
      // Ignore
    }
  }, [conversationId, startNewChat]);

  return {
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
  };
}
