import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { GitHubActionsStack } from '../lib/github-actions-stack';

const synth = () => {
  const app = new cdk.App();
  const stack = new GitHubActionsStack(app, 'TestGitHubActionsStack', {
    environment: 'dev',
    env: { account: '000000000000', region: 'us-east-1' },
  });
  return Template.fromStack(stack);
};

describe('GitHubActionsStack', () => {
  it('dev と pr の 2 つのロールを作る', () => {
    const template = synth();
    template.resourceCountIs('AWS::IAM::Role', 2);
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'nagiyu-ui-github-actions-dev',
    });
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'nagiyu-ui-github-actions-pr',
    });
  });

  it('dev ロールを Environment dev のジョブだけが引き受けられる', () => {
    const template = synth();
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'nagiyu-ui-github-actions-dev',
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Action: 'sts:AssumeRoleWithWebIdentity',
            Condition: {
              StringEquals: {
                'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                'token.actions.githubusercontent.com:sub':
                  'repo:nagiyu@153594832/nagiyu-ui@1476606890:environment:dev',
              },
            },
          }),
        ],
      },
    });
  });

  it('pr ロールを pull_request のジョブだけが引き受けられる', () => {
    const template = synth();
    template.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'nagiyu-ui-github-actions-pr',
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Condition: {
              StringEquals: {
                'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                'token.actions.githubusercontent.com:sub':
                  'repo:nagiyu@153594832/nagiyu-ui@1476606890:pull_request',
              },
            },
          }),
        ],
      },
    });
  });

  it('権限は CDK の bootstrap のロールへの AssumeRole だけ', () => {
    const template = synth();
    const roles = template.findResources('AWS::IAM::Role');
    expect(Object.keys(roles)).toHaveLength(2);
    for (const role of Object.values(roles)) {
      const policies = role.Properties.Policies;
      expect(policies).toHaveLength(1);
      expect(policies[0].PolicyDocument.Statement).toEqual([
        {
          Effect: 'Allow',
          Action: 'sts:AssumeRole',
          Resource: {
            'Fn::Join': [
              '',
              [
                'arn:',
                { Ref: 'AWS::Partition' },
                ':iam::',
                { Ref: 'AWS::AccountId' },
                ':role/cdk-hnb659fds-*',
              ],
            ],
          },
        },
      ]);
    }
  });

  it('prod のロールは作らない', () => {
    const template = synth();
    const json = JSON.stringify(template.toJSON());
    expect(json).not.toContain('nagiyu-ui-github-actions-prod');
  });

  it('画面からアップロードできるよう、アセットと Lambda を持たない', () => {
    const template = synth();
    const json = template.toJSON();
    const types = Object.values<{ Type: string }>(json.Resources).map((r) => r.Type);
    expect(new Set(types)).toEqual(new Set(['AWS::IAM::Role']));
    expect(json.Metadata?.['aws:cdk:asset']).toBeUndefined();
  });

  it('ロールの ARN を出力する', () => {
    const template = synth();
    const outputs = template.toJSON().Outputs;
    expect(Object.keys(outputs)).toHaveLength(2);
  });

  it('タグを付ける', () => {
    const template = synth();
    template.hasResourceProperties('AWS::IAM::Role', {
      Tags: Match.arrayWith([
        { Key: 'Application', Value: 'nagiyu' },
        { Key: 'Environment', Value: 'dev' },
        { Key: 'ManagedBy', Value: 'CDK' },
        { Key: 'Service', Value: 'ui-github-actions' },
      ]),
    });
  });
});
