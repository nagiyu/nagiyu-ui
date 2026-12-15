import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/*
 * Button の outline / ghost、Chip の outline、Link は、背景を塗らずにアクションの色を文字に使う。
 * ライトのテーマで、その文字色が明るい背景 (canvas / surface / subtle) の上で
 * WCAG AA の通常の文字の基準 (4.5:1) を満たすことを、tokens.css の値から確かめる。
 */

const css = readFileSync(join(__dirname, '../../../src/styles/tokens.css'), 'utf8');

const primitives = new Map<string, string>(
  [...css.matchAll(/--(primitive-[\w-]+):\s*(#[0-9a-f]{6});/gi)].map((m) => [m[1], m[2]])
);

const lightBlock = (() => {
  const start = css.indexOf(":root,\n[data-theme='light'] {");
  return css.slice(start, css.indexOf('}', start));
})();

/** ライトのテーマの Semantic の色を、Primitive の具体値に解決する */
function lightColor(name: string): string | undefined {
  const m = lightBlock.match(new RegExp(`--${name}:\\s*var\\(--(primitive-[\\w-]+)\\);`));
  return m ? primitives.get(m[1]) : undefined;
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

/** 部品が文字に使う Semantic の変数。warning だけは、背景の色と別の文字用の変数を使う */
const textColors: Record<string, string[]> = {
  primary: ['color-action-primary', 'color-action-primary-hover', 'color-action-primary-active'],
  secondary: [
    'color-action-secondary',
    'color-action-secondary-hover',
    'color-action-secondary-active',
  ],
  danger: ['color-action-danger', 'color-action-danger-hover', 'color-action-danger-active'],
  success: ['color-action-success', 'color-action-success-hover', 'color-action-success-active'],
  warning: ['color-action-warning-text', 'color-action-warning-text-hover'],
};
const backgrounds = ['color-bg-canvas', 'color-bg-surface', 'color-bg-subtle'];

describe('ライトの明るい背景の上の、アクションの文字色のコントラスト', () => {
  for (const [role, names] of Object.entries(textColors)) {
    for (const name of names) {
      for (const bgName of backgrounds) {
        it(`${role} の ${name} が ${bgName} の上で 4.5:1 以上であること`, () => {
          const fg = lightColor(name);
          const bg = lightColor(bgName);
          expect(fg).toBeDefined();
          expect(bg).toBeDefined();
          expect(contrast(fg!, bg!)).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
  }
});
