import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Clock, CheckCircle, Send, XCircle } from 'lucide-react';

// One button that always shows the right next step for a seller / buyer:
//   sell: not approved -> "Request to sell", pending -> "pending", approved -> "Add Property"
//   buy : not approved -> "Request to buy",  pending -> "pending", approved -> "Buyer approved"
// size: 'sm' (navbar) or 'lg' (pages)
export default function ApprovalAction({ type, status, size = 'sm', addLabel = 'Add Property' }) {
  const lg = size === 'lg';
  const base = {
    textDecoration: 'none', borderRadius: 50, fontWeight: lg ? 700 : 600, whiteSpace: 'nowrap',
    display: 'inline-flex', alignItems: 'center', gap: lg ? 8 : 5,
    padding: lg ? '12px 24px' : '7px 16px', fontSize: lg ? '1rem' : '0.88rem',
  };
  const gradient = { ...base, background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', ...(lg ? { boxShadow: '0 8px 20px rgba(245,158,11,0.3)' } : {}) };
  const iconSize = lg ? 18 : 14;

  if (type === 'sell' && status === 'approved') {
    return <Link to="/add-listing" style={gradient}><Plus size={iconSize} /> {addLabel}</Link>;
  }
  if (type === 'buy' && status === 'approved') {
    return (
      <Link to="/listings" style={{ ...base, background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.5)', color: '#22c55e' }}>
        <CheckCircle size={iconSize} /> Buyer approved
      </Link>
    );
  }
  if (status === 'pending') {
    return (
      <Link to={`/contact?type=${type}`} title="Waiting for admin approval"
        style={{ ...base, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.5)', color: '#f59e0b' }}>
        <Clock size={iconSize} /> {type === 'sell' ? 'Sell' : 'Buy'} request pending
      </Link>
    );
  }
  if (status === 'rejected') {
    return (
      <Link to={`/contact?type=${type}`} title="The admin did not approve your request. Tap to send a new one."
        style={{ ...base, background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.55)', color: '#ef4444' }}>
        <XCircle size={iconSize} /> {type === 'sell' ? 'Sell' : 'Buy'} request rejected{lg ? ' · send again' : ''}
      </Link>
    );
  }
  return (
    <Link to={`/contact?type=${type}`} style={type === 'buy' ? { ...gradient, background: 'linear-gradient(135deg,#3b82f6,#8b5cf6)' } : gradient}>
      <Send size={iconSize} /> {type === 'sell' ? 'Request to sell' : 'Request to buy'}
    </Link>
  );
}
