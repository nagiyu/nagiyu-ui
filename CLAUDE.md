# CLAUDE.md

## 運用ルール

運用ルール・skill・agent・docs は [nagiyu-platform](https://github.com/nagiyu/nagiyu-platform) にある。
このリポジトリだけでセッションが始まったら、nagiyu-platform を add_repo で足して、その CLAUDE.md を読むこと。

## このリポジトリ固有のこと

- `@nagiyu/ui` を出す。中身は nagiyu-platform の `libs/ui` から移したもので、0.2.0 までは nagiyu-platform から publish していた
- `docs/` の文書は frontmatter の `sources` に出典を持つが、nagiyu-platform のような `sources_hash` の検査はない。`sources` に含まれるコードを変えたら、文書の本文が今のコードと合っているかを自分で確かめる
- `src/` にある `libs/ui` という言及 (`NotFoundView.tsx` のコメント) は、移す前の名前の残り。コードの移し替えと別に直す
