# CLAUDE.md

## 運用ルール

運用ルール・skill・agent・docs は [nagiyu-platform](https://github.com/nagiyu/nagiyu-platform) にある。
このリポジトリだけでセッションが始まったら、nagiyu-platform を add_repo で足して、その CLAUDE.md を読むこと。

## このリポジトリ固有のこと

- `@nagiyu/ui` を出す。中身は nagiyu-platform の `libs/ui` から移したもので、0.2.0 までは nagiyu-platform から publish していた
- `docs/` の文書は frontmatter の `sources` に出典を持つが、nagiyu-platform のような `sources_hash` の検査はない。`sources` に含まれるコードを変えたら、文書の本文が今のコードと合っているかを自分で確かめる
- `infra/` は、Storybook の配信と GitHub Actions 用のロールを置く CDK のアプリで、ルートとは別の npm プロジェクト (`private`)。`npm ci` と各 script は `infra/` で行い、npm パッケージの中身には入らない
