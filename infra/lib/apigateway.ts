import { CfnOutput } from "aws-cdk-lib";
import { Cors, LambdaRestApi } from "aws-cdk-lib/aws-apigateway";
import { IFunction } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

interface EspacoFitnessApiGatewayProps{
    productMicroservice: IFunction;
    basketMicroservice: IFunction;
};

export class EspacoFitnessApiGateway extends Construct{
    constructor(scope: Construct, id: string, props: EspacoFitnessApiGatewayProps){
        super(scope, id);

        this.createProductApi(props.productMicroservice);
        this.createBasketApi(props.basketMicroservice);
    };

    private createProductApi(productMicroservice: IFunction){
        const apigtw = new LambdaRestApi(this, "productApi", {
            restApiName: "Product Service",
            handler: productMicroservice,
            proxy: false,
        });

        const product = apigtw.root.addResource("product");
        product.addMethod("GET");

        const singleProduct = product.addResource("{id}");
        singleProduct.addMethod("GET");

        new CfnOutput(this, "ProductApiUrl", {value: apigtw.url});
    };

    private createBasketApi(basketMicroservice: IFunction){
        const apigtw = new LambdaRestApi(this, "basketApi", {
            restApiName: "Basket Service",
            handler: basketMicroservice,
            proxy: false,
            defaultCorsPreflightOptions: {
                allowOrigins: Cors.ALL_ORIGINS,
                allowMethods: Cors.ALL_METHODS,
            },
        });

        const basket = apigtw.root.addResource("basket");
        // SALVA O CARRINHO
        basket.addMethod("POST");

        const singleBasket = basket.addResource("{userName}");
        // LÊ O CARRINHO
        singleBasket.addMethod("GET");
        // APAGA O CARRINHO
        singleBasket.addMethod("DELETE");

        const checkout = basket.addResource("checkout");
        // FINALIZA A COMPRA
        checkout.addMethod("POST");

        new CfnOutput(this, "BasketApiUrl", {value: apigtw.url});
    }
}