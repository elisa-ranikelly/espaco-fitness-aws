import { Duration } from "aws-cdk-lib";
import { IQueue, Queue } from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";

// A FILA FICA ENTRE O EVENTBRIDGER E O CONSUMIDOR
export class EspacoFitnessQueue extends Construct {
    public readonly orderQueue: IQueue;

    constructor(scope: Construct, id: string) {
        super(scope, id);

    // FILA DE ERRO (DLQ) - MENSAGENS QUE FALHAREM 3 VEZES VEM PARA CÁ AO ENVES DE SUMIR
    const orderDlq = new Queue(this, "OrderDlq", {
        queueName: "EspacoFitnessOrderQueue-dlq",
        retentionPeriod: Duration.days(14),
    });

    this.orderQueue = new Queue(this, "OrderQueue", {
        queueName: "EspacoFitnessOrderQueue",
        visibilityTimeout: Duration.seconds(30),
        deadLetterQueue: { queue: orderDlq, maxReceiveCount: 3 },
    });
  }
}