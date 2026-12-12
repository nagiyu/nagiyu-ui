import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/*
 * Button と Chip の solid は、アクション色の背景に `-fg` の文字を載せる。
 * その組が WCAG AA の通常の文字の基準 (4.5:1) を満たすことを、tokens.css の値から確かめる。
 */

const css = readFileSync(join(__dirname, '../../../src/styles/tokens.css'), 'utf8');

const primitives = new Map<string, string>(
  [...css.matchAll(/--(primitive-[a-z]+-?\w*):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1], m[2]])
);

/** テーマのブロックから、Semantic の変数を Primitive の色に解決する */
function semanticColors(selector: string): Map<string, string> {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf('}', start));
  const colors = new Map<string, string>();
  for (const m of block.matchAll(/--(color-[\w-]+):\s*var\(--(primitive-[\w-]+)\);/g)) {
    const hex = primitives.get(m[2]);
    if (hex) colors.set(m[1], hex);
  }
  return colors;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const themes = {
  light: ":root,\n[data-theme='light'] {",
  dark: "[data-theme='dark'] {",
};
const roles = ['primary', 'secondary', 'danger', 'success', 'warning'] as const;
const states = ['', '-hover', '-active'] as const;

describe('アクション色と -fg のコントラスト', () => {
  for (const [theme, selector] of Object.entries(themes)) {
    const colors = semanticColors(selector);
    for (const role of roles) {
      for (const state of states) {
        it(`${theme} の ${role}${state} が 4.5:1 以上であること`, () => {
          const bg = colors.get(`color-action-${role}${state}`);
          const fg = colors.get(`color-action-${role}-fg`);
          expect(bg).toBeDefined();
          expect(fg).toBeDefined();
          expect(contrast(bg!, fg!)).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
  }
});
