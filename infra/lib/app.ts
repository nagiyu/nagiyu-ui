import * as cdk from 'aws-cdk-lib';
import { GitHubActionsStack } from './github-actions-stack';
import { StorybookStack } from './storybook-stack';

/**
 * 許可する環境。現状 dev のみ
 */
const ALLOWED_ENVIRONMENTS = ['dev'];

/**
 * CDK アプリにこのリポジトリのスタックを置く
 *
 * CloudFront 用の ACM 証明書は us-east-1 が必須で、Storybook のスタックがそこに置かれる。
 * ロールのスタックも同じリージョンにそろえ、画面でスタックを作るときに迷わないようにする。
 *
 * @param app - スタックを置く CDK アプリ
 */
export function defineStacks(app: cdk.App): void {
  const env = app.node.tryGetContext('env') || 'dev';

  if (!ALLOWED_ENVIRONMENTS.includes(env)) {
    throw new Error(
      `Invalid environment for ui-storybook: ${env}. Allowed values: ${ALLOWED_ENVIRONMENTS.join(', ')}`
    );
  }

  const envSuffix = env.charAt(0).toUpperCase() + env.slice(1);
  const stackEnv = {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: 'us-east-1',
  };

  new StorybookStack(app, `NagiyuUiStorybook${envSuffix}`, {
    environment: env as 'dev',
    env: stackEnv,
    description: `UI Storybook Stack - ${env} (S3 + CloudFront, storybook.dev.nagiyu.com)`,
  });

  new GitHubActionsStack(app, `NagiyuUiGitHubActions${envSuffix}`, {
    environment: env as 'dev',
    env: stackEnv,
    description: `UI GitHub Actions Roles Stack - ${env} (IAM roles for nagiyu/nagiyu-ui)`,
  });
}
