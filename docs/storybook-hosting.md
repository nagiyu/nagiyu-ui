---
sources:
  - infra/bin/app.ts
  - infra/lib/app.ts
  - infra/lib/storybook-stack.ts
  - infra/lib/github-actions-stack.ts
  - .github/workflows/deploy-storybook.yml
sources_hash: 3c783841c031d9cc807070208d49dd5f991d95fa02efe13afe0b088616bc8034
---

# Storybook の配信

`@nagiyu/ui` の Storybook (`npm run build-storybook` の出力 `storybook-static/`) を dev の AWS に載せるスタックと、このリポジトリの GitHub Actions が AWS に入るためのロールのスタック。CDK のアプリは `infra/` にあり、`infra/bin/app.ts` が 2 つのスタックを作る。環境は dev のみで、context の `env` に dev 以外を渡すとエラーになる。リージョンは `us-east-1` 固定。

## スタック

| スタック | 役割 | 含むリソース |
|---|---|---|
| `NagiyuUiStorybookDev` | Storybook の配信 | S3 バケット、CloudFront、`storybook` の ALIAS |
| `NagiyuUiGitHubActionsDev` | GitHub Actions 用のロール | IAM ロール 2 つ |

## 配信先

| 項目 | 内容 |
|---|---|
| ドメイン | `storybook.dev.nagiyu.com` |
| S3 バケット | `nagiyu-ui-storybook-s3-dev`。パブリックアクセスは全て遮断し、S3 マネージドの暗号化と SSL の強制をかける。CloudFront からだけ Origin Access Control で読む |
| CloudFront | HTTP は HTTPS へリダイレクト。TLS は 1.2 以上 (`TLSv1.2_2021`)。HTTP/2 と HTTP/3、IPv6 を有効にする。価格クラスは `PriceClass_100` |
| 証明書 | nagiyu-platform が発行した `*.nagiyu.com` の ACM 証明書。SSM のパラメータ `/nagiyu/shared/acm/certificate-arn` から ARN を読む |
| DNS | Route53 のゾーンに `storybook` の ALIAS A レコードを作る。ゾーンは SSM から読む |
| 中身の配置 | CDK の `BucketDeployment` が、`storybook-static/` を S3 に置いて CloudFront のキャッシュ (`/*`) を無効にする。デプロイの前に `npm run build-storybook` が済んでいる必要がある |

- CloudFront は S3 の 403 と 404 を、どちらも `index.html` の本文のまま 404 で返す。キャッシュは 5 分。
- レスポンスヘッダーのポリシー `nagiyu-ui-storybook-security-headers-dev` が、セキュリティヘッダーと `X-Robots-Tag: noindex, nofollow` を付ける。
- タグは `Application=nagiyu`、`Service=ui-storybook`、`Environment=dev`、`ManagedBy=CDK`。

## GitHub Actions のロール

| ロール | 引き受けられるジョブ |
|---|---|
| `nagiyu-ui-github-actions-dev` | GitHub の Environment `dev` を使うジョブ |
| `nagiyu-ui-github-actions-pr` | `pull_request` のジョブ |

- 信頼の条件は、OIDC トークンの `aud` が `sts.amazonaws.com`、`sub` が `repo:nagiyu@153594832/nagiyu-ui@1476606890:environment:dev` (dev ロール) または `repo:nagiyu@153594832/nagiyu-ui@1476606890:pull_request` (pr ロール) との完全一致。GitHub がこのリポジトリに出すトークンの `sub` は、オーナーとリポジトリの後ろに ID (`@153594832`、`@1476606890`) が付く形のため、条件にも ID を入れる。
- OIDC プロバイダー `token.actions.githubusercontent.com` は、nagiyu-platform が dev のアカウントに作ったものを ARN で参照する。このスタックは作らない。
- 権限は、CDK の bootstrap のロール (`cdk-hnb659fds-*`) への `sts:AssumeRole` だけ。デプロイそのものは、そのロールが持つ権限で行われる。
- セッションは最長 4 時間。ロールの ARN はスタックの出力にある。
- タグは `Application=nagiyu`、`Service=ui-github-actions`、`Environment=dev`、`ManagedBy=CDK`。
- prod のロールは作らない。Storybook を dev にしか置かないため。

## デプロイ

`.github/workflows/deploy-storybook.yml` が、Environment `dev` のジョブでロール `nagiyu-ui-github-actions-dev` を引き受け、2 つのスタックを `cdk deploy --all` で更新する。ロールの ARN は、Environment `dev` の変数 `AWS_ROLE_ARN` から読む。

| きっかけ | 動き |
|---|---|
| develop への push (`src/**`・`.storybook/**`・`infra/**`・`package.json`・`package-lock.json`・`.nvmrc`・このワークフローの変更) | 差分をログに出してからデプロイする |
| 手動の起動 (`mode: diff`) | 差分をログに出すだけ |
| 手動の起動 (`mode: deploy`) | 差分をログに出してからデプロイする |

- 同じ時刻に 2 つの run が dev のスタックを更新しないよう、直列にする。実行中の run は止めない。

## 理由

- X-Frame-Options は `DENY` ではなく `SAMEORIGIN` にする。Storybook はストーリーを同じオリジンの iframe (`iframe.html`) で描くため、`DENY` では表示できない。
- 検索エンジンに載せない。Storybook は開発者向けで、検索結果に出す理由がない。
- バケットは削除ポリシーを `DESTROY`、`autoDeleteObjects` を有効にする。中身は `build-storybook` でいつでも作り直せるため、スタックを消すときに残す必要がない。
- 価格クラスを `PriceClass_100` (北米とヨーロッパ) にする。dev 用途で、コストを優先するため。
- ロールのスタックにはアセットも Lambda も持たせない。最初の 1 回は、ロールができるまで CI が AWS に入れず、合成したテンプレートを人が CloudFormation の画面から上げて作るため。2 回目以降は、できたロールで CI が同じスタックを更新する。
- ロールのスタックも `us-east-1` に置く。画面でスタックを作るときに、Storybook のスタックと同じリージョンで済ませるため。
- ロールの権限を bootstrap のロールの引き受けだけに絞るのは、`cdk deploy` が bootstrap のロールを経由して動くため。
- ワークフローのファイル自体の変更でもデプロイを走らせる。直したワークフローが動くことを、その場で確かめるため。
