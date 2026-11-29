export interface ArtTheme {
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  accent: string;
  secondary: string;
  glow: string;
  motif: 'cyber' | 'fantasy' | 'elden' | 'hell' | 'hollow' | 'western' | 'nordic' | 'myth' | 'metro' | 'hellfire' | 'empire';
}

const THEMES: Record<string, ArtTheme> = {
  G101: {
    bgStart: '#0b101b',
    bgMid: '#1f293d',
    bgEnd: '#090b10',
    accent: '#ef4444',
    secondary: '#94a3b8',
    glow: '#f97316',
    motif: 'fantasy',
  },
  G102: {
    bgStart: '#0f0722',
    bgMid: '#1a113a',
    bgEnd: '#070910',
    accent: '#facc15',
    secondary: '#06b6d4',
    glow: '#ec4899',
    motif: 'cyber',
  },
  G103: {
    bgStart: '#141108',
    bgMid: '#2a2210',
    bgEnd: '#090806',
    accent: '#eab308',
    secondary: '#f59e0b',
    glow: '#fde047',
    motif: 'elden',
  },
  G104: {
    bgStart: '#1a060e',
    bgMid: '#310b19',
    bgEnd: '#090408',
    accent: '#f43f5e',
    secondary: '#a855f7',
    glow: '#fb7185',
    motif: 'hell',
  },
  G105: {
    bgStart: '#140c1f',
    bgMid: '#27173d',
    bgEnd: '#08060d',
    accent: '#c084fc',
    secondary: '#f59e0b',
    glow: '#e879f9',
    motif: 'fantasy',
  },
  G106: {
    bgStart: '#070c17',
    bgMid: '#111d35',
    bgEnd: '#05070c',
    accent: '#38bdf8',
    secondary: '#e2e8f0',
    glow: '#7dd3fc',
    motif: 'hollow',
  },
  G107: {
    bgStart: '#0e1726',
    bgMid: '#1b2b38',
    bgEnd: '#080b10',
    accent: '#22c55e',
    secondary: '#f97316',
    glow: '#b4f82b',
    motif: 'metro',
  },
  G108: {
    bgStart: '#1c0a06',
    bgMid: '#3d160c',
    bgEnd: '#0b0605',
    accent: '#fb923c',
    secondary: '#fde047',
    glow: '#ef4444',
    motif: 'western',
  },
  G109: {
    bgStart: '#071422',
    bgMid: '#102944',
    bgEnd: '#060a10',
    accent: '#60a5fa',
    secondary: '#38bdf8',
    glow: '#93c5fd',
    motif: 'nordic',
  },
  G110: {
    bgStart: '#17100b',
    bgMid: '#2d1e13',
    bgEnd: '#080605',
    accent: '#f59e0b',
    secondary: '#d97706',
    glow: '#fbbf24',
    motif: 'myth',
  },
  G111: {
    bgStart: '#1f0707',
    bgMid: '#410e0e',
    bgEnd: '#0a0404',
    accent: '#ef4444',
    secondary: '#f97316',
    glow: '#b4f82b',
    motif: 'hellfire',
  },
  G112: {
    bgStart: '#091522',
    bgMid: '#132a42',
    bgEnd: '#060b12',
    accent: '#fbbf24',
    secondary: '#38bdf8',
    glow: '#34d399',
    motif: 'empire',
  },
};

function renderMotifShapes(motif: ArtTheme['motif'], theme: ArtTheme, width: number, height: number, variant: number): string {
  const cx = width * (0.5 + (variant - 1) * 0.12);
  const cy = height * 0.42;

  switch (motif) {
    case 'cyber':
      return `
        <g opacity="0.85">
          <rect x="${width * 0.08}" y="${height * 0.35}" width="${width * 0.12}" height="${height * 0.65}" fill="#0a0d18"/>
          <rect x="${width * 0.22}" y="${height * 0.22}" width="${width * 0.15}" height="${height * 0.78}" fill="#0d1224"/>
          <rect x="${width * 0.42}" y="${height * 0.14}" width="${width * 0.16}" height="${height * 0.86}" fill="#090c18"/>
          <rect x="${width * 0.62}" y="${height * 0.26}" width="${width * 0.14}" height="${height * 0.74}" fill="#0d1326"/>
          <rect x="${width * 0.79}" y="${height * 0.32}" width="${width * 0.15}" height="${height * 0.68}" fill="#090d1a"/>
          <line x1="0" y1="${height * 0.78}" x2="${width}" y2="${height * 0.78}" stroke="${theme.secondary}" stroke-width="2" opacity="0.7"/>
          <line x1="${width * 0.25}" y1="${height * 0.28}" x2="${width * 0.34}" y2="${height * 0.28}" stroke="${theme.accent}" stroke-width="4"/>
          <line x1="${width * 0.45}" y1="${height * 0.2}" x2="${width * 0.54}" y2="${height * 0.2}" stroke="${theme.glow}" stroke-width="4"/>
          <line x1="${width * 0.65}" y1="${height * 0.34}" x2="${width * 0.73}" y2="${height * 0.34}" stroke="${theme.secondary}" stroke-width="3"/>
        </g>
        <circle cx="${cx}" cy="${cy * 0.9}" r="${Math.min(width, height) * 0.22}" fill="none" stroke="${theme.accent}" stroke-width="2.5" opacity="0.55"/>
      `;
    case 'elden':
      return `
        <g opacity="0.9">
          <path d="M ${cx} ${height * 0.08} Q ${cx + width * 0.18} ${height * 0.38} ${cx} ${height * 0.75} Q ${cx - width * 0.18} ${height * 0.38} ${cx} ${height * 0.08} Z" fill="url(#glowGrad)" opacity="0.55"/>
          <circle cx="${cx}" cy="${height * 0.36}" r="${Math.min(width, height) * 0.18}" fill="none" stroke="${theme.accent}" stroke-width="3" opacity="0.75"/>
          <circle cx="${cx - width * 0.06}" cy="${height * 0.42}" r="${Math.min(width, height) * 0.12}" fill="none" stroke="${theme.glow}" stroke-width="2" opacity="0.6"/>
          <circle cx="${cx + width * 0.06}" cy="${height * 0.42}" r="${Math.min(width, height) * 0.12}" fill="none" stroke="${theme.glow}" stroke-width="2" opacity="0.6"/>
          <polygon points="0,${height} 0,${height * 0.78} ${width * 0.25},${height * 0.64} ${width * 0.45},${height * 0.75} ${width * 0.72},${height * 0.6} ${width},${height * 0.72} ${width},${height}" fill="#070604"/>
        </g>
      `;
    case 'hell':
      return `
        <g opacity="0.88">
          <polygon points="${cx},${height * 0.12} ${cx + width * 0.18},${height * 0.48} ${cx},${height * 0.72} ${cx - width * 0.18},${height * 0.48}" fill="${theme.accent}" opacity="0.28"/>
          <path d="M 0 ${height * 0.76} L ${width * 0.28} ${height * 0.62} L ${width * 0.5} ${height * 0.74} L ${width * 0.76} ${height * 0.58} L ${width} ${height * 0.7} L ${width} ${height} L 0 ${height} Z" fill="#090306"/>
          <circle cx="${cx}" cy="${height * 0.4}" r="${Math.min(width, height) * 0.15}" fill="${theme.glow}" opacity="0.3"/>
          <path d="M ${cx - 40} ${height * 0.55} L ${cx} ${height * 0.2} L ${cx + 40} ${height * 0.55}" fill="none" stroke="${theme.accent}" stroke-width="3"/>
        </g>
      `;
    case 'hollow':
      return `
        <g opacity="0.9">
          <ellipse cx="${cx}" cy="${height * 0.42}" rx="${width * 0.22}" ry="${height * 0.28}" fill="${theme.glow}" opacity="0.16"/>
          <path d="M ${cx - width * 0.06} ${height * 0.26} C ${cx - width * 0.07} ${height * 0.14} ${cx - width * 0.02} ${height * 0.2} ${cx} ${height * 0.28} C ${cx + width * 0.02} ${height * 0.2} ${cx + width * 0.07} ${height * 0.14} ${cx + width * 0.06} ${height * 0.26} C ${cx + width * 0.09} ${height * 0.42} ${cx + width * 0.05} ${height * 0.52} ${cx} ${height * 0.52} C ${cx - width * 0.05} ${height * 0.52} ${cx - width * 0.09} ${height * 0.42} ${cx - width * 0.06} ${height * 0.26} Z" fill="#e2e8f0" opacity="0.9"/>
          <ellipse cx="${cx - width * 0.025}" cy="${height * 0.4}" rx="${width * 0.014}" ry="${height * 0.032}" fill="#050811"/>
          <ellipse cx="${cx + width * 0.025}" cy="${height * 0.4}" rx="${width * 0.014}" ry="${height * 0.032}" fill="#050811"/>
          <polygon points="0,${height} 0,${height * 0.72} ${width * 0.3},${height * 0.8} ${width * 0.65},${height * 0.7} ${width},${height * 0.78} ${width},${height}" fill="#04060b"/>
        </g>
      `;
    case 'western':
      return `
        <g>
          <circle cx="${cx}" cy="${height * 0.52}" r="${Math.min(width, height) * 0.25}" fill="${theme.accent}" opacity="0.72"/>
          <path d="M 0 ${height * 0.68} L ${width * 0.18} ${height * 0.56} L ${width * 0.35} ${height * 0.66} L ${width * 0.62} ${height * 0.52} L ${width * 0.84} ${height * 0.63} L ${width} ${height * 0.58} L ${width} ${height} L 0 ${height} Z" fill="#120705"/>
          <rect x="0" y="${height * 0.78}" width="${width}" height="${height * 0.22}" fill="#090403"/>
        </g>
      `;
    case 'nordic':
      return `
        <g>
          <polygon points="${width * 0.15},${height * 0.82} ${width * 0.38},${height * 0.25} ${width * 0.62},${height * 0.82}" fill="#0b1726" opacity="0.85"/>
          <polygon points="${width * 0.42},${height * 0.82} ${width * 0.68},${height * 0.18} ${width * 0.94},${height * 0.82}" fill="#07101c" opacity="0.92"/>
          <circle cx="${cx}" cy="${height * 0.34}" r="${Math.min(width, height) * 0.18}" fill="none" stroke="${theme.accent}" stroke-width="3" opacity="0.7"/>
          <path d="M ${cx} ${height * 0.18} L ${cx} ${height * 0.5} M ${cx - 22} ${height * 0.28} L ${cx + 22} ${height * 0.4}" stroke="${theme.glow}" stroke-width="3" opacity="0.8"/>
        </g>
      `;
    case 'myth':
      return `
        <g>
          <circle cx="${cx}" cy="${height * 0.38}" r="${Math.min(width, height) * 0.23}" fill="${theme.accent}" opacity="0.22"/>
          <path d="M 0 ${height * 0.72} Q ${width * 0.22} ${height * 0.42} ${width * 0.45} ${height * 0.66} T ${width} ${height * 0.54} L ${width} ${height} L 0 ${height} Z" fill="#0a0705"/>
          <line x1="${cx - width * 0.08}" y1="${height * 0.2}" x2="${cx + width * 0.08}" y2="${height * 0.68}" stroke="${theme.glow}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
        </g>
      `;
    case 'hellfire':
      return `
        <g>
          <polygon points="${cx - width * 0.2},${height * 0.78} ${cx},${height * 0.14} ${cx + width * 0.2},${height * 0.78}" fill="${theme.accent}" opacity="0.25"/>
          <path d="M ${cx - 32} ${height * 0.38} L ${cx + 32} ${height * 0.38} M ${cx} ${height * 0.24} L ${cx} ${height * 0.64}" stroke="${theme.glow}" stroke-width="5" stroke-linecap="round"/>
          <polygon points="0,${height} 0,${height * 0.75} ${width * 0.32},${height * 0.65} ${width * 0.66},${height * 0.72} ${width},${height * 0.62} ${width},${height}" fill="#080303"/>
        </g>
      `;
    case 'empire':
      return `
        <g opacity="0.88">
          <polygon points="${width * 0.15},${height * 0.75} ${width * 0.35},${height * 0.56} ${width * 0.55},${height * 0.75} ${width * 0.75},${height * 0.5} ${width * 0.95},${height * 0.75}" fill="#08121d"/>
          <circle cx="${cx}" cy="${height * 0.38}" r="${Math.min(width, height) * 0.22}" fill="none" stroke="${theme.accent}" stroke-width="2" stroke-dasharray="10 8" opacity="0.7"/>
          <circle cx="${cx}" cy="${height * 0.38}" r="${Math.min(width, height) * 0.14}" fill="none" stroke="${theme.secondary}" stroke-width="2" opacity="0.65"/>
        </g>
      `;
    case 'metro':
      return `
        <g opacity="0.9">
          <rect x="${width * 0.1}" y="${height * 0.38}" width="${width * 0.11}" height="${height * 0.62}" fill="#0a121d"/>
          <rect x="${width * 0.24}" y="${height * 0.24}" width="${width * 0.14}" height="${height * 0.76}" fill="#0d1826"/>
          <rect x="${width * 0.43}" y="${height * 0.3}" width="${width * 0.16}" height="${height * 0.7}" fill="#09111b"/>
          <rect x="${width * 0.64}" y="${height * 0.18}" width="${width * 0.14}" height="${height * 0.82}" fill="#0c1624"/>
          <rect x="${width * 0.82}" y="${height * 0.4}" width="${width * 0.12}" height="${height * 0.6}" fill="#080f18"/>
          <circle cx="${width * 0.82}" cy="${height * 0.24}" r="${Math.min(width, height) * 0.14}" fill="${theme.secondary}" opacity="0.5"/>
        </g>
      `;
    case 'fantasy':
    default:
      return `
        <g opacity="0.9">
          <polygon points="0,${height} 0,${height * 0.74} ${width * 0.24},${height * 0.48} ${width * 0.44},${height * 0.68} ${width * 0.7},${height * 0.4} ${width},${height * 0.66} ${width},${height}" fill="#090c14"/>
          <circle cx="${cx}" cy="${height * 0.32}" r="${Math.min(width, height) * 0.17}" fill="${theme.accent}" opacity="0.32"/>
          <path d="M ${cx - 24} ${height * 0.24} L ${cx} ${height * 0.44} L ${cx + 24} ${height * 0.24}" fill="none" stroke="${theme.glow}" stroke-width="3.5" opacity="0.8"/>
        </g>
      `;
  }
}

export function buildGameArtwork(
  gameId: string,
  width: number,
  height: number,
  variant = 0
): string {
  const theme = THEMES[gameId] ?? THEMES.G101;
  const shift = (variant % 3) * 18;
  const particles = Array.from({ length: 14 }, (_, idx) => {
    const px = ((idx * 97 + variant * 53) % 90) + 5;
    const py = ((idx * 61 + variant * 37) % 75) + 8;
    const r = (idx % 3) + 1.2;
    return `<circle cx="${(width * px) / 100}" cy="${(height * py) / 100}" r="${r}" fill="${
      idx % 2 === 0 ? theme.glow : theme.secondary
    }" opacity="${0.25 + (idx % 4) * 0.15}"/>`;
  }).join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
      <defs>
        <linearGradient id="bgGrad" x1="${shift}%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${theme.bgStart}"/>
          <stop offset="52%" stop-color="${theme.bgMid}"/>
          <stop offset="100%" stop-color="${theme.bgEnd}"/>
        </linearGradient>
        <radialGradient id="glowGrad" cx="${50 + (variant - 1) * 10}%" cy="40%" r="55%">
          <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0.48"/>
          <stop offset="55%" stop-color="${theme.secondary}" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="${theme.bgEnd}" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="vignette" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#000000" stop-opacity="0.05"/>
          <stop offset="100%" stop-color="#05070b" stop-opacity="0.82"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
      <rect width="${width}" height="${height}" fill="url(#glowGrad)"/>
      ${particles}
      ${renderMotifShapes(theme.motif, theme, width, height, variant)}
      <rect width="${width}" height="${height}" fill="url(#vignette)"/>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getGameMediaSet(gameId: string) {
  return {
    coverImage: buildGameArtwork(gameId, 600, 800, 0),
    bannerImage: buildGameArtwork(gameId, 1440, 680, 1),
    screenshots: [
      buildGameArtwork(gameId, 1280, 720, 0),
      buildGameArtwork(gameId, 1280, 720, 1),
      buildGameArtwork(gameId, 1280, 720, 2),
    ],
  };
}

