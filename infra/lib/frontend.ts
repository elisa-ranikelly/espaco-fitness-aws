import { CfnOutput, Duration, RemovalPolicy } from "aws-cdk-lib";
import { S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import { BlockPublicAccess, Bucket } from "aws-cdk-lib/aws-s3";
import { BucketDeployment, Source } from "aws-cdk-lib/aws-s3-deployment";
import { Construct } from "constructs";
import { join } from "path";
import { Distribution, HeadersFrameOption, HeadersReferrerPolicy, PriceClass, ResponseHeadersPolicy, ViewerProtocolPolicy } from "aws-cdk-lib/aws-cloudfront";

//HOSPEDAGEM DO FRONT EM UM BUCKET PRIVADO MAIS CLOUDFRONT
export class EspacoFitnessFrontend extends Construct{
    constructor(scope: Construct, id: string){
        super(scope, id);

        const siteBucket = new Bucket(this, "siteBucket", {
            blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
            removalPolicy: RemovalPolicy.DESTROY,
            autoDeleteObjects: true //PERMITE AO DESTROY APAGAR O BUCKET
        });

        //CABEÇALHOS DE SEGURANÇA ENVIADOS EM TODAS AS RESPOSTAS DO SITE
        const securityHeaders = new ResponseHeadersPolicy(this, "SecurityHeaders", {
            securityHeadersBehavior: {
            strictTransportSecurity: { accessControlMaxAge: Duration.days(365), includeSubdomains: true, override: true },
            contentTypeOptions: { override: true },
            frameOptions: { frameOption: HeadersFrameOption.DENY, override: true },
            referrerPolicy: { referrerPolicy: HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN, override: true },
            },
        });

        const distribution = new Distribution(this, "siteDistribution", {
            defaultRootObject: "index.html",
            priceClass: PriceClass.PRICE_CLASS_100,
            defaultBehavior: {
                origin: S3BucketOrigin.withOriginAccessControl(siteBucket),
                viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
                responseHeadersPolicy: securityHeaders,
            },
            errorResponses: [
                {httpStatus: 403, responseHttpStatus: 200, responsePagePath: "/index.html"},
                {httpStatus: 404, responseHttpStatus: 200, responsePagePath: "/index.html"},
            ],
        });

        //ENVIA O CONTEÚDO DE FRONTEND -> DIST PARA O BUCKET A CADA DEPLOY
        new BucketDeployment(this, "siteDeployment", {
            sources: [Source.asset(join(__dirname, "..", "..", "frontend", "dist"))],
            destinationBucket: siteBucket, distribution,
            distributionPaths: ["/*"],
        });

        new CfnOutput(this, "SiteUrl", { value: `https://${distribution.distributionDomainName}` });
    }
};