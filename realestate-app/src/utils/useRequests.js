import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchAllRequests } from './requestsStore';

// The logged-in user's sell/buy requests and what they are allowed to do.
//  canSell: has an APPROVED sell request  -> may add properties
//  canBuy : has an APPROVED buy request   -> may see exact location & directions
export function useMyRequests() {
  const { currentUser } = useAuth();
  const uid = currentUser?.uid;
  const [all, setAll]         = useState([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!uid) { setAll([]); setLoading(false); return; }
    const { items } = await fetchAllRequests();
    setAll(items);
    setLoading(false);
  }, [uid]);

  useEffect(() => { refresh(); }, [refresh]);

  // RequestWatcher announces admin decisions with this event
  useEffect(() => {
    window.addEventListener('dl:requests', refresh);
    return () => window.removeEventListener('dl:requests', refresh);
  }, [refresh]);

  const mine = uid ? all.filter(r => r.userUid === uid) : [];
  const has = (type, status) => mine.some(r => r.type === type && r.status === status);
  const statusFor = type => (has(type, 'approved') ? 'approved' : has(type, 'pending') ? 'pending' : has(type, 'rejected') ? 'rejected' : 'none');

  return {
    loading, mine, refresh,
    canSell: has('sell', 'approved'),
    canBuy:  has('buy', 'approved'),
    sellStatus: statusFor('sell'),
    buyStatus:  statusFor('buy'),
  };
}
