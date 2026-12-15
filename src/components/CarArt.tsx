/** Ilustrasi sementara bila belum ada foto unit. */
export function CarArt({ color, label }: { color: string; label: string }) {
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label={`Ilustrasi ${label}`} className="car-art">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9f1fa" />
          <stop offset="1" stopColor="#cfdcec" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#sky)" />
      <ellipse cx="160" cy="150" rx="120" ry="9" fill="#0b2239" opacity=".14" />
      <path d="M44 118l16-34c4-8 11-12 20-12h112c10 0 18 4 24 12l24 34c10 2 16 10 16 20v8h-20a26 26 0 0 0-52 0H128a26 26 0 0 0-52 0H44z" fill={color} />
      <path d="M92 80h56v34H78zM156 80h38c5 0 9 2 12 6l14 28h-64z" fill="#f4f8fc" opacity=".88" />
      <circle cx="102" cy="146" r="17" fill="#18222e" />
      <circle cx="102" cy="146" r="7" fill="#9aa7b5" />
      <circle cx="224" cy="146" r="17" fill="#18222e" />
      <circle cx="224" cy="146" r="7" fill="#9aa7b5" />
    </svg>
  );
}
