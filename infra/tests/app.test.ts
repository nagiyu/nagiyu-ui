import * as cdk from 'aws-cdk-lib';
import { defineStacks } from '../lib/app';
import { useStorybookStaticDir } from './storybook-dir';

useStorybookStaticDir();

describe('defineStacks', () => {
  it('Storybook とロールの 2 つのスタックを us-east-1 に置く', () => {
    const app = new cdk.App();
    defineStacks(app);
    const stacks = app.node.children.filter(cdk.Stack.isStack);
    expect(stacks.map((s) => s.stackName).sort()).toEqual([
      'NagiyuUiGitHubActionsDev',
      'NagiyuUiStorybookDev',
    ]);
    for (const stack of stacks) {
      expect(stack.region).toBe('us-east-1');
    }
  });

  it('Storybook のスタックの description を引き継ぐ', () => {
    const app = new cdk.App();
    defineStacks(app);
    const stack = app.node.findChild('NagiyuUiStorybookDev') as cdk.Stack;
    expect(stack.templateOptions.description).toBe(
      'UI Storybook Stack - dev (S3 + CloudFront, storybook.dev.nagiyu.com)'
    );
  });

  it('dev を明示しても同じスタックができる', () => {
    const app = new cdk.App({ context: { env: 'dev' } });
    expect(() => defineStacks(app)).not.toThrow();
  });

  it('dev 以外の環境はエラーにする', () => {
    const app = new cdk.App({ context: { env: 'prod' } });
    expect(() => defineStacks(app)).toThrow('Invalid environment for ui-storybook: prod');
  });
});
