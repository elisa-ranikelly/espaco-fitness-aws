import { Duration } from "aws-cdk-lib";
import { IQueue, Queue } from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";
import { IFunction } from "aws-cdk-lib/aws-lambda";
import { SqsEventSource } from "aws-cdk-lib/aws-lambda-event-sources";
import { Alarm, ComparisonOperator } from "aws-cdk-lib/aws-cloudwatch";
import { SnsAction } from "aws-cdk-lib/aws-cloudwatch-actions";
import { Topic } from "aws-cdk-lib/aws-sns";
import { EmailSubscription } from "aws-cdk-lib/aws-sns-subscriptions";

interface EspacoFitnessQueueProps {
    consumer: IFunction;
    alertEmail: string;
}

// A FILA FICA ENTRE O EVENTBRIDGER E O CONSUMIDOR
export class EspacoFitnessQueue extends Construct {
    public readonly orderQueue: IQueue;

    constructor(scope: Construct, id: string, props: EspacoFitnessQueueProps) {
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

    const alertas = new Topic(this, "Alertas");
    alertas.addSubscription(new EmailSubscription(props.alertEmail));
    new Alarm(this, "DlqAlarm", {
        metric: orderDlq.metricApproximateNumberOfMessagesVisible({ period: Duration.minutes(5) }),
        threshold: 1,
        evaluationPeriods: 1,
        comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
    }).addAlarmAction(new SnsAction(alertas));

    props.consumer.addEventSource(new SqsEventSource(this.orderQueue, { batchSize: 1 }));
  }
}