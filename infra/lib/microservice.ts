import { ITable } from "aws-cdk-lib/aws-dynamodb";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction, NodejsFunctionProps } from "aws-cdk-lib/aws-lambda-nodejs";
import { Construct } from "constructs";
import { join } from "path";
import { Duration } from "aws-cdk-lib";

interface EspacoFitnessMicroserviceProps {
    productTable: ITable;
    basketTable: ITable;
    orderTable: ITable;
    allowedOrigins: string[];
}

// FUNÇÕES PARA OS MICROSERVIÇOS, CADA UMA SÓ CONHECE A PRÓPRIA TABELA
export class EspacoFitnessMicroservice extends Construct {
    public readonly productMicroservice: NodejsFunction;
    public readonly basketMicroservice: NodejsFunction;
    public readonly orderMicroservice: NodejsFunction;

    constructor(scope: Construct, id: string, props: EspacoFitnessMicroserviceProps) {
        super(scope, id);

        this.productMicroservice = this.createProductFunction(props.productTable);
        this.basketMicroservice = this.createBasketFunction(props.basketTable, props.productTable, props.allowedOrigins);
        this.orderMicroservice = this.createOrderingFunction(props.orderTable);
    }

    // TODAS AS FUNÇÕES UTILIZAM ESSAS PROPRIEDADES COMUNS (NODE 22, TEMPO LIMITE E O EMPACOTAMENTO)
    private commonProps(): NodejsFunctionProps{
        return {
            runtime: Runtime.NODEJS_22_X,
            timeout: Duration.seconds(10),
            bundling: {externalModules: ["@aws-sdk/*"]},
        }
    }

    private createProductFunction(productTable: ITable): NodejsFunction {

        const productFunction = new NodejsFunction(this, "productFunction", { 
            ...this.commonProps(),
            entry: join(__dirname, "..", "src", "product", "index.js"),
            environment: {
                DYNAMODB_TABLE_NAME: productTable.tableName,
            },
        });

        productTable.grantReadData(productFunction);
        return productFunction;
    }

    private createBasketFunction(basketTable: ITable, productTable: ITable, allowedOrigins: string[]): NodejsFunction{

        const basketFunction = new NodejsFunction(this, "basketFunction", {
            ...this.commonProps(),
            entry: join(__dirname, '..', 'src', 'basket', 'index.js'),
            environment: {
                DYNAMODB_TABLE: basketTable.tableName,
                PRODUCT_TABLE: productTable.tableName,
                ALLOWED_ORIGINS: allowedOrigins.join(","),
                EVENT_SOURCE: 'com.espacofitness.basket.checkoutbasket',
                EVENT_DETAILTYPE: 'CheckoutBasket',
                EVENT_BUSNAME: 'EspacoFitnessEventBus',
            },
        });
        basketTable.grantReadWriteData(basketFunction);
        productTable.grantReadData(basketFunction);

        return basketFunction;
    }

    private createOrderingFunction(orderTable: ITable): NodejsFunction{

        const orderingFunction = new NodejsFunction(this, "orderingLambdaFunction", {
            ...this.commonProps(),
            entry: join(__dirname, '..', 'src', 'ordering', 'index.js'),
            environment: {
                DYNAMODB_TABLE: orderTable.tableName,
            },
        });
        orderTable.grantReadWriteData(orderingFunction);
        return orderingFunction;
    }
}