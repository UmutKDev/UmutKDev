#!/usr/bin/env node
// Builds the hand-made profile SVGs (dark + light pairs) from assets/tokens.json.
//
// Text is converted to outlined paths with opentype.js, so the SVGs render the
// same everywhere: GitHub serves README images in a sandbox that blocks external
// fonts. Fonts: Fraunces, Geist and Geist Mono (SIL Open Font License).
//
// Usage: npm run build:assets
import opentypeCjs from 'opentype.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// opentype.js ships CommonJS as its main entry; normalise the import shape.
const opentype = opentypeCjs.parse ? opentypeCjs : opentypeCjs.default;
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(readFileSync(join(root, 'assets/tokens.json'), 'utf8'));
const { identity, themes } = tokens;

// ---------------------------------------------------------------- fonts ---

const fontCache = new Map();

/** Loads every unicode-range subset of a @fontsource family at one weight. */
function family(pkg, file, weight) {
  const key = `${pkg}/${weight}`;
  if (fontCache.has(key)) return fontCache.get(key);
  const fonts = ['latin', 'latin-ext'].map((subset) => {
    const path = join(root, 'node_modules/@fontsource', pkg, 'files', `${file}-${subset}-${weight}-normal.woff`);
    const buf = readFileSync(path);
    return opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  });
  fontCache.set(key, fonts);
  return fonts;
}

const FONTS = {
  display: () => family('fraunces', 'fraunces', 600),
  sans: () => family('geist', 'geist', 400),
  sansMedium: () => family('geist', 'geist', 500),
  mono: () => family('geist-mono', 'geist-mono', 400),
  monoMedium: () => family('geist-mono', 'geist-mono', 500),
};

const r2 = (n) => Math.round(n * 100) / 100;

/**
 * Serialises opentype.js path commands. Path#toPathData() is not used because
 * opentype.js 2.0.0 sometimes prints "NaN" for valid coordinates, which makes
 * browsers stop drawing the rest of the path.
 */
function pathData(path) {
  const n = (v) => {
    if (!Number.isFinite(v)) throw new Error(`Non-finite coordinate in glyph path: ${v}`);
    return String(r2(v));
  };
  return path.commands
    .map((c) => {
      switch (c.type) {
        case 'M':
        case 'L':
          return `${c.type}${n(c.x)} ${n(c.y)}`;
        case 'Q':
          return `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
        case 'C':
          return `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
        case 'Z':
          return 'Z';
        default:
          throw new Error(`Unknown path command ${c.type}`);
      }
    })
    .join('');
}

/**
 * Lays a string out as one SVG path. Each character comes from the first subset
 * that has it (the latin subset has no "ğ", latin-ext does). Kerning applies
 * between neighbours from the same subset.
 */
function shape(text, { font, size, tracking = 0 }) {
  const subsets = FONTS[font]();
  let x = 0;
  let prev = null;
  const parts = [];
  for (const ch of text) {
    const f = subsets.find((s) => s.charToGlyphIndex(ch) > 0);
    if (!f) throw new Error(`No glyph for "${ch}" (U+${ch.codePointAt(0).toString(16)}) in ${font}`);
    const glyph = f.charToGlyph(ch);
    const scale = size / f.unitsPerEm;
    if (prev && prev.font === f) x += f.getKerningValue(prev.glyph, glyph) * scale;
    parts.push({ glyph, x, scale });
    x += glyph.advanceWidth * scale + tracking;
    prev = { font: f, glyph };
  }
  const width = x - tracking;
  return {
    width,
    /** x of each character's start, plus the end of the line (length n + 1). */
    stops: [...parts.map((p) => p.x), width],
    /** SVG path data with the text's baseline-left at (ox, oy). */
    d(ox, oy) {
      return parts
        .map(({ glyph, x: gx }) => pathData(glyph.getPath(ox + gx, oy, size)))
        .filter(Boolean)
        .join('');
    },
  };
}

function text(str, { x, y, fill, anchor = 'start', ...opts }) {
  const s = shape(str, opts);
  const ox = anchor === 'end' ? x - s.width : anchor === 'middle' ? x - s.width / 2 : x;
  return { svg: `<path fill="${fill}" d="${s.d(ox, y)}"/>`, width: s.width, x: ox, stops: s.stops };
}

// ------------------------------------------------------------- contrast ---

function luminance(hex) {
  const [r, g, b] = hex
    .replace('#', '')
    .match(/../g)
    .map((h) => parseInt(h, 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (hi + 0.05) / (lo + 0.05);
}

const failures = [];
function requireContrast(theme, fg, bg, min = 4.5) {
  const ratio = contrast(themes[theme][fg], themes[theme][bg]);
  const line = `${theme.padEnd(5)} ${fg.padEnd(8)} on ${bg.padEnd(7)} ${ratio.toFixed(2)}:1`;
  if (ratio < min) failures.push(`${line} (needs ${min}:1)`);
  console.log(`  ${ratio >= min ? 'ok ' : 'LOW'} ${line}`);
}

// ----------------------------------------------------------------- hero ---

// Two layouts. README.md's <picture> uses "compact" below GitHub's lg breakpoint
// (max-width: 1011px, a viewport width): phones, and tablets where the profile
// sidebar squeezes the README column to about 400-640px. "wide" is for the
// desktop column (about 630-850px).
const LAYOUTS = {
  wide: {
    W: 880, H: 300, BAR: 46, PAD: 44, barSize: 15,
    prompt: { size: 18, y: 104 },
    name: { size: 66, y: 180 },
    role: { size: 16, tracking: 1.6, ys: [218] },
    tagline: { size: 27, y: 262 },
    glowR: 360,
  },
  compact: {
    W: 520, H: 330, BAR: 40, PAD: 30, barSize: 14,
    prompt: { size: 16, y: 88 },
    name: { size: 54, y: 152 },
    role: { size: 15, tracking: 1.4, ys: [192, 216] },
    tagline: { size: 24, y: 272 },
    glowR: 260,
  },
};

function hero(themeName, layoutName) {
  const t = themes[themeName];
  const L = LAYOUTS[layoutName];
  const { W, H, BAR, PAD } = L;

  // The compact layout breaks the role after its first segment.
  const roleParts = identity.role.split(' · ');
  const roleLines = L.role.ys.length === 1 ? [identity.role] : [roleParts[0], roleParts.slice(1).join(' · ')];

  const barLabel = text(identity.prompt.replace(' $', ''), { font: 'mono', size: L.barSize, x: W - 22, y: BAR / 2 + L.barSize * 0.35, fill: t.inkSoft, anchor: 'end' });
  const prompt = text(identity.prompt, { font: 'mono', size: L.prompt.size, x: PAD, y: L.prompt.y, fill: t.accent });
  const command = text(identity.command, { font: 'mono', size: L.prompt.size, x: PAD + prompt.width + L.prompt.size * 0.6, y: L.prompt.y, fill: t.ink });
  const name = text(identity.name, { font: 'display', size: L.name.size, x: PAD - L.name.size * 0.045, y: L.name.y, fill: t.ink });
  const roles = roleLines.map((line, i) => text(line, { font: 'monoMedium', size: L.role.size, tracking: L.role.tracking, x: PAD, y: L.role.ys[i], fill: t.inkSoft }));
  const tagline = text(identity.tagline, { font: 'sans', size: L.tagline.size, x: PAD, y: L.tagline.y, fill: t.ink });

  for (const part of [name, ...roles, tagline]) {
    if (part.x + part.width > W - PAD + 8) throw new Error(`Text overflows the ${layoutName} hero by ${r2(part.x + part.width - W + PAD)}px`);
  }

  const ts = L.tagline.size;
  const caret = { x: r2(PAD + tagline.width + ts * 0.22), y: r2(L.tagline.y - ts * 0.78), w: r2(ts * 0.48), h: r2(ts) };

  // Typewriter. The tagline is hidden by one cover cell per letter; cell k spans
  // from letter k to the end of the line and repeats the backdrop (bg, glow,
  // dots), so the stacked cells look exactly like the background. Cell k fades
  // out when letter k is typed, so every frame ends on a whole letter. Cells are
  // transparent by default: without CSS animation, or with reduced motion, the
  // tagline is simply visible. Only opacity and translate are animated.
  const DELAY = 0.7;
  const DURATION = 1.7;
  const { stops } = tagline;
  const n = stops.length - 1;
  const at = (k) => r2(DELAY + (DURATION * k) / n);
  const top = r2(L.tagline.y - ts * 0.98);
  const height = r2(ts * 1.32);
  const right = r2(caret.x + caret.w + 2);
  const cells = stops.slice(0, n).map((sx, k) => {
    const x = r2(PAD + sx - (k === 0 ? 2 : 0));
    const geo = `x="${x}" y="${top}" width="${r2(right - x)}" height="${height}"`;
    return `<g class="cell c${k}"><rect ${geo} fill="${t.bg}"/><rect ${geo} fill="url(#glow)"/><rect ${geo} fill="url(#dots)" opacity="${themeName === 'dark' ? 0.22 : 0.28}" mask="url(#fadeMask)"/></g>`;
  });
  const cellDelays = stops.slice(0, n).map((_, k) => `.c${k}{animation-delay:${at(k + 1)}s}`).join('');
  // Chrome can end an animation at progress 0.99999… instead of 1, which makes a
  // steps() easing hold the previous frame forever. So cells fade with a 1ms
  // linear easing, and the caret reaches its last stop before its animation ends.
  const CARET_DURATION = DURATION + 0.2;
  const caretFrames =
    stops.map((sx, k) => `${r2(((DURATION * k) / n / CARET_DURATION) * 100)}%{transform:translateX(${r2(sx - tagline.width)}px)}`).join('') +
    '100%{transform:translateX(0)}';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
<title id="title">${identity.name}</title>
<desc id="desc">${identity.prompt} ${identity.command}: ${identity.name}, full-stack developer at ThinkCut in Bursa, Türkiye. ${identity.tagline}</desc>
<style>
.cell{opacity:0}
@media (prefers-reduced-motion:no-preference){
.cell{animation:off 1ms linear both}
${cellDelays}
.caret{animation:caret ${CARET_DURATION}s steps(1,end) ${DELAY}s both,blink 1.1s steps(1,end) ${r2(DELAY + DURATION + 0.2)}s 6}
}
@keyframes off{from{opacity:1}to{opacity:0}}
@keyframes caret{${caretFrames}}
@keyframes blink{50%{opacity:0}}
</style>
<defs>
<clipPath id="window"><rect width="${W}" height="${H}" rx="14"/></clipPath>
<pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.15" fill="${t.inkSoft}"/></pattern>
<linearGradient id="fade" x1="0" x2="1" y1="0" y2="0"><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
<mask id="fadeMask"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
<radialGradient id="glow" cx="${W - L.glowR / 3}" cy="${BAR + 10}" r="${L.glowR}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${t.accent}" stop-opacity="${themeName === 'dark' ? 0.16 : 0.1}"/><stop offset="1" stop-color="${t.accent}" stop-opacity="0"/></radialGradient>
</defs>
<g clip-path="url(#window)">
<rect width="${W}" height="${H}" fill="${t.bg}"/>
<rect y="${BAR}" width="${W}" height="${H - BAR}" fill="url(#glow)"/>
<rect y="${BAR}" width="${W}" height="${H - BAR}" fill="url(#dots)" opacity="${themeName === 'dark' ? 0.22 : 0.28}" mask="url(#fadeMask)"/>
<rect width="${W}" height="${BAR}" fill="${t.bgSoft}"/>
<path d="M0 ${BAR - 0.5}H${W}" stroke="${t.line}"/>
<circle cx="24" cy="${BAR / 2}" r="5.5" fill="${t.lineStrong}"/><circle cx="44" cy="${BAR / 2}" r="5.5" fill="${t.lineStrong}"/><circle cx="64" cy="${BAR / 2}" r="5.5" fill="${t.lineStrong}"/>
${barLabel.svg}
${prompt.svg}
${command.svg}
${name.svg}
${roles.map((r) => r.svg).join('\n')}
${tagline.svg}
${cells.join('\n')}
<rect class="caret" x="${caret.x}" y="${caret.y}" width="${caret.w}" height="${caret.h}" rx="1.5" fill="${t.accent}"/>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="13.5" fill="none" stroke="${t.lineStrong}"/>
</svg>
`;
}

// --------------------------------------------------------------- status ---

function status(themeName) {
  const t = themes[themeName];
  const H = 30;
  const label = shape(identity.status, { font: 'sansMedium', size: 13 });
  const W = Math.ceil(34 + label.width + 14);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title">
<title id="title">${identity.status}</title>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${(H - 1) / 2}" fill="${t.bgSoft}" stroke="${t.lineStrong}"/>
<circle cx="17" cy="15" r="6.5" fill="${t.live}" opacity=".22"/>
<circle cx="17" cy="15" r="3.5" fill="${t.live}"/>
<path fill="${t.ink}" d="${label.d(32, 19.6)}"/>
</svg>
`;
}

// ---------------------------------------------------------------- build ---

console.log('contrast');
for (const theme of Object.keys(themes)) {
  requireContrast(theme, 'ink', 'bg');
  requireContrast(theme, 'inkSoft', 'bg');
  requireContrast(theme, 'inkSoft', 'bgSoft');
  requireContrast(theme, 'accent', 'bg');
  requireContrast(theme, 'ink', 'bgSoft');
  requireContrast(theme, 'live', 'bgSoft', 3); // non-text indicator
}
if (failures.length) {
  console.error(`\nContrast check failed:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}

const outputs = {
  'assets/hero-dark.svg': hero('dark', 'wide'),
  'assets/hero-light.svg': hero('light', 'wide'),
  'assets/hero-compact-dark.svg': hero('dark', 'compact'),
  'assets/hero-compact-light.svg': hero('light', 'compact'),
  'assets/status-dark.svg': status('dark'),
  'assets/status-light.svg': status('light'),
};

console.log('\nwrite');
for (const [file, svg] of Object.entries(outputs)) {
  writeFileSync(join(root, file), svg);
  console.log(`  ${file}  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
}
