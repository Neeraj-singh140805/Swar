import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, tokenStorage } from '../lib/api';

interface SavedArtistsContextType {
  savedIds: string[];
  savedCount: number;
  isSaved: (id: string) => boolean;
  toggleSave: (id: string) => Promise<boolean>;
}

const SavedArtistsContext = createContext<SavedArtistsContextType | null>(null);

const STORAGE_KEY = 'swar_saved_artists';

export const SavedArtistsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedIds));
    } catch {}
  }, [savedIds]);

  const isSaved = (id: string) => savedIds.includes(id);

  const toggleSave = async (id: string): Promise<boolean> => {
    const nextSaved = !isSaved(id);
    setSavedIds(prev => {
      if (nextSaved) {
        return [...prev, id];
      } else {
        return prev.filter(item => item !== id);
      }
    });

    // If authenticated, sync with server
    if (tokenStorage.get()) {
      try {
        await api.toggleFavourite(id);
      } catch {
        // Keep optimistic update
      }
    }

    return nextSaved;
  };

  return (
    <SavedArtistsContext.Provider value={{ savedIds, savedCount: savedIds.length, isSaved, toggleSave }}>
      {children}
    </SavedArtistsContext.Provider>
  );
};

export const useSavedArtists = (): SavedArtistsContextType => {
  const ctx = useContext(SavedArtistsContext);
  if (!ctx) {
    throw new Error('useSavedArtists must be used within SavedArtistsProvider');
  }
  return ctx;
};
