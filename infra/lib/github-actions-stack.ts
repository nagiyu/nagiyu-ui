import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { GitHubActionsRoles, createCdkBootstrapAssumeRoleStatement } from '@nagiyu/infra-common';

/**
 * GitHub Actions 用ロールのスタックのプロパティ
 */
export interface GitHubActionsStackProps extends cdk.StackProps {
  /**
   * このスタックを置くアカウントの環境。dev のアカウントは dev と pr のロールができる
   */
  environment: 'dev';
}

/**
 * このリポジトリの GitHub Actions が AWS に入るための IAM ロールのスタック
 *
 * ロールができるまで CI は AWS に入れないため、最初の 1 回は合成したテンプレートを
 * 人が CloudFormation の画面から上げて作る。そのため Lambda・アセットを持たない。
 * 権限は CDK の bootstrap のロールを引き受けることだけに絞る。
 * 実際のデプロイは、そのロールが持つ権限で行われる。
 */
export class GitHubActionsStack extends cdk.Stack {
  public readonly roles: GitHubActionsRoles;

  constructor(scope: Construct, id: string, props: GitHubActionsStackProps) {
    super(scope, id, props);

    const { environment } = props;

    this.roles = new GitHubActionsRoles(this, 'GitHubActionsRoles', {
      repository: 'nagiyu/nagiyu-ui',
      // GitHub が出す OIDC トークンの sub に、オーナーとリポジトリの ID が入るため
      ownerId: 153594832,
      repositoryId: 1476606890,
      environment,
      policyStatements: [createCdkBootstrapAssumeRoleStatement()],
    });

    cdk.Tags.of(this).add('Application', 'nagiyu');
    cdk.Tags.of(this).add('Service', 'ui-github-actions');
    cdk.Tags.of(this).add('Environment', environment);
    cdk.Tags.of(this).add('ManagedBy', 'CDK');
  }
}
