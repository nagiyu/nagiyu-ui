---
sources:
  - infra/bin/app.ts
  - infra/lib/app.ts
  - infra/lib/storybook-stack.ts
  - infra/lib/github-actions-stack.ts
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

- 信頼の条件は、OIDC トークンの `aud` が `sts.amazonaws.com`、`sub` が `repo:nagiyu/nagiyu-ui:environment:dev` (dev ロール) または `repo:nagiyu/nagiyu-ui:pull_request` (pr ロール) との完全一致。
- OIDC プロバイダー `token.actions.githubusercontent.com` は、nagiyu-platform が dev のアカウントに作ったものを ARN で参照する。このスタックは作らない。
- 権限は、CDK の bootstrap のロール (`cdk-hnb659fds-*`) への `sts:AssumeRole` だけ。デプロイそのものは、そのロールが持つ権限で行われる。
- セッションは最長 4 時間。ロールの ARN はスタックの出力にある。
- prod のロールは作らない。Storybook を dev にしか置かないため。

## 理由

- X-Frame-Options は `DENY` ではなく `SAMEORIGIN` にする。Storybook はストーリーを同じオリジンの iframe (`iframe.html`) で描くため、`DENY` では表示できない。
- 検索エンジンに載せない。Storybook は開発者向けで、検索結果に出す理由がない。
- バケットは削除ポリシーを `DESTROY`、`autoDeleteObjects` を有効にする。中身は `build-storybook` でいつでも作り直せるため、スタックを消すときに残す必要がない。
- 価格クラスを `PriceClass_100` (北米とヨーロッパ) にする。dev 用途で、コストを優先するため。
- ロールのスタックにはアセットも Lambda も持たせない。最初の 1 回は、ロールができるまで CI が AWS に入れず、合成したテンプレートを人が CloudFormation の画面から上げて作るため。2 回目以降は、できたロールで CI が同じスタックを更新する。
- ロールのスタックも `us-east-1` に置く。画面でスタックを作るときに、Storybook のスタックと同じリージョンで済ませるため。
- ロールの権限を bootstrap のロールの引き受けだけに絞るのは、`cdk deploy` が bootstrap のロールを経由して動くため。
