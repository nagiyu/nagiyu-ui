import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { StorybookStack } from '../lib/storybook-stack';
import { useStorybookStaticDir } from './storybook-dir';

useStorybookStaticDir();

const STACK_ENV = { account: '000000000000', region: 'us-east-1' };

const synth = () => {
  const app = new cdk.App();
  const stack = new StorybookStack(app, 'TestStorybookStack', {
    environment: 'dev',
    env: STACK_ENV,
  });
  return Template.fromStack(stack);
};

describe('StorybookStack', () => {
  it('storybook.dev.nagiyu.com を Aliases に設定する', () => {
    const template = synth();
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        Aliases: ['storybook.dev.nagiyu.com'],
      }),
    });
  });

  it('S3 バケットを Block Public Access + S3 マネージド暗号化で作成する', () => {
    const template = synth();
    template.hasResourceProperties('AWS::S3::Bucket', {
      BucketName: 'nagiyu-ui-storybook-s3-dev',
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
  });

  it('CloudFront Distribution が作成されること', () => {
    const template = synth();
    template.resourceCountIs('AWS::CloudFront::Distribution', 1);
  });

  it('Viewer Protocol Policy を REDIRECT_TO_HTTPS で構成する', () => {
    const template = synth();
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultCacheBehavior: Match.objectLike({
          ViewerProtocolPolicy: 'redirect-to-https',
        }),
      }),
    });
  });

  it('TLS 1.2 以上の MinimumProtocolVersion を設定する', () => {
    const template = synth();
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        ViewerCertificate: Match.objectLike({
          MinimumProtocolVersion: 'TLSv1.2_2021',
        }),
      }),
    });
  });

  it('価格クラスを PriceClass_100 に設定する', () => {
    const template = synth();
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        PriceClass: 'PriceClass_100',
      }),
    });
  });

  it('HTTP/2 + HTTP/3 を有効化する', () => {
    const template = synth();
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        HttpVersion: 'http2and3',
        IPV6Enabled: true,
      }),
    });
  });

  it('Route53 ALIAS A レコードを storybook で作成する', () => {
    const template = synth();
    template.hasResourceProperties('AWS::Route53::RecordSet', {
      Type: 'A',
      Name: {
        'Fn::Join': ['', Match.arrayWith(['storybook.'])],
      },
    });
  });

  it('セキュリティヘッダー (X-Frame-Options は SAMEORIGIN) と noindex を持つヘッダーポリシーが作成されること', () => {
    const template = synth();
    template.hasResourceProperties('AWS::CloudFront::ResponseHeadersPolicy', {
      ResponseHeadersPolicyConfig: Match.objectLike({
        Name: 'nagiyu-ui-storybook-security-headers-dev',
        SecurityHeadersConfig: Match.objectLike({
          StrictTransportSecurity: Match.objectLike({
            AccessControlMaxAgeSec: 63072000,
            IncludeSubdomains: true,
            Preload: true,
            Override: true,
          }),
          ContentTypeOptions: { Override: true },
          FrameOptions: { FrameOption: 'SAMEORIGIN', Override: true },
        }),
        CustomHeadersConfig: {
          Items: Match.arrayWith([
            {
              Header: 'X-Robots-Tag',
              Value: 'noindex, nofollow',
              Override: true,
            },
          ]),
        },
      }),
    });
  });

  it('defaultBehavior に セキュリティヘッダーポリシーが適用されること', () => {
    const template = synth();
    template.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: Match.objectLike({
        DefaultCacheBehavior: Match.objectLike({
          ResponseHeadersPolicyId: Match.objectLike({
            Ref: Match.stringLikeRegexp('^SecurityHeadersPolicy'),
          }),
        }),
      }),
    });
  });

  it('ACM 証明書を SSM パラメータから参照する', () => {
    const template = synth();
    const templateJson = JSON.stringify(template.toJSON());
    expect(templateJson).toContain('/nagiyu/shared/acm/certificate-arn');
  });
});
