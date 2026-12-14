# CLAUDE.md

## 運用ルール

運用ルール・skill・agent・docs は [nagiyu-platform](https://github.com/nagiyu/nagiyu-platform) にある。
このリポジトリだけでセッションが始まったら、nagiyu-platform を add_repo で足して、その CLAUDE.md を読むこと。

## このリポジトリ固有のこと

- `@nagiyu/ui` を出す。中身は nagiyu-platform の `libs/ui` から移したもので、0.2.0 までは nagiyu-platform から publish していた
- `docs/` の文書は frontmatter の `sources` と `sources_hash` で出典を持ち、PR で `.github/workflows/docs-sources.yml` が検査する。`sources` のコードを変えたら、文書の本文が今のコードと合っているかを確かめ、push の前に手元でハッシュを計算して `sources_hash` に書く (計算の仕方は nagiyu-workflows の README の「sources_hash の更新」にある)。PR のコメントに出るハッシュは、検査が落ちたときの確かめに使う
- `infra/` は、Storybook の配信と GitHub Actions 用のロールを置く CDK のアプリで、ルートとは別の npm プロジェクト (`private`)。`npm ci` と各 script は `infra/` で行い、npm パッケージの中身には入らない
- `docs-site/` は、`docs/` を GitHub Pages に公開する VitePress のサイトで、形を nagiyu-package-template にそろえる。`infra/` と同じく、ルートとは別の npm プロジェクト (`private`)。`npm ci` と各 script は `docs-site/` で行う
