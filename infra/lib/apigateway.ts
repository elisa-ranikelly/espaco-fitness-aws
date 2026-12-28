import { CfnOutput } from "aws-cdk-lib";
import { AuthorizationType, CognitoUserPoolsAuthorizer, Cors, LambdaRestApi, ResponseType, LambdaIntegration, } from "aws-cdk-lib/aws-apigateway";
import { UserPool } from "aws-cdk-lib/aws-cognito";
import { IFunction } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

interface EspacoFitnessApiGatewayProps{
    productMicroservice: IFunction;
    basketMicroservice: IFunction;
    orderApiMicroservice: IFunction;
    userPoolId: string;
    allowedOrigins: string[];
};

export class EspacoFitnessApiGateway extends Construct{
    constructor(scope: Construct, id: string, props: EspacoFitnessApiGatewayProps){
        super(scope, id);

        this.createProductApi(props.productMicroservice);
        this.createBasketApi(props.basketMicroservice, props.orderApiMicroservice, props.userPoolId, props.allowedOrigins);
    };

    private createProductApi(productMicroservice: IFunction){
        const apigtw = new LambdaRestApi(this, "productApi", {
            restApiName: "Product Service",
            deployOptions: {throttlingRateLimit: 20, throttlingBurstLimit: 40},
            handler: productMicroservice,
            proxy: false,
        });

        const product = apigtw.root.addResource("product");
        product.addMethod("GET");

        const singleProduct = product.addResource("{id}");
        singleProduct.addMethod("GET");

        new CfnOutput(this, "ProductApiUrl", {value: apigtw.url});
    };

        private createBasketApi(basketMicroservice: IFunction, orderApiMicroservice: IFunction, userPoolId: string, allowedOrigins: string[]){
        const apigtw = new LambdaRestApi(this, "basketApi", {
            restApiName: "Basket Service",
            deployOptions: {throttlingRateLimit: 10, throttlingBurstLimit: 20},
            handler: basketMicroservice,
            proxy: false,
            defaultCorsPreflightOptions: {
                allowOrigins: allowedOrigins,         
                allowMethods: Cors.ALL_METHODS,
            },
        });

        // QUEM PODE CHAMAR: SÓ USUÁRIOS LOGADOS NO COGNITO (TOKEN NO CABEÇALHO AUTHORIZATION)
        const pool = UserPool.fromUserPoolId(this, "UserPool", userPoolId);
        const authorizer = new CognitoUserPoolsAuthorizer(this, "BasketAuthorizer", { cognitoUserPools: [pool] });
        const auth = { authorizer, authorizationType: AuthorizationType.COGNITO };

        // SEM ISSO, UM 401 APARECE NO NAVEGADOR COMO ERRO DE CORS
        apigtw.addGatewayResponse("BasketUnauthorized", {
            type: ResponseType.UNAUTHORIZED,
            responseHeaders: { "Access-Control-Allow-Origin": `'${allowedOrigins[0]}'` },
        });
        apigtw.addGatewayResponse("BasketAccessDenied", {
            type: ResponseType.ACCESS_DENIED,
            responseHeaders: { "Access-Control-Allow-Origin": `'${allowedOrigins[0]}'` },
        });

        apigtw.addGatewayResponse("BasketDefault4xx", {
        type: ResponseType.DEFAULT_4XX,
        responseHeaders: { "Access-Control-Allow-Origin": `'${allowedOrigins[0]}'` },
        });
        apigtw.addGatewayResponse("BasketDefault5xx", {
            type: ResponseType.DEFAULT_5XX,
            responseHeaders: { "Access-Control-Allow-Origin": `'${allowedOrigins[0]}'` },
        });

        const basket = apigtw.root.addResource("basket");
        // SALVA O CARRINHO
        basket.addMethod("POST", undefined, auth);

        const singleBasket = basket.addResource("{userName}");
        // LÊ O CARRINHO (O DONO VEM DO TOKEN, O {userName} DA URL É IGNORADO)
        singleBasket.addMethod("GET", undefined, auth);
        // APAGA O CARRINHO
        singleBasket.addMethod("DELETE", undefined, auth);

        const checkout = basket.addResource("checkout");
        // FINALIZA A COMPRA
        checkout.addMethod("POST", undefined, auth);

        apigtw.root.addResource("order").addMethod("GET", new LambdaIntegration(orderApiMicroservice), auth);
        new CfnOutput(this, "BasketApiUrl", {value: apigtw.url});
    }
}