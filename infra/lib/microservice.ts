/*import { ITable } from "aws-cdk-lib/aws-dynamodb";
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
}*/

import { ITable } from "aws-cdk-lib/aws-dynamodb";
import { Runtime } from "aws-cdk-lib/aws-lambda";
import { NodejsFunction, NodejsFunctionProps } from "aws-cdk-lib/aws-lambda-nodejs";
import { LogGroup, RetentionDays } from "aws-cdk-lib/aws-logs";
import { Duration, RemovalPolicy } from "aws-cdk-lib";
import { Construct } from "constructs";
import { join } from "path";

interface EspacoFitnessMicroserviceProps {
    productTable: ITable;
    basketTable: ITable;
    orderTable: ITable;
    allowedOrigins: string[];
}

// FUNÇÕES PARA OS MICROSERVIÇOS
export class EspacoFitnessMicroservice extends Construct {
    public readonly productMicroservice: NodejsFunction;
    public readonly basketMicroservice: NodejsFunction;
    public readonly orderMicroservice: NodejsFunction;
    public readonly orderApiMicroservice: NodejsFunction;

    constructor(scope: Construct, id: string, props: EspacoFitnessMicroserviceProps) {
        super(scope, id);

        this.productMicroservice = this.createProductFunction(props.productTable);
        this.basketMicroservice = this.createBasketFunction(props.basketTable, props.productTable, props.allowedOrigins);
        this.orderMicroservice = this.createOrderingFunction(props.orderTable, props.productTable);
        this.orderApiMicroservice = this.createOrderApiFunction(props.orderTable, props.allowedOrigins);
    }

    private commonProps(logId: string): NodejsFunctionProps{
        return {
            // LOGS GUARDADOS POR 1 SEMANA
            logGroup: new LogGroup(this, logId, {retention: RetentionDays.ONE_WEEK, removalPolicy: RemovalPolicy.DESTROY}),
            runtime: Runtime.NODEJS_22_X,
            timeout: Duration.seconds(10),
            bundling: {externalModules: ["@aws-sdk/*"]},
        }
    }

    private createProductFunction(productTable: ITable): NodejsFunction {
        const productFunction = new NodejsFunction(this, "productFunction", {
            ...this.commonProps("ProductLogs"),
            entry: join(__dirname, "..", "src", "product", "index.js"),
            environment: { DYNAMODB_TABLE_NAME: productTable.tableName },
        });
        productTable.grantReadData(productFunction);
        return productFunction;
    }

    private createBasketFunction(basketTable: ITable, productTable: ITable, allowedOrigins: string[]): NodejsFunction{
        const basketFunction = new NodejsFunction(this, "basketFunction", {
            ...this.commonProps("BasketLogs"),
            entry: join(__dirname, "..", "src", "basket", "index.js"),
            environment: {
                DYNAMODB_TABLE: basketTable.tableName,
                PRODUCT_TABLE: productTable.tableName,
                ALLOWED_ORIGINS: allowedOrigins.join(","),
                EVENT_SOURCE: "com.espacofitness.basket.checkoutbasket",
                EVENT_DETAILTYPE: "CheckoutBasket",
                EVENT_BUSNAME: "EspacoFitnessEventBus",
            },
        });
        basketTable.grantReadWriteData(basketFunction);
        productTable.grantReadData(basketFunction);
        return basketFunction;
    }

    private createOrderingFunction(orderTable: ITable, productTable: ITable): NodejsFunction{
        const orderingFunction = new NodejsFunction(this, "orderingLambdaFunction", {
            ...this.commonProps("OrderingLogs"),
            entry: join(__dirname, "..", "src", "ordering", "index.js"),
            environment: {
                DYNAMODB_TABLE: orderTable.tableName,
                PRODUCT_TABLE: productTable.tableName,
            },
        });
        orderTable.grantWriteData(orderingFunction);
        productTable.grantWriteData(orderingFunction);
        return orderingFunction;
    }

    private createOrderApiFunction(orderTable: ITable, allowedOrigins: string[]): NodejsFunction{
        const orderApiFunction = new NodejsFunction(this, "orderApiFunction", {
            ...this.commonProps("OrderApiLogs"),
            entry: join(__dirname, "..", "src", "order-api", "index.js"),
            environment: {
                DYNAMODB_TABLE: orderTable.tableName,
                ALLOWED_ORIGINS: allowedOrigins.join(","),
            },
        });
        orderTable.grantReadData(orderApiFunction);
        return orderApiFunction;
    }
}