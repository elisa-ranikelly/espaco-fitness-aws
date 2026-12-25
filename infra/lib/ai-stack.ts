import * as cdk from "aws-cdk-lib/core";
import { Cors, LambdaRestApi } from "aws-cdk-lib/aws-apigateway";
import { PolicyStatement } from "aws-cdk-lib/aws-iam";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction } from "aws-cdk-lib/aws-lambda-nodejs";
import { Construct } from "constructs";
import { join } from "path";

export class AiStack extends cdk.Stack{
    constructor(scope: Construct, id: string){
        super(scope, id, {env: {account: process.env.CDK_DEFAULT_ACCOUNT, region: "us-east-1"}});

        //LAMBDA QUE EXECUTA A BUSCA E O AGENTE
        const fn = new NodejsFunction(this, "aiFunction", {
            runtime: Runtime.NODEJS_22_X,
            entry: join(__dirname, "..", "src", "ai", "index.js"),
            timeout: cdk.Duration.seconds(29),
            memorySize: 512,
            bundling: {externalModules: ["@aws-sdk/*"]},
        });

        //PERMISSÃO PARA A LAMBDA CHAMAR OS MODELOS DO BEDROCK
        fn.addToRolePolicy(new PolicyStatement({
            actions: ["bedrock: InvokeModel"],
            resources: [
                 `arn:aws:bedrock:*::foundation-model/amazon.titan-embed-text-v2:0`,
                `arn:aws:bedrock:*::foundation-model/amazon.nova-lite-v1:0`,
                `arn:aws:bedrock:us-east-1:${this.account}:inference-profile/us.amazon.nova-lite-v1:0`,
            ],
        }));

        //A API PÚBLICA
        const api = new LambdaRestApi(this, "aiApi", {
            handler: fn,
            proxy: false,
            deployOptions: {throttlingRateLimit: 5, throttlingBurstLimit: 10},
            defaultCorsPreflightOptions: {allowOrigins: Cors.ALL_ORIGINS, allowMethods: ["POST"]},
        });
        api.root.addResource("busca").addMethod("POST");
        api.root.addResource("chat").addMethod("POST");

        new cdk.CfnOutput(this, "AiApiUrl", {value: api.url});
    }
};