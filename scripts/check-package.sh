#!/usr/bin/env bash
# pack した tarball を別のディレクトリに入れ、使う側と同じ形で読めるかを確かめる。
# files や exports、ビルドの書き損じは、リポジトリの中のファイルを直接見ても気づけず、publish してから表に出るため、tarball で見る
set -euo pipefail

repo_dir=$(cd "$(dirname "$0")/.." && pwd)
work_dir=$(mktemp -d)
trap 'rm -rf "$work_dir"' EXIT

# npm pack は prepack でビルドするので、publish と同じ中身になる
tarball=$(cd "$repo_dir" && npm pack --silent --pack-destination "$work_dir" | tail -n 1)

consumer="$work_dir/consumer"
mkdir -p "$consumer"
cd "$consumer"
# package.json に type を書かず、既定の CommonJS の使う側にする。ESM の確認は .mjs で行う
npm init -y >/dev/null

# 使う側が用意する peerDependencies を、package.json の宣言どおりの範囲で入れる。
# eslint と vite は peerDependencies に無いが、配った設定で実際に lint が走るか、バンドラーで読めるかを確かめるために入れる
peers=$(node -e '
  const peer = JSON.parse(process.argv[1]).peerDependencies;
  console.log(Object.entries(peer).map(([name, range]) => `${name}@${range}`).join("\n"));
' "$(tar -xzOf "$work_dir/$tarball" package/package.json)")
mapfile -t peer_args <<<"$peers"
npm install --silent --no-save --no-package-lock "$work_dir/$tarball" "${peer_args[@]}" typescript@6 @types/node@26 @types/react@19 eslint@10 typescript-eslint@8 vite@8

# exports の入口を、require と import の両方で読む。
# 部品の入口は、素の Node では読めない。CSS Modules を import していて、ESM 側は JSX を変換しない `.jsx` で配るため、
# 使う側のバンドラー (Next.js・Vite・Jest) を前提にした作りである。そこで読み方を分ける
# - CJS: dist/cjs の {"type": "commonjs"} が無いと ESM として読まれて壊れるので、require で見る。`.css` は空のモジュールとして読む
# - ESM: 素の Node で読めるのは tokens だけ。ほかは、使う側のバンドラーに見立てた Vite でバンドルして読む
cat > check.cjs <<'CJS'
require.extensions['.css'] = (module) => {
  module.exports = {};
};

const ui = require('@nagiyu/ui');
const sessionProvider = require('@nagiyu/ui/session-provider');
const serviceLayout = require('@nagiyu/ui/service-layout');
const tokens = require('@nagiyu/ui/tokens');
if (typeof ui.Button === 'undefined') throw new Error('require: @nagiyu/ui が読めない');
if (typeof sessionProvider.SessionHeader === 'undefined') throw new Error('require: @nagiyu/ui/session-provider が読めない');
if (typeof serviceLayout.default === 'undefined') throw new Error('require: @nagiyu/ui/service-layout が読めない');
if (Object.keys(tokens).length === 0) throw new Error('require: @nagiyu/ui/tokens が読めない');

// CSS は読み込まずに、解決できることだけを見る
require.resolve('@nagiyu/ui/tokens.css');
require.resolve('@nagiyu/ui/base.css');
CJS

cat > check.mjs <<'MJS'
import * as tokens from '@nagiyu/ui/tokens';
import eslintConfig from '@nagiyu/ui/eslint';

if (Object.keys(tokens).length === 0) throw new Error('import: @nagiyu/ui/tokens が読めない');

// 配った ESLint の設定は、flat config の配列で、MUI の import を制限するルールを持つ
if (!Array.isArray(eslintConfig)) throw new Error('import: @nagiyu/ui/eslint が配列でない');
if (!eslintConfig.some((config) => config.rules?.['no-restricted-imports'])) {
  throw new Error('import: @nagiyu/ui/eslint に no-restricted-imports のルールがない');
}
MJS

cat > bundle-entry.mjs <<'MJS'
import * as ui from '@nagiyu/ui';
import * as sessionProvider from '@nagiyu/ui/session-provider';
import * as serviceLayout from '@nagiyu/ui/service-layout';

if (typeof ui.Button === 'undefined') throw new Error('import: @nagiyu/ui が読めない');
if (typeof sessionProvider.SessionHeader === 'undefined') throw new Error('import: @nagiyu/ui/session-provider が読めない');
if (typeof serviceLayout.default === 'undefined') throw new Error('import: @nagiyu/ui/service-layout が読めない');
MJS
cat > vite.config.mjs <<'MJS'
export default {
  build: { ssr: 'bundle-entry.mjs', outDir: 'bundled', emptyOutDir: true },
  // @nagiyu/ui だけをバンドルに入れ、peerDependencies は外から読む
  ssr: { noExternal: ['@nagiyu/ui'] },
  logLevel: 'error',
};
MJS

node check.cjs
node check.mjs
npx --no-install vite build
node bundled/bundle-entry.mjs
test -e node_modules/@nagiyu/ui/dist/src/styles/tokens.css
test -e node_modules/@nagiyu/ui/dist/src/styles/base.css

# 配った設定で実際に lint が走り、制限した MUI の import がエラーになることを見る。
# 制限していないもの (Box) はエラーにならない
mkdir -p lint-target
cat > lint-target/restricted.ts <<'TS'
import { Button } from '@mui/material';

export { Button };
TS
cat > lint-target/allowed.ts <<'TS'
import { Box } from '@mui/material';

export { Box };
TS
cat > eslint.config.mjs <<'MJS'
import ui from '@nagiyu/ui/eslint';

import { parser } from 'typescript-eslint';

export default [{ files: ['**/*.ts'], languageOptions: { parser } }, ...ui];
MJS
# 落ちたことだけでなく、no-restricted-imports で落ちたことを見る。設定の読み込みの失敗などで落ちても、気づけるように
if lint_output=$(npx --no-install eslint lint-target/restricted.ts 2>&1); then
  echo "Button の直接 import が lint を通ってしまった" >&2
  exit 1
fi
if ! grep -q 'no-restricted-imports' <<<"$lint_output"; then
  echo "lint が no-restricted-imports 以外の理由で落ちた" >&2
  echo "$lint_output" >&2
  exit 1
fi
npx --no-install eslint lint-target/allowed.ts

# 型は、使う側のバンドラー (Next.js) と同じ bundler の解決で見る。dist/src の型は拡張子なしで import し合っており、nodenext では解決できない。
# 配った型で検査されていることを、間違った型の引数が型エラーになることで見る。型が any に落ちると、ここで気づける
cat > types-check.tsx <<'TYPES'
import { Button, buildSignInUrl } from '@nagiyu/ui';
import type { ThemeMode } from '@nagiyu/ui/tokens';

buildSignInUrl('https://auth.example.com');
// @ts-expect-error 数値でない引数は型エラーになる
buildSignInUrl(123);
// @ts-expect-error 存在しない variant は型エラーになる
void (<Button variant="unknown">x</Button>);
export type { ThemeMode };
TYPES
npx --no-install tsc --noEmit --strict --module esnext --moduleResolution bundler --jsx react-jsx --skipLibCheck --types node types-check.tsx

echo "ok: @nagiyu/ui"
