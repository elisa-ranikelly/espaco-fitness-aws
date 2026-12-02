import { EventBus, Rule } from "aws-cdk-lib/aws-events";
import { SqsQueue } from "aws-cdk-lib/aws-events-targets";
import { IFunction } from "aws-cdk-lib/aws-lambda";
import { IQueue } from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";

interface EspacoFitnessEventBusProps {
    publisherFunction: IFunction;
    targetQueue: IQueue;
}

// EVENTBRIDGE = BARRAEMNTO + REGRA + ALVO
export class EspacoFitnessEventBus extends Construct {
    constructor(scope: Construct, id: string, props: EspacoFitnessEventBusProps) {
        super(scope, id);

    // BARRAMENTO PRÓPRIO PARA EVENTOS DA LOJA
    const bus = new EventBus(this, "EspacoFitnessEventBus", {
        eventBusName: "EspacoFitnessEventBus",
    });

    const checkoutBasketRule = new Rule(this, "CheckoutBasketRule", {
        eventBus: bus,
        enabled: true,
        description: "Quando o carrinho publica CheckoutBasket, entrega na fila de pedidos ",
        eventPattern: {
            source: ["com.espacofitness.basket.checkoutbasket"],
            detailType: ["CheckoutBasket"],
        },
        ruleName: "CheckoutBasketRule",
    });

    checkoutBasketRule.addTarget(new SqsQueue(props.targetQueue));
    bus.grantPutEventsTo(props.publisherFunction);
    }
}