# nagiyu-ui

`@nagiyu/ui` は、nagiyu のサービスが共通で使う、Next.js と MUI の UI コンポーネント・デザイントークン・レイアウトのパッケージ。

運用ルール・skill・agent・docs の正本は [nagiyu-platform](https://github.com/nagiyu/nagiyu-platform) にある。

## 入口

| specifier | 中身 |
|---|---|
| `@nagiyu/ui` | 部品 (`Button`・`TextField` など)、`Header`・`Footer`、エラー・読み込み・利用規約などの画面、auth への URL を作る関数 |
| `@nagiyu/ui/service-layout` | サービスのページ全体の枠 `ServiceLayout` |
| `@nagiyu/ui/session-provider` | `next-auth` に依存する `SessionHeader` と `SessionProviderWrapper` |
| `@nagiyu/ui/tokens` | デザイントークンの TypeScript の値 |
| `@nagiyu/ui/tokens.css`・`@nagiyu/ui/base.css` | デザイントークンの CSS 変数と、全サービスに当てる基本の CSS |
| `@nagiyu/ui/eslint` | MUI の共通ラップ済みコンポーネントの直接 import を禁止する ESLint の設定 |

`@nagiyu/ui/service-layout` の ESM は JSX を変換しない形で配るので、Next.js のようなバンドラーを通して使う。各部品の使い方と振る舞いは [`docs/`](./docs/) にある。

## MUI の制限の使い方

使う側の `eslint.config.mjs` で、`@nagiyu/ui/eslint` を読み、ほかの設定の後ろに spread で並べる。

```js
import base from '@nagiyu/eslint-config/base';
import next from '@nagiyu/eslint-config-next';
import ui from '@nagiyu/ui/eslint';

export default [...base, ...next, ...ui];
```

このリポジトリ自身の lint にはこの制限をかけない。部品の実装で MUI を直接使うため。

## 開発

```sh
npm ci
npm run build              # dist/src (ESM と型) と dist/cjs (CommonJS) を作る
npm run test:coverage      # カバレッジがしきい値 (jest.config.ts) を下回ると失敗する
npm run lint
npm run format:check
npm run storybook          # Storybook を起動する
npm run build-storybook    # Storybook をビルドする
npm run check:package      # pack した tarball を、使う側と同じ形で読めるかを確かめる
```

PR では `.github/workflows/check.yml` が同じ検査を流す。

## infra

`infra/` は、AWS CDK のアプリ。ルートとは別の npm プロジェクトで、`@nagiyu/ui` の tarball には入らない。

- `NagiyuUiStorybookDev`: Storybook を S3 と CloudFront で `storybook.dev.nagiyu.com` に配信する。`npm run build-storybook` の出力 (`storybook-static/`) を載せる
- `NagiyuUiGitHubActionsDev`: このリポジトリの GitHub Actions が dev の AWS に入るための IAM ロール (`nagiyu-ui-github-actions-dev` と `nagiyu-ui-github-actions-pr`)

develop に Storybook か infra の変更が入ると、`.github/workflows/deploy-storybook.yml` が dev へデプロイする。手で起動して、差分を見るだけにもできる。

詳しくは [`docs/storybook-hosting.md`](./docs/storybook-hosting.md) にある。

ロールができるまで CI は AWS に入れない。最初の 1 回だけ、人がロールのスタックを画面から作る。`infra/` で `npm ci` と `npm run synth` をして、できた `cdk.out/NagiyuUiGitHubActionsDev.template.json` を CloudFormation の画面からアップロードする。スタック名は `NagiyuUiGitHubActionsDev` にする。ロール名を固定しているので、作るときに、名前付きの IAM リソースを作ることの承認 (`CAPABILITY_NAMED_IAM`) を求められる。

## docs のサイト

`docs/` の文書を、VitePress のサイト (`docs-site/`) で、このリポジトリの GitHub Pages に公開する。公開先は `https://nagiyu.github.io/nagiyu-ui/`。

- PR では、`.github/workflows/check.yml` の `docs-site` ジョブが、サイトの lint・整形・テスト・型・ビルドを確かめる。文書が `docs/layout.json` の配置に当たらないと、ビルドが落ちる。配置・相対リンク・出典は `.github/workflows/docs-sources.yml` が確かめる
- `develop` への push で、`.github/workflows/docs-pages-deploy.yml` が公開する
- `docs-site/` は、ルートとは別の npm プロジェクトである。サイトの依存を、配るパッケージの依存と lockfile に混ぜないためである
- 手元で見るときは、`docs-site/` で `npm ci` と `npm run dev` を実行する

## ブランチとリリース

- 既定のブランチは `develop`
- 配るものを変える変更は、版の `integration/vX.Y.Z` へ PR で入れる。配るものを変えない変更 (docs など) は `develop` へ出す
- リリースするときは、`integration/vX.Y.Z` で `package.json` の `version` を上げ (`npm version X.Y.Z --no-git-tag-version` で `package-lock.json` もそろう)、`develop`、`master` の順に PR を出す
- `master` に入ると、その版が未公開なら npmjs.com へ publish される。公開済みなら何もしない
- 依存には、ほかのパッケージの公開済みの版だけを使う
- 考え方は nagiyu-platform の [ブランチの規約](https://github.com/nagiyu/nagiyu-platform/blob/develop/docs/platform/rules/branching.md) と同じ

## ライセンス

MIT と Apache-2.0 のどちらかを選んで使える (`MIT OR Apache-2.0`)。

- [MIT License](./MIT_LICENSE)
- [Apache License 2.0](./Apache_LICENSE)
