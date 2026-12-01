export function Loading() {
  return <div className="muted pad">Loading…</div>;
}
export function ErrorBox({ message }) {
  return <div className="error">{message}</div>;
}
export function Logo({ src, alt, size = 28 }) {
  if (!src) return <span className="logo-ph" style={{ width: size, height: size }} />;
  return <img src={src} alt={alt || ''} width={size} height={size} className="tlogo" loading="lazy" />;
}
export function Headshot({ src, alt, size = 96 }) {
  return src
    ? <img src={src} alt={alt} width={size} height={size * 0.73} className="headshot" style={{ width: size, height: size * 0.73 }} />
    : <div className="headshot ph" style={{ width: size, height: size * 0.73 }} />;
}
