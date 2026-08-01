function FloatingBooks({ style, delay = 0, scale = 1 }) {
  return (
    <div
      className="absolute pointer-events-none select-none animate-float"
      style={{ animationDelay: `${delay}s`, ...style }}
    >
      <svg width={44 * scale} height={44 * scale} viewBox="0 0 48 48" fill="none">
        <rect x="8" y="4" width="26" height="36" rx="3" fill="#4c1d95" stroke="#7c3aed" strokeWidth="1.5" />
        <rect x="8" y="4" width="6" height="36" rx="3" fill="#6d28d9" />
        <line x1="18" y1="14" x2="30" y2="14" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="18" y1="19" x2="30" y2="19" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="18" y1="24" x2="26" y2="24" stroke="#a78bfa" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M26 34l3-3 3 3" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export default FloatingBooks;