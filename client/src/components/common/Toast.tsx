import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, Sparkles, X } from 'lucide-react';

interface ToastMessage {
  id: string;
  text: string;
  type?: 'success' | 'info' | 'error' | 'swara';
  subtext?: string;
}

interface ToastContextType {
  showToast: (text: string, options?: { type?: 'success' | 'info' | 'error' | 'swara'; subtext?: string }) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, options?: { type?: 'success' | 'info' | 'error' | 'swara'; subtext?: string }) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = {
      id,
      text,
      type: options?.type || 'info',
      subtext: options?.subtext
    };

    setToasts(prev => [...prev.slice(-3), newToast]); // keep max 4 toasts

    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3400);
  }, []);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      
      {/* Toast Notification Stack */}
      <div className="fixed bottom-6 left-6 z-[9999] pointer-events-none flex flex-col gap-2.5 max-w-sm w-full">
        <AnimatePresence mode="popLayout">
          {toasts.map(toast => {
            const isSwara = toast.type === 'swara';
            const isSuccess = toast.type === 'success';
            const isError = toast.type === 'error';

            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 24, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className={`pointer-events-auto p-3.5 rounded-2xl shadow-xl border backdrop-blur-md flex items-center justify-between gap-3 text-xs ${
                  isSwara
                    ? 'bg-[var(--swar-surface)] text-[var(--swar-text)] border-[var(--swar-accent)]/40'
                    : isSuccess
                    ? 'bg-[var(--swar-surface)] text-[var(--swar-text)] border-[var(--swar-success)]/40'
                    : isError
                    ? 'bg-rose-950 text-rose-100 border-rose-800'
                    : 'bg-[var(--swar-surface)] text-[var(--swar-text)] border-[var(--swar-border)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="shrink-0">
                    {isSwara ? (
                      <span className="w-6 h-6 rounded-full bg-swar-orange text-white flex items-center justify-center font-devanagari font-bold text-xs">
                        स्वर
                      </span>
                    ) : isSuccess ? (
                      <CheckCircle2 size={16} className="text-emerald-400" />
                    ) : isError ? (
                      <AlertCircle size={16} className="text-rose-400" />
                    ) : (
                      <Sparkles size={16} className="text-swar-orange" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold leading-tight truncate">{toast.text}</p>
                    {toast.subtext && (
                      <p className="text-[11px] opacity-75 font-mono mt-0.5 truncate">{toast.subtext}</p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => removeToast(toast.id)}
                  className="opacity-60 hover:opacity-100 p-1 rounded-md transition-opacity shrink-0"
                >
                  <X size={13} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
};
