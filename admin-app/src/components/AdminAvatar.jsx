import React from 'react';
import { initialsOf } from '../utils/profile';

// Round avatar: the profile photo, or the initials on an amber gradient.
export default function AdminAvatar({ profile, size = 34, border }) {
  const common = { width: size, height: size, borderRadius: '50%', flexShrink: 0, border };
  if (profile.photo) return <img src={profile.photo} alt={profile.name} style={{ ...common, objectFit: 'cover' }} />;
  return (
    <div style={{ ...common, background: 'linear-gradient(135deg,#f59e0b,#ef4444)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: Math.round(size * 0.4) }}>
      {initialsOf(profile.name)}
    </div>
  );
}
