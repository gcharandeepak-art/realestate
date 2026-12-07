import React from 'react';

// Shows the user's photo if they have one, otherwise their initials.
export default function Avatar({ user, size = 36, gradient = '#f59e0b,#ef4444', border, style }) {
  const initials = user?.name
    ? user.name.trim().split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  const base = {
    width: size, height: size, borderRadius: '50%', flexShrink: 0,
    border: border || 'none', overflow: 'hidden',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxSizing: 'border-box', ...style,
  };

  if (user?.photo) {
    return (
      <div style={base}>
        <img src={user.photo} alt={user.name || 'profile'} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
      </div>
    );
  }

  return (
    <div style={{ ...base, background: `linear-gradient(135deg,${gradient})`, color: 'white', fontWeight: 700, fontSize: Math.round(size * 0.36) }}>
      {initials}
    </div>
  );
}
