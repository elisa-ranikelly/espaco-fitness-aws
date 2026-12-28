import * as cdk from 'aws-cdk-lib/core';
import { Template } from 'aws-cdk-lib/assertions';
import { InfraStack } from '../lib/infra-stack';

test('infra tem rota de pedido, throttling, alarme e budget', () => {
  process.env.COGNITO_USER_POOL_ID = 'us-east-1_teste123';
  process.env.ALERT_EMAIL = 'teste@example.com';
  //NÃO EMPACOTA AS LAMBDAS DURANTE O TESTE
  const app = new cdk.App({ context: { 'aws:cdk:bundling-stacks': [] } });
  const template = Template.fromStack(new InfraStack(app, 'Teste'));

  template.resourceCountIs('AWS::CloudWatch::Alarm', 1);
  template.resourceCountIs('AWS::Budgets::Budget', 1);
  template.hasResourceProperties('AWS::ApiGateway::Resource', { PathPart: 'order' });
  template.hasResourceProperties('AWS::ApiGateway::Stage', {
    MethodSettings: [{ ThrottlingRateLimit: 10, ThrottlingBurstLimit: 20 }],
  });
});
