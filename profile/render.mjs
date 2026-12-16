import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_REGULAR_PATH = path.join(
  ROOT,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.join(
  ROOT,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

const ICON_BY_SLUG = new Map();
for (const icon of Object.values(simpleIcons)) {
  if (icon && typeof icon === 'object' && icon.slug && icon.path) {
    ICON_BY_SLUG.set(icon.slug, icon.path);
  }
}

// Fallback crisp 24x24 line/shape icons when a slug isn't in simple-icons
const CUSTOM_ICONS = {
  sparkles:
    'M12 2l2.2 6.2L20.5 10.5l-6.3 2.3L12 19l-2.2-6.2L3.5 10.5l6.3-2.3L12 2zm7 13l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1 1-2.8z',
  linkedin:
    'M4.98 3.5a2.48 2.48 0 1 0 0 4.96 2.48 2.48 0 0 0 0-4.96zM3 9h4v12H3V9zm7 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.6 8.65 22 11.2 22 14.5V21h-4v-5.7c0-1.36-.03-3.1-1.9-3.1-1.9 0-2.19 1.48-2.19 3V21h-4V9z',
  mail:
    'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2.2v10.8h16V7.2l-8 5.3-8-5.3zm1.6-.2L12 11.2 18.4 7H5.6z',
  globe:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm7.9 9h-3.1a15.4 15.4 0 0 0-1.3-5.1A8 8 0 0 1 19.9 11zM12 4.1c1 1.4 1.8 3.6 2.1 6.9H9.9c.3-3.3 1.1-5.5 2.1-6.9zM4.1 13h3.1c.2 1.9.7 3.7 1.3 5.1A8 8 0 0 1 4.1 13zm3.1-2H4.1a8 8 0 0 1 4.4-5.1A15.4 15.4 0 0 0 7.2 11zm4.8 8.9c-1-1.4-1.8-3.6-2.1-6.9h4.2c-.3 3.3-1.1 5.5-2.1 6.9zm3.5-1.8c.6-1.4 1.1-3.2 1.3-5.1h3.1a8 8 0 0 1-4.4 5.1z',
};

// 5x7 uppercase pixel font for header display name
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

const LANG_COLORS = {
  TypeScript: '#7C3AED',
  JavaScript: '#A855F7',
  Python: '#C084FC',
  HTML: '#9333EA',
  CSS: '#6D28D9',
  Other: '#8B5CF6',
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';
  let truncated = false;
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ' ' + w;
    } else {
      if (lines.length === maxLines - 1) {
        truncated = true;
        break;
      }
      lines.push(current);
      current = w;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (truncated && lines.length > 0) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/[.,;:]?$/, '') + '…';
  }
  return lines;
}

function formatDateShort(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatRange(start, end) {
  if (!start || !end) return 'No active streak';
  if (start === end) return formatDateShort(start);
  return `${formatDateShort(start)} – ${formatDateShort(end)}`;
}

function getIconPath(slug) {
  return ICON_BY_SLUG.get(slug) || CUSTOM_ICONS[slug] || CUSTOM_ICONS.sparkles;
}

function buildSampleData(username) {
  const rand = seededRand(4242);
  const weeks = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const totalDays = 52 * 7 + (today.getUTCDay() + 1);
  const startDate = new Date(today);
  startDate.setUTCDate(startDate.getUTCDate() - (totalDays - 1));

  let totalContributions = 0;
  const allDays = [];
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);
    // Create a visible 18-day sample streak around 60% through the year
    const inSampleStreak = i >= Math.floor(totalDays * 0.56) && i < Math.floor(totalDays * 0.56) + 18;
    const inCurrentStreak = i >= totalDays - 5;
    let count = 0;
    if (inSampleStreak) {
      count = 2 + Math.floor(rand() * 8);
    } else if (inCurrentStreak) {
      count = 1 + Math.floor(rand() * 5);
    } else if (rand() > 0.52) {
      count = Math.floor(rand() * 9);
    }
    totalContributions += count;
    const level =
      count === 0
        ? 'NONE'
        : count <= 2
          ? 'FIRST_QUARTILE'
          : count <= 4
            ? 'SECOND_QUARTILE'
            : count <= 7
              ? 'THIRD_QUARTILE'
              : 'FOURTH_QUARTILE';
    allDays.push({ date: iso, contributionCount: count, contributionLevel: level });
  }

  for (let i = 0; i < allDays.length; i += 7) {
    weeks.push({ contributionDays: allDays.slice(i, i + 7) });
  }

  let longest = { days: 0, start: null, end: null };
  let run = 0;
  let runStart = null;
  for (const day of allDays) {
    if (day.contributionCount > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run >= longest.days) longest = { days: run, start: runStart, end: day.date };
    } else {
      run = 0;
    }
  }

  const currentStart = allDays[allDays.length - 5].date;
  const currentEnd = allDays[allDays.length - 1].date;

  return {
    fetchedAt: null,
    username,
    isSample: true,
    stats: {
      commits: 412,
      prs: 28,
      issues: 19,
      stars: 24,
      repos: 11,
      followers: 12,
    },
    languages: [
      { name: 'TypeScript', size: 460000 },
      { name: 'JavaScript', size: 270000 },
      { name: 'Python', size: 140000 },
      { name: 'CSS', size: 80000 },
      { name: 'HTML', size: 50000 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
    streaks: {
      current: { days: 5, start: currentStart, end: currentEnd },
      longest,
    },
  };
}

async function loadGitHubData(username) {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: false };
  } catch {
    return buildSampleData(username);
  }
}

async function loadAvatarGrid(avatarPath, circularMask = true) {
  const size = 40;
  const absPath = path.resolve(ROOT, avatarPath);
  const { data, info } = await sharp(absPath)
    .resize(size, size, { fit: 'cover', position: 'centre' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const lumas = [];
  const mask = new Uint8Array(size * size);
  const center = (size - 1) / 2;
  const radius = size * 0.475;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const dx = c - center;
      const dy = r - center;
      const inside = !circularMask || dx * dx + dy * dy <= radius * radius;
      const p = idx * info.channels;
      const red = data[p];
      const green = data[p + 1];
      const blue = data[p + 2];
      const alpha = data[p + 3];
      if (inside && alpha > 40) {
        mask[idx] = 1;
        const luma = 0.299 * red + 0.587 * green + 0.114 * blue;
        lumas.push(luma);
      }
    }
  }

  lumas.sort((a, b) => a - b);
  const minL = lumas[Math.floor(lumas.length * 0.03)] ?? 0;
  const maxL = lumas[Math.floor(lumas.length * 0.97)] ?? 255;
  const span = Math.max(1, maxL - minL);

  // Store normalized brightness 0..1 (null if background/empty)
  const grid = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      if (!mask[idx]) {
        row.push(null);
      } else {
        const p = idx * info.channels;
        const luma = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        const norm = Math.max(0, Math.min(1, (luma - minL) / span));
        row.push(norm);
      }
    }
    grid.push(row);
  }
  return grid;
}

class FontEmbedder {
  constructor(regularBuf, boldBuf) {
    this.regularBuf = regularBuf;
    this.boldBuf = boldBuf;
  }

  async cssForText(text) {
    const uniqueChars = [...new Set(text + ' 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.-_/:()[]·•…')].join('');
    const [regSub, boldSub] = await Promise.all([
      subsetFont(this.regularBuf, uniqueChars, { targetFormat: 'woff2' }),
      subsetFont(this.boldBuf, uniqueChars, { targetFormat: 'woff2' }),
    ]);
    return `
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 400;
  src: url('data:font/woff2;base64,${regSub.toString('base64')}') format('woff2');
}
@font-face {
  font-family: 'JetBrains Mono';
  font-style: normal;
  font-weight: 700;
  src: url('data:font/woff2;base64,${boldSub.toString('base64')}') format('woff2');
}`;
  }
}

function sampleBadge(isSample, x, y, palette) {
  if (!isSample) return '';
  return `
  <g transform="translate(${x}, ${y})">
    <rect x="0" y="0" width="96" height="22" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <rect x="8" y="8" width="6" height="6" rx="1.5" fill="${palette.squares[3]}"/>
    <text x="20" y="15" font-size="10.5" font-weight="700" fill="${palette.muted}">Sample data</text>
  </g>`;
}

function wrapSvg({ width, height, title, fontCss, styles, body, palette }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    ${styles}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
      .sweep { opacity: 0 !important; }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="18" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}

// 1. HEADER CARD (1280 x 420)
async function renderHeader(config, avatarGrid, mode, palette, fonts) {
  const width = 1280;
  const height = 420;
  const name = config.displayName.toUpperCase().slice(0, 8);

  // Build 40x40 portrait squares on left (x=44, y=40, cell=7, gap=1.5 => 338.5px)
  const pStartX = 44;
  const pStartY = 40;
  const pCell = 7;
  const pStep = 8.5;
  const portraitRects = [];

  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const val = avatarGrid[r][c];
      let shadeIdx = 0;
      if (val !== null) {
        // Flip shades between light and dark mode so the face always reads naturally
        const mapped = mode === 'light' ? 1 - val : val;
        shadeIdx = 1 + Math.min(5, Math.floor(mapped * 6));
      }
      const x = (pStartX + c * pStep).toFixed(1);
      const y = (pStartY + r * pStep).toFixed(1);
      const diag = r + c; // 0..78
      const bucket = Math.floor((diag / 78) * 14); // 15 ripple bands
      portraitRects.push(
        `<rect class="sq b${bucket}" x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="1.8" fill="${palette.portrait[shadeIdx]}"/>`
      );
    }
  }

  // Build 5x7 pixel font matrix for name on right
  const letterCols = [];
  for (let i = 0; i < name.length; i++) {
    const ch = name[i];
    const glyph = PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[' '];
    const w = glyph[0].length;
    for (let c = 0; c < w; c++) {
      const col = [];
      for (let r = 0; r < 7; r++) col.push(glyph[r][c] === '1');
      letterCols.push(col);
    }
    if (i < name.length - 1) {
      letterCols.push([false, false, false, false, false, false, false]);
      letterCols.push([false, false, false, false, false, false, false]);
    }
  }

  const totalCols = Math.max(35, letterCols.length + 4);
  const totalRows = 11;
  const padLeft = Math.floor((totalCols - letterCols.length) / 2);
  const padTop = 2;

  const gridAreaX = 434;
  const gridAreaY = 48;
  const gridAreaW = 796;
  const nGap = 4;
  const nCell = Math.min(18, Math.floor((gridAreaW - (totalCols - 1) * nGap) / totalCols));
  const nStep = nCell + nGap;
  const actualGridW = totalCols * nStep - nGap;
  const nStartX = gridAreaX + Math.floor((gridAreaW - actualGridW) / 2);

  const rand = seededRand(9001);
  const nameBgRects = [];
  const nameFgRects = [];

  for (let r = 0; r < totalRows; r++) {
    for (let c = 0; c < totalCols; c++) {
      const x = nStartX + c * nStep;
      const y = gridAreaY + r * nStep;
      const lc = c - padLeft;
      const lr = r - padTop;
      const isLetter =
        lc >= 0 && lc < letterCols.length && lr >= 0 && lr < 7 && letterCols[lc][lr];

      // Background contribution graph square
      const bgRoll = rand();
      const bgLevel = bgRoll < 0.62 ? 0 : bgRoll < 0.86 ? 1 : 2;
      nameBgRects.push(
        `<rect x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3.5" fill="${palette.squares[bgLevel]}" opacity="${bgLevel === 0 ? '0.9' : '0.45'}"/>`
      );

      if (isLetter) {
        const colBucket = Math.min(14, Math.floor((c / Math.max(1, totalCols - 1)) * 14));
        const fill = mode === 'dark' ? palette.squares[4] : palette.squares[3];
        nameFgRects.push(
          `<rect class="nm c${colBucket}" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="3.5" fill="${fill}"/>`
        );
      }
    }
  }

  // Generate staggered keyframes (12s loop: build 0-24%, hold 24-86%, clear 86-95%)
  let styleRules = `
    .sq { opacity: 1; }
    .nm { opacity: 1; }
    .sweep { opacity: 0; animation: sweepMove 12s linear infinite; }
    @keyframes sweepMove {
      0%, 26% { transform: translateX(-260px); opacity: 0; }
      32% { opacity: 0.45; }
      56% { transform: translateX(900px); opacity: 0.45; }
      62%, 100% { transform: translateX(900px); opacity: 0; }
    }
  `;

  for (let b = 0; b <= 14; b++) {
    const startP = (b * 1.1).toFixed(1);
    const endP = (b * 1.1 + 5.5).toFixed(1);
    const clearS = (84 + b * 0.55).toFixed(1);
    const clearE = Math.min(96, 87 + b * 0.55).toFixed(1);
    styleRules += `
    .b${b} { animation: popB${b} 12s ease-out infinite; }
    @keyframes popB${b} {
      0%, ${startP}% { opacity: 0; }
      ${endP}%, ${clearS}% { opacity: 1; }
      ${clearE}%, 100% { opacity: 0; }
    }
    .c${b} { animation: litC${b} 12s ease-out infinite; }
    @keyframes litC${b} {
      0%, ${(4 + b * 1.2).toFixed(1)}% { opacity: 0; }
      ${(9 + b * 1.2).toFixed(1)}%, ${(84 + b * 0.5).toFixed(1)}% { opacity: 1; }
      ${Math.min(96, 87.5 + b * 0.5).toFixed(1)}%, 100% { opacity: 0; }
    }`;
  }

  const textY = gridAreaY + totalRows * nStep + 34;
  const body = `
  <defs>
    <clipPath id="nameClip">
      <rect x="${nStartX}" y="${gridAreaY}" width="${actualGridW}" height="${totalRows * nStep}"/>
    </clipPath>
    <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${mode === 'dark' ? '#FFFFFF' : '#FFFFFF'}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${mode === 'dark' ? '#F5F0FF' : '#FFFFFF'}" stop-opacity="${mode === 'dark' ? '0.65' : '0.8'}"/>
      <stop offset="100%" stop-color="${mode === 'dark' ? '#FFFFFF' : '#FFFFFF'}" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <!-- Left 40x40 portrait frame -->
  <rect x="${pStartX - 10}" y="${pStartY - 10}" width="${40 * pStep + 18.5}" height="${40 * pStep + 18.5}" rx="14" fill="none" stroke="${palette.border}" stroke-width="1"/>
  <g>${portraitRects.join('')}</g>

  <!-- Right 5x7 pixel-font name on contribution grid -->
  <g>${nameBgRects.join('')}</g>
  <g clip-path="url(#nameClip)">
    ${nameFgRects.join('')}
    <rect class="sweep" opacity="0" x="${nStartX}" y="${gridAreaY}" width="180" height="${totalRows * nStep}" fill="url(#sweepGrad)"/>
  </g>

  <!-- Role & location underneath -->
  <text x="${nStartX}" y="${textY}" font-size="20" font-weight="700" fill="${palette.text}">${esc(config.role)}</text>

  <g transform="translate(${nStartX}, ${textY + 24})">
    <rect x="0" y="2" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="18" y="12" font-size="14" font-weight="400" fill="${palette.muted}">${esc(config.location)}</text>
    <rect x="${Math.min(540, config.location.length * 9.2 + 34)}" y="-4" width="${config.username.length * 9 + 28}" height="24" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${Math.min(540, config.location.length * 9.2 + 34) + 14}" y="12" font-size="13" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">@${esc(config.username)}</text>
  </g>
  `;

  const allText = `${config.role}${config.location}@${config.username}`;
  const fontCss = await fonts.cssForText(allText);
  return wrapSvg({
    width,
    height,
    title: `${config.displayName} — ${config.role}`,
    fontCss,
    styles: styleRules,
    body,
    palette,
  });
}

// 2. ABOUT CARD — git log --graph (1280 x 310)
async function renderAbout(config, mode, palette, fonts) {
  const width = 1280;
  const height = 310;
  const commits = config.about.slice(0, 4);
  const startY = 104;
  const rowGap = 52;
  const railX = 56;
  const lineLen = (commits.length - 1) * rowGap;

  let styles = `
    .rail {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawRail 12s ease-out infinite;
    }
    @keyframes drawRail {
      0%, 4% { stroke-dashoffset: ${lineLen}; }
      26%, 86% { stroke-dashoffset: 0; }
      94%, 100% { stroke-dashoffset: ${lineLen}; }
    }
  `;

  const rowsSvg = commits.map((c, idx) => {
    const y = startY + idx * rowGap;
    const hash = shortHash(`${c.message}|${c.date}`);
    const isHead = idx === 0;
    const s = (4 + idx * 5.5).toFixed(1);
    const e = (10 + idx * 5.5).toFixed(1);
    const cs = (84 + idx * 2).toFixed(1);
    const ce = (89 + idx * 2).toFixed(1);

    styles += `
    .row${idx} { animation: showRow${idx} 12s ease-out infinite; }
    @keyframes showRow${idx} {
      0%, ${s}% { opacity: 0; transform: translateY(6px); }
      ${e}%, ${cs}% { opacity: 1; transform: translateY(0); }
      ${ce}%, 100% { opacity: 0; transform: translateY(-4px); }
    }`;

    const headBadge = isHead
      ? `<rect x="160" y="${y - 14}" width="128" height="22" rx="5" fill="${palette.squares[0]}" stroke="${palette.squares[3]}" stroke-width="1"/>
         <text x="170" y="${y + 1}" font-size="12" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">(HEAD -&gt; main)</text>`
      : '';
    const msgX = isHead ? 302 : 160;
    const nodeColor = isHead ? palette.squares[4] : palette.squares[Math.max(1, 3 - idx)];

    return `
    <g class="row${idx}">
      <rect x="${railX - 7}" y="${y - 7}" width="14" height="14" rx="3.5" fill="${nodeColor}" stroke="${palette.card}" stroke-width="2.5"/>
      <text x="84" y="${y + 4}" font-size="14" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">${hash}</text>
      ${headBadge}
      <text x="${msgX}" y="${y + 4}" font-size="15" font-weight="400" fill="${palette.text}">${esc(c.message)}</text>
      <text x="${width - 44}" y="${y + 4}" text-anchor="end" font-size="13" font-weight="400" fill="${palette.muted}">${esc(c.date)}</text>
    </g>`;
  });

  const body = `
  <!-- Header bar -->
  <g transform="translate(40, 34)">
    <rect x="0" y="2" width="10" height="10" rx="2.5" fill="${palette.squares[4]}"/>
    <rect x="15" y="2" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
    <rect x="30" y="2" width="10" height="10" rx="2.5" fill="${palette.squares[2]}"/>
    <text x="54" y="12" font-size="13" font-weight="700" fill="${palette.muted}">$ git log --graph --oneline --decorate</text>
  </g>
  <line x1="40" y1="64" x2="${width - 40}" y2="64" stroke="${palette.border}" stroke-width="1"/>

  <!-- Branch line -->
  <line class="rail" x1="${railX}" y1="${startY}" x2="${railX}" y2="${startY + lineLen}" stroke="${palette.squares[2]}" stroke-width="2.5" stroke-linecap="round"/>

  ${rowsSvg.join('')}
  `;

  const allText =
    '$ git log --graph --oneline --decorate (HEAD -> main)' +
    commits.map((c) => `${shortHash(`${c.message}|${c.date}`)}${c.message}${c.date}`).join('');
  const fontCss = await fonts.cssForText(allText);

  return wrapSvg({
    width,
    height,
    title: 'About — git log',
    fontCss,
    styles,
    body,
    palette,
  });
}

// 3. STACK CARD — 8 square tiles per row (1280 x 326)
async function renderStack(config, mode, palette, fonts) {
  const width = 1280;
  const height = 326;
  const tools = config.stack.slice(0, 16);
  const cols = 8;
  const tileW = 136;
  const tileH = 104;
  const gapX = 16;
  const gapY = 16;
  const totalW = cols * tileW + (cols - 1) * gapX;
  const startX = Math.floor((width - totalW) / 2);
  const startY = 76;

  let styles = '';
  const tiles = tools.map((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    const cx = x + tileW / 2;
    const cy = y + tileH / 2;

    const s = (idx * 1.25).toFixed(1);
    const mid = (idx * 1.25 + 3.5).toFixed(1);
    const e = (idx * 1.25 + 6.5).toFixed(1);
    const cs = (83 + idx * 0.55).toFixed(1);
    const ce = Math.min(96, 87 + idx * 0.55).toFixed(1);

    styles += `
    .t${idx} {
      transform-origin: ${cx}px ${cy}px;
      animation: flipT${idx} 13s ease-out infinite;
    }
    @keyframes flipT${idx} {
      0%, ${s}% { opacity: 0; transform: scaleX(0.15) scaleY(0.92); }
      ${mid}% { opacity: 1; transform: scaleX(1.04) scaleY(1); }
      ${e}%, ${cs}% { opacity: 1; transform: scaleX(1) scaleY(1); }
      ${ce}%, 100% { opacity: 0; transform: scaleX(0.15) scaleY(0.92); }
    }`;

    const iconPath = getIconPath(tool.icon);
    const iconColor = mode === 'dark' ? palette.squares[4] : palette.squares[3];
    const dotColor = palette.squares[1 + ((idx + r) % 3)];

    return `
    <g class="t${idx}">
      <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <rect x="${x + tileW - 18}" y="${y + 10}" width="8" height="8" rx="2" fill="${dotColor}"/>
      <g transform="translate(${x + tileW / 2 - 15}, ${y + 22}) scale(1.25)">
        <path d="${iconPath}" fill="${iconColor}"/>
      </g>
      <text x="${x + tileW / 2}" y="${y + 82}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${palette.text}">${esc(tool.name)}</text>
    </g>`;
  });

  const body = `
  <g transform="translate(${startX}, 34)">
    <rect x="0" y="2" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="20" y="12" font-size="13" font-weight="700" fill="${palette.muted}">STACK // TOOLS &amp; TECHNOLOGIES</text>
    <text x="${totalW}" y="12" text-anchor="end" font-size="12" font-weight="400" fill="${palette.muted}">${tools.length} tools</text>
  </g>
  ${tiles.join('')}
  `;

  const allText = 'STACK // TOOLS & TECHNOLOGIES tools' + tools.map((t) => t.name).join('');
  const fontCss = await fonts.cssForText(allText);

  return wrapSvg({
    width,
    height,
    title: 'Tech Stack',
    fontCss,
    styles,
    body,
    palette,
  });
}

// 4. STATS CARD — half width (630 x 360)
async function renderStats(data, mode, palette, fonts) {
  const width = 630;
  const height = 360;
  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];

  const maxLog = Math.max(1, ...metrics.map((m) => Math.log10(m.value + 1)));
  const maxBlocks = 10;
  const colW = 102;
  const startX = 60;
  const baseY = 292;
  const blockW = 46;
  const blockH = 14;
  const blockGap = 5;

  let styles = '';
  const towers = [];

  metrics.forEach((m, colIdx) => {
    const cx = startX + colIdx * colW + blockW / 2;
    const x = startX + colIdx * colW;
    const blocks =
      m.value === 0 ? 1 : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / maxLog) * maxBlocks)));

    // Ghost background slots so tower height is legible
    for (let b = 0; b < maxBlocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      towers.push(
        `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[0]}" opacity="0.55"/>`
      );
    }

    for (let b = 0; b < blocks; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = m.value === 0 ? 1 : Math.min(4, 1 + Math.floor((b / Math.max(1, blocks - 1)) * 3));
      const s = (colIdx * 2.2 + b * 1.1).toFixed(1);
      const e = (colIdx * 2.2 + b * 1.1 + 4.5).toFixed(1);
      const cs = (84 + colIdx * 1.4).toFixed(1);
      const ce = (89 + colIdx * 1.4).toFixed(1);
      const cls = `st${colIdx}_${b}`;

      styles += `
      .${cls} { animation: drop_${cls} 11s cubic-bezier(.2,.8,.2,1) infinite; }
      @keyframes drop_${cls} {
        0%, ${s}% { opacity: 0; transform: translateY(-28px); }
        ${e}%, ${cs}% { opacity: 1; transform: translateY(0); }
        ${ce}%, 100% { opacity: 0; transform: translateY(8px); }
      }`;

      towers.push(
        `<rect class="${cls}" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[shadeIdx]}"/>`
      );
    }

    const numY = baseY - blocks * (blockH + blockGap) - 10;
    const ns = (colIdx * 2.2 + blocks * 1.1 + 1).toFixed(1);
    const ne = (colIdx * 2.2 + blocks * 1.1 + 5).toFixed(1);
    styles += `
    .num${colIdx} { animation: numA${colIdx} 11s ease-out infinite; }
    @keyframes numA${colIdx} {
      0%, ${ns}% { opacity: 0; }
      ${ne}%, 86% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }`;

    towers.push(
      `<text class="num${colIdx}" x="${cx}" y="${numY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}">${m.value}</text>`
    );
    towers.push(
      `<text x="${cx}" y="${baseY + 24}" text-anchor="middle" font-size="12.5" font-weight="400" fill="${palette.muted}">${m.label}</text>`
    );
  });

  const body = `
  <g transform="translate(32, 30)">
    <rect x="0" y="2" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="18" y="12" font-size="13" font-weight="700" fill="${palette.muted}">GITHUB STATS</text>
  </g>
  ${sampleBadge(data.isSample, width - 124, 24, palette)}
  ${towers.join('')}
  `;

  const allText = 'GITHUB STATS Sample data Commits PRs Issues Stars Repos 0123456789';
  const fontCss = await fonts.cssForText(allText);

  return wrapSvg({
    width,
    height,
    title: 'GitHub Stats',
    fontCss,
    styles,
    body,
    palette,
  });
}

// 5. LANGUAGES CARD — half width (630 x 360), 10x10 grid = 100%
async function renderLanguages(data, mode, palette, fonts) {
  const width = 630;
  const height = 360;
  const rawLangs = (data.languages || []).filter((l) => l.size > 0);
  const totalSize = rawLangs.reduce((s, l) => s + l.size, 0) || 1;

  // Top 4 + Other if > 5
  const top = rawLangs.slice(0, 5).map((l) => ({ name: l.name, size: l.size }));
  if (rawLangs.length > 5) {
    const restSize = rawLangs.slice(5).reduce((s, l) => s + l.size, 0);
    if (restSize > 0) top.push({ name: 'Other', size: restSize });
  }

  // Allocate exactly 100 squares using largest-remainder method
  const exact = top.map((l) => ({ ...l, exact: (l.size / totalSize) * 100 }));
  let floors = exact.map((l) => ({ ...l, pct: Math.floor(l.exact), rem: l.exact - Math.floor(l.exact) }));
  let remaining = 100 - floors.reduce((s, l) => s + l.pct, 0);
  const byRem = [...floors].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remaining && i < byRem.length; i++) {
    byRem[i].pct += 1;
  }
  const langs = floors.filter((l) => l.pct > 0);

  // Harmonized violet/indigo/orchid/lilac swatches per theme
  const swatchColors =
    mode === 'dark'
      ? ['#C084FC', '#9333EA', '#6366F1', '#E879F9', '#6D28D9', '#4C1D95']
      : ['#6D28D9', '#9333EA', '#4F46E5', '#C026D3', '#A855F7', '#D8B4FE'];

  const cellColors = [];
  langs.forEach((l, idx) => {
    const color = swatchColors[idx % swatchColors.length];
    l.color = color;
    for (let k = 0; k < l.pct; k++) cellColors.push(color);
  });
  while (cellColors.length < 100) cellColors.push(palette.squares[0]);

  const gStartX = 36;
  const gStartY = 82;
  const cell = 20;
  const gap = 4;
  const step = cell + gap;

  let styles = '';
  for (let b = 0; b < 20; b++) {
    const s = (b * 1.1).toFixed(1);
    const e = (b * 1.1 + 4.5).toFixed(1);
    const cs = (84 + b * 0.45).toFixed(1);
    const ce = Math.min(96, 87 + b * 0.45).toFixed(1);
    styles += `
    .lg${b} { animation: lgPop${b} 12s ease-out infinite; }
    @keyframes lgPop${b} {
      0%, ${s}% { opacity: 0; }
      ${e}%, ${cs}% { opacity: 1; }
      ${ce}%, 100% { opacity: 0; }
    }`;
  }

  const gridRects = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gStartX + c * step;
    const y = gStartY + r * step;
    const bucket = Math.floor(i / 5); // 20 buckets of 5 squares
    gridRects.push(
      `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" fill="${palette.squares[0]}"/>`,
      `<rect class="lg${bucket}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" fill="${cellColors[i]}"/>`
    );
  }

  const legendX = 312;
  const legendY = 98;
  const legendItems = langs.map((l, idx) => {
    const y = legendY + idx * 38;
    return `
    <g transform="translate(${legendX}, ${y})">
      <rect x="0" y="-11" width="14" height="14" rx="3.5" fill="${l.color}"/>
      <text x="24" y="1" font-size="14" font-weight="700" fill="${palette.text}">${esc(l.name)}</text>
      <text x="278" y="1" text-anchor="end" font-size="14" font-weight="400" fill="${palette.muted}">${l.pct}%</text>
      <rect x="24" y="10" width="254" height="4" rx="2" fill="${palette.squares[0]}"/>
      <rect x="24" y="10" width="${Math.max(4, Math.round((l.pct / 100) * 254))}" height="4" rx="2" fill="${l.color}"/>
    </g>`;
  });

  const body = `
  <g transform="translate(32, 30)">
    <rect x="0" y="2" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="18" y="12" font-size="13" font-weight="700" fill="${palette.muted}">TOP LANGUAGES · 1 SQ = 1%</text>
  </g>
  ${sampleBadge(data.isSample, width - 124, 24, palette)}
  <g>${gridRects.join('')}</g>
  <g>${legendItems.join('')}</g>
  `;

  const allText = 'TOP LANGUAGES · 1 SQ = 1% Sample data %' + langs.map((l) => l.name).join('');
  const fontCss = await fonts.cssForText(allText);

  return wrapSvg({
    width,
    height,
    title: 'Top Languages',
    fontCss,
    styles,
    body,
    palette,
  });
}

// 6. STREAK CARD — full width (1280 x 330)
async function renderStreak(data, mode, palette, fonts) {
  const width = 1280;
  const height = 330;
  const weeks = (data.calendar?.weeks || []).slice(-53);
  const longest = data.streaks?.longest || { days: 0, start: null, end: null };
  const current = data.streaks?.current || { days: 0, start: null, end: null };
  const total = data.calendar?.totalContributions || 0;

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const gStartX = 40;
  const gStartY = 98;
  const cell = 12;
  const gap = 3.2;
  const step = cell + gap;

  const streakDays = [];
  weeks.forEach((w, wi) => {
    w.contributionDays.forEach((d, di) => {
      if (longest.start && longest.end && d.date >= longest.start && d.date <= longest.end && d.contributionCount > 0) {
        streakDays.push({ wi, di, date: d.date });
      }
    });
  });

  const streakIndexByDate = new Map();
  streakDays.forEach((sd, idx) => streakIndexByDate.set(sd.date, idx));

  let styles = '';
  for (let b = 0; b < 14; b++) {
    const s = (b * 1.1).toFixed(1);
    const e = (b * 1.1 + 4.5).toFixed(1);
    const cs = (85 + b * 0.5).toFixed(1);
    const ce = Math.min(96, 88 + b * 0.5).toFixed(1);
    styles += `
    .wk${b} { animation: wkIn${b} 14s ease-out infinite; }
    @keyframes wkIn${b} {
      0%, ${s}% { opacity: 0; }
      ${e}%, ${cs}% { opacity: 1; }
      ${ce}%, 100% { opacity: 0; }
    }`;
  }

  // Highlight longest streak one day at a time after the graph builds (22% -> 50%)
  const streakCount = Math.max(1, streakDays.length);
  const highlightBuckets = Math.min(24, streakCount);
  for (let h = 0; h < highlightBuckets; h++) {
    const hs = (22 + (h / highlightBuckets) * 24).toFixed(1);
    const he = (24.5 + (h / highlightBuckets) * 24).toFixed(1);
    styles += `
    .hl${h} { animation: hlPop${h} 14s ease-out infinite; }
    @keyframes hlPop${h} {
      0%, ${hs}% { opacity: 0; }
      ${he}%, 86% { opacity: 1; }
      92%, 100% { opacity: 0; }
    }`;
  }

  const graphRects = [];
  const highlightRects = [];
  const highlightColor = mode === 'dark' ? '#F5D0FE' : '#4C1D95';

  weeks.forEach((w, wi) => {
    const bucket = Math.min(13, Math.floor((wi / Math.max(1, weeks.length - 1)) * 13));
    w.contributionDays.forEach((d, di) => {
      const x = (gStartX + wi * step).toFixed(1);
      const y = (gStartY + di * step).toFixed(1);
      const lvl = levelMap[d.contributionLevel] ?? (d.contributionCount > 0 ? 2 : 0);
      graphRects.push(
        `<rect class="wk${bucket}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${palette.squares[lvl]}"/>`
      );

      if (streakIndexByDate.has(d.date)) {
        const sIdx = streakIndexByDate.get(d.date);
        const hBucket = Math.min(highlightBuckets - 1, Math.floor((sIdx / streakCount) * highlightBuckets));
        highlightRects.push(
          `<rect class="hl${hBucket}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.8" fill="${highlightColor}" stroke="${palette.squares[mode === 'dark' ? 4 : 3]}" stroke-width="1"/>`
        );
      }
    });
  });

  // Month labels above the graph
  const monthLabels = [];
  let lastMonth = '';
  weeks.forEach((w, wi) => {
    const first = w.contributionDays[0];
    if (!first) return;
    const m = new Date(`${first.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
    if (m !== lastMonth && wi > 0) {
      lastMonth = m;
      const x = (gStartX + wi * step).toFixed(1);
      monthLabels.push(`<text x="${x}" y="${gStartY - 12}" font-size="11" fill="${palette.muted}">${m}</text>`);
    }
  });

  // Legend below graph
  const legendY = gStartY + 7 * step + 28;
  const legendSquares = palette.squares
    .map((c, i) => `<rect x="${42 + i * 16}" y="-9" width="11" height="11" rx="2.5" fill="${c}"/>`)
    .join('');

  // Right stats column (beside the graph)
  const panelX = 886;
  const panelW = 354;

  const statBlocks = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      value: `${total.toLocaleString('en-US')}`,
      sub: 'Past 12 months',
      y: 78,
    },
    {
      label: 'CURRENT STREAK',
      value: `${current.days} ${current.days === 1 ? 'day' : 'days'}`,
      sub: formatRange(current.start, current.end),
      y: 158,
    },
    {
      label: 'LONGEST STREAK',
      value: `${longest.days} ${longest.days === 1 ? 'day' : 'days'}`,
      sub: formatRange(longest.start, longest.end),
      y: 238,
      accent: true,
    },
  ];

  const statsSvg = statBlocks
    .map(
      (st) => `
    <g transform="translate(${panelX}, ${st.y})">
      <rect x="0" y="0" width="${panelW}" height="68" rx="12" fill="${palette.squares[0]}" stroke="${st.accent ? palette.squares[3] : palette.border}" stroke-width="${st.accent ? '1.5' : '1'}"/>
      <text x="18" y="23" font-size="11" font-weight="700" fill="${palette.muted}">${st.label}</text>
      <text x="18" y="51" font-size="22" font-weight="700" fill="${st.accent ? palette.squares[mode === 'dark' ? 4 : 3] : palette.text}">${esc(st.value)}</text>
      <text x="${panelW - 18}" y="48" text-anchor="end" font-size="11.5" font-weight="400" fill="${palette.muted}">${esc(st.sub)}</text>
    </g>`
    )
    .join('');

  const body = `
  <g transform="translate(40, 32)">
    <rect x="0" y="2" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="20" y="12" font-size="13" font-weight="700" fill="${palette.muted}">CONTRIBUTION GRAPH &amp; STREAK</text>
  </g>
  ${sampleBadge(data.isSample, width - 136, 26, palette)}

  <g>${monthLabels.join('')}</g>
  <g>${graphRects.join('')}</g>
  <g>${highlightRects.join('')}</g>

  <g transform="translate(${gStartX}, ${legendY})">
    <text x="0" y="1" font-size="11" fill="${palette.muted}">Less</text>
    ${legendSquares}
    <text x="130" y="1" font-size="11" fill="${palette.muted}">More</text>
    <rect x="195" y="-9" width="11" height="11" rx="2.5" fill="${highlightColor}" stroke="${palette.squares[mode === 'dark' ? 4 : 3]}" stroke-width="1"/>
    <text x="214" y="1" font-size="11" fill="${palette.muted}">Longest streak highlight</text>
  </g>

  ${statsSvg}
  `;

  const allText =
    'CONTRIBUTION GRAPH & STREAK Sample data Less More Longest streak highlight TOTAL CONTRIBUTIONS CURRENT STREAK LONGEST STREAK Past 12 months No active streak JanFebMarAprMayJunJulAugSepOctNovDec – day days';
  const fontCss = await fonts.cssForText(allText);

  return wrapSvg({
    width,
    height,
    title: 'Contribution Graph and Streak',
    fontCss,
    styles,
    body,
    palette,
  });
}

// 7a. PROJECTS HEADING CARD (1280 x 84)
async function renderProjectsHeader(config, mode, palette, fonts) {
  const width = 1280;
  const height = 84;

  let styles = '';
  const dots = [];
  for (let i = 0; i < 12; i++) {
    const s = (i * 2).toFixed(1);
    const e = (i * 2 + 5).toFixed(1);
    styles += `
    .pd${i} { animation: pdPop${i} 10s ease-out infinite; }
    @keyframes pdPop${i} {
      0%, ${s}% { opacity: 0.25; }
      ${e}%, 85% { opacity: 1; }
      93%, 100% { opacity: 0.25; }
    }`;
    const shade = palette.squares[1 + (i % 4)];
    dots.push(
      `<rect class="pd${i}" x="${width - 44 - (11 - i) * 16}" y="36" width="11" height="11" rx="2.5" fill="${shade}"/>`
    );
  }

  const body = `
  <g transform="translate(40, 36)">
    <rect x="0" y="1" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
    <text x="24" y="12" font-size="16" font-weight="700" fill="${palette.text}">FEATURED PROJECTS</text>
    <text x="214" y="12" font-size="13" font-weight="400" fill="${palette.muted}">// click any card to inspect the repository</text>
  </g>
  ${dots.join('')}
  `;

  const fontCss = await fonts.cssForText('FEATURED PROJECTS // click any card to inspect the repository');
  return wrapSvg({
    width,
    height,
    title: 'Featured Projects',
    fontCss,
    styles,
    body,
    palette,
  });
}

// 7b. PROJECT CARD — half width (630 x 216)
async function renderProjectCard(project, index, mode, palette, fonts) {
  const width = 630;
  const height = 216;
  const lines = wrapText(project.description, 56, 2);
  const langColor = LANG_COLORS[project.language] || palette.squares[3];

  let styles = `
    .pcard { animation: pFade 11s ease-out infinite; }
    @keyframes pFade {
      0%, ${(index * 2).toFixed(1)}% { opacity: 0; }
      ${(index * 2 + 8).toFixed(1)}%, 86% { opacity: 1; }
      94%, 100% { opacity: 0; }
    }
  `;

  // Top-right mini contribution bar (8 squares)
  const miniSquares = [];
  for (let i = 0; i < 8; i++) {
    const s = (index * 2 + i * 1.4).toFixed(1);
    const e = (index * 2 + i * 1.4 + 4.5).toFixed(1);
    styles += `
    .ms${i} { animation: msPop${i} 11s ease-out infinite; }
    @keyframes msPop${i} {
      0%, ${s}% { opacity: 0; }
      ${e}%, 86% { opacity: 1; }
      94%, 100% { opacity: 0; }
    }`;
    const shade = palette.squares[1 + ((i + index) % 4)];
    miniSquares.push(
      `<rect class="ms${i}" x="${width - 32 - (7 - i) * 14}" y="28" width="10" height="10" rx="2.5" fill="${shade}"/>`
    );
  }

  let tagX = 32;
  const tagPills = (project.tags || []).slice(0, 3).map((tag) => {
    const w = Math.max(54, tag.length * 8.2 + 22);
    const pill = `
    <g transform="translate(${tagX}, 160)">
      <rect x="0" y="0" width="${w}" height="26" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${w / 2}" y="17" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.muted}">${esc(tag)}</text>
    </g>`;
    tagX += w + 10;
    return pill;
  });

  const body = `
  <g class="pcard">
    <!-- Repo title -->
    <g transform="translate(32, 36)">
      <rect x="0" y="-12" width="14" height="14" rx="3.5" fill="${palette.squares[mode === 'dark' ? 4 : 3]}"/>
      <text x="24" y="0" font-size="19" font-weight="700" fill="${palette.text}">${esc(project.name)}</text>
    </g>
    ${miniSquares.join('')}

    <!-- Description -->
    <text x="32" y="84" font-size="14" font-weight="400" fill="${palette.muted}">${esc(lines[0] || '')}</text>
    ${lines[1] ? `<text x="32" y="106" font-size="14" font-weight="400" fill="${palette.muted}">${esc(lines[1])}</text>` : ''}

    <!-- Language dot -->
    <g transform="translate(32, 136)">
      <circle cx="5" cy="-4" r="5" fill="${langColor}"/>
      <text x="18" y="0" font-size="12.5" font-weight="700" fill="${palette.text}">${esc(project.language)}</text>
      <text x="${width - 64}" y="0" text-anchor="end" font-size="12" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">Open repo -&gt;</text>
    </g>

    <!-- Tags -->
    ${tagPills.join('')}
  </g>
  `;

  const allText = `${project.name}${project.description}${project.language}${(project.tags || []).join('')}Open repo ->…`;
  const fontCss = await fonts.cssForText(allText);

  return wrapSvg({
    width,
    height,
    title: `${project.name} — ${project.description}`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// 8. LINK BUTTON CARD (300 x 104)
async function renderLinkCard(link, index, mode, palette, fonts) {
  const width = 300;
  const height = 104;
  const iconPath = getIconPath(link.icon);
  const iconColor = mode === 'dark' ? palette.squares[4] : palette.squares[3];

  let styles = `
    .lcard { animation: lPop 11s ease-out infinite; }
    @keyframes lPop {
      0%, ${(index * 3).toFixed(1)}% { opacity: 0; transform: translateY(5px); }
      ${(index * 3 + 7).toFixed(1)}%, 86% { opacity: 1; transform: translateY(0); }
      94%, 100% { opacity: 0; transform: translateY(-4px); }
    }
  `;

  const accentCols = [0, 1, 2, 3].map((r) => {
    const shade = palette.squares[1 + ((r + index) % 4)];
    return `<rect x="${width - 26}" y="${22 + r * 16}" width="10" height="10" rx="2.5" fill="${shade}"/>`;
  });

  const body = `
  <g class="lcard">
    <rect x="20" y="24" width="56" height="56" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <g transform="translate(34, 38) scale(1.16)">
      <path d="${iconPath}" fill="${iconColor}"/>
    </g>
    <text x="92" y="47" font-size="16" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
    <text x="92" y="69" font-size="11.5" font-weight="400" fill="${palette.muted}">${esc(link.handle)}</text>
    ${accentCols.join('')}
  </g>
  `;

  const allText = `${link.label}${link.handle}`;
  const fontCss = await fonts.cssForText(allText);

  return wrapSvg({
    width,
    height,
    title: `${link.label} (${link.handle})`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// 9. FOOTER CARD (1280 x 136)
async function renderFooter(config, mode, palette, fonts) {
  const width = 1280;
  const height = 136;
  const barCount = 44;
  const startX = 40;
  const barY = 58;
  const cell = 21;
  const gap = 6.2;
  const step = cell + gap;

  let styles = `
    .doneTxt { animation: donePop 12s ease-out infinite; }
    @keyframes donePop {
      0%, 42% { opacity: 0; }
      48%, 86% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
  `;

  const barRects = [];
  for (let i = 0; i < barCount; i++) {
    const x = (startX + i * step).toFixed(1);
    const s = (4 + (i / barCount) * 34).toFixed(1);
    const e = (7 + (i / barCount) * 34).toFixed(1);
    const cs = (86 + (i / barCount) * 6).toFixed(1);
    const ce = Math.min(97, 89 + (i / barCount) * 6).toFixed(1);
    styles += `
    .fb${i} { animation: fbPop${i} 12s ease-out infinite; }
    @keyframes fbPop${i} {
      0%, ${s}% { opacity: 0; }
      ${e}%, ${cs}% { opacity: 1; }
      ${ce}%, 100% { opacity: 0; }
    }`;
    const shade = palette.squares[1 + Math.min(3, Math.floor((i / barCount) * 4))];
    barRects.push(
      `<rect x="${x}" y="${barY}" width="${cell}" height="${cell}" rx="4" fill="${palette.squares[0]}"/>`,
      `<rect class="fb${i}" x="${x}" y="${barY}" width="${cell}" height="${cell}" rx="4" fill="${shade}"/>`
    );
  }

  const body = `
  <text x="40" y="38" font-size="14" font-weight="700" fill="${palette.text}">$ git push origin main</text>
  <text x="${width - 40}" y="38" text-anchor="end" font-size="12.5" font-weight="400" fill="${palette.muted}">github.com/${esc(config.username)}</text>
  <g>${barRects.join('')}</g>
  <text class="doneTxt" x="40" y="108" font-size="13.5" font-weight="700" fill="${palette.squares[mode === 'dark' ? 4 : 3]}">Everything up-to-date</text>
  `;

  const fontCss = await fonts.cssForText(`$ git push origin main Everything up-to-date github.com/${config.username}`);
  return wrapSvg({
    width,
    height,
    title: 'git push origin main — Everything up-to-date',
    fontCss,
    styles,
    body,
    palette,
  });
}

function pictureTag(name, alt, widthAttr) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg">
  <img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${widthAttr}">
</picture>`;
}

function buildReadme(config) {
  const projectLinks = config.projects.slice(0, 4).map((p, idx) => {
    const pic = pictureTag(`project-${idx + 1}`, `${p.name}: ${p.description}`, '49%');
    return `<a href="${p.url}">\n${pic}\n</a>`;
  });

  const linkButtons = config.links.slice(0, 4).map((l, idx) => {
    const pic = pictureTag(`link-${idx + 1}`, `${l.label} — ${l.handle}`, '23%');
    return `<a href="${l.url}">\n${pic}\n</a>`;
  });

  return `<p align="center">
${pictureTag('header', `${config.displayName} — ${config.role}`, '100%')}
</p>

<p align="center">
${pictureTag('about', `About ${config.displayName} as git log`, '100%')}
</p>

<p align="center">
${pictureTag('stack', `${config.displayName}'s tech stack`, '100%')}
</p>

<p align="center">
${pictureTag('stats', `${config.username}'s GitHub stats`, '49%')}
${pictureTag('languages', `${config.username}'s top languages`, '49%')}
</p>

<p align="center">
${pictureTag('streak', `${config.username}'s contribution graph and streak`, '100%')}
</p>

<p align="center">
${pictureTag('projects-header', 'Featured projects', '100%')}
</p>

<p align="center">
${projectLinks[0]}
${projectLinks[1]}
</p>

<p align="center">
${projectLinks[2]}
${projectLinks[3]}
</p>

<p align="center">
${linkButtons.join('\n')}
</p>

<p align="center">
${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const data = await loadGitHubData(config.username);
  const avatarGrid = await loadAvatarGrid(config.avatar, config.avatarCircularMask !== false);
  const [regBuf, boldBuf] = await Promise.all([
    fs.readFile(FONT_REGULAR_PATH),
    fs.readFile(FONT_BOLD_PATH),
  ]);
  const fonts = new FontEmbedder(regBuf, boldBuf);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  for (const mode of ['light', 'dark']) {
    const palette = config.theme[mode];
    const outputs = [
      ['header', await renderHeader(config, avatarGrid, mode, palette, fonts)],
      ['about', await renderAbout(config, mode, palette, fonts)],
      ['stack', await renderStack(config, mode, palette, fonts)],
      ['stats', await renderStats(data, mode, palette, fonts)],
      ['languages', await renderLanguages(data, mode, palette, fonts)],
      ['streak', await renderStreak(data, mode, palette, fonts)],
      ['projects-header', await renderProjectsHeader(config, mode, palette, fonts)],
      ['footer', await renderFooter(config, mode, palette, fonts)],
    ];

    for (let i = 0; i < Math.min(4, config.projects.length); i++) {
      outputs.push([
        `project-${i + 1}`,
        await renderProjectCard(config.projects[i], i, mode, palette, fonts),
      ]);
    }

    for (let i = 0; i < Math.min(4, config.links.length); i++) {
      outputs.push([
        `link-${i + 1}`,
        await renderLinkCard(config.links[i], i, mode, palette, fonts),
      ]);
    }

    for (const [name, svg] of outputs) {
      const filePath = path.join(CARDS_DIR, `${name}-${mode}.svg`);
      await fs.writeFile(filePath, svg, 'utf8');
      written.push(path.relative(ROOT, filePath));
    }
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(
    `Rendered ${written.length} SVG cards (${data.isSample ? 'sample data' : 'live GitHub data'}) and updated README.md.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
