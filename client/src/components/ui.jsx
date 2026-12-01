import { useEffect, useState } from 'react';

export function Loading() {
  return <div className="muted pad">Loading…</div>;
}
export function ErrorBox({ message }) {
  return <div className="error">{message}</div>;
}
export function Logo({ src, alt, size = 28 }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return <span className="logo-ph" style={{ width: size, height: size }} />;
  return <img src={src} alt={alt || ''} width={size} height={size} className="tlogo" loading="lazy" onError={() => setBroken(true)} />;
}
// Player photo with a clean initials fallback if there's no photo or it fails to load
export function Headshot({ src, alt, size = 96 }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  const box = { width: size, height: size * 0.73 };
  if (!src || broken) {
    const initials = (alt || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('');
    return <div className="headshot ph" style={{ ...box, fontSize: size * 0.28 }} aria-label={alt}>{initials}</div>;
  }
  return <img src={src} alt={alt} width={size} height={size * 0.73} className="headshot" style={box} onError={() => setBroken(true)} />;
}
