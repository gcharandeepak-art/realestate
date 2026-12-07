import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

// Saved listings are stored per user (by email) in localStorage.
const keyFor = (email) => `dl_saved_${(email || 'guest').toLowerCase()}`;

function read(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function useFavorites() {
  const { currentUser } = useAuth();
  const key = keyFor(currentUser?.email);
  const [ids, setIds] = useState(() => read(key));

  useEffect(() => { setIds(read(key)); }, [key]);

  const toggle = useCallback((id) => {
    setIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      localStorage.setItem(key, JSON.stringify(next));
      return next;
    });
  }, [key]);

  const isSaved = useCallback((id) => ids.includes(id), [ids]);

  return { savedIds: ids, isSaved, toggle };
}
