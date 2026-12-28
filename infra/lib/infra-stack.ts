import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
import { EspacoFitnessDatabase } from "./database";
import { EspacoFitnessMicroservice } from './microservice';
import { EspacoFitnessApiGateway } from "./apigateway";
import { EspacoFitnessFrontend } from "./frontend";
import { EspacoFitnessEventBus } from "./eventbus";
import { EspacoFitnessQueue } from "./queue";
import { CfnBudget } from "aws-cdk-lib/aws-budgets";

export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

     //DOMÍNIOS QUE PODEM CHAMAR A API DO CARRINHO E O USER POOL DO COGNITO
    const allowedOrigins = [process.env.SITE_ORIGIN ?? "https://d38rfawutmimgp.cloudfront.net", "http://localhost:5173"];
    const userPoolId = process.env.COGNITO_USER_POOL_ID;
     if(!userPoolId || !/^[a-z]{2}-[a-z]+-\d_[A-Za-z0-9]+$/.test(userPoolId)){
        throw new Error("COGNITO_USER_POOL_ID inválido. Use o ID real, no formato us-east-1_xxxxxxxxx.");
    }

    const alertEmail = process.env.ALERT_EMAIL;
    if(!alertEmail){
        throw new Error("Defina ALERT_EMAIL (e-mail que recebe o alarme e o aviso de custo).");
    }

    new CfnBudget(this, "MonthlyBudget", {
        budget: {budgetType: "COST", timeUnit: "MONTHLY", budgetLimit: {amount: 5, unit: "USD"}},
        notificationsWithSubscribers: [{
            notification: {notificationType: "ACTUAL", comparisonOperator: "GREATER_THAN", threshold: 80},
            subscribers: [{subscriptionType: "EMAIL", address: alertEmail}],
        }],
    });

    // CRIAÇÃO DO BANCO DE DADOS (DYNAMODB)
    const database = new EspacoFitnessDatabase(this, "DataBase");

    const microservices = new EspacoFitnessMicroservice(this, "Microservices", {
      productTable: database.productTable,
      basketTable: database.basketTable,
      orderTable: database.orderTable,
      allowedOrigins,
    });

    const queue = new EspacoFitnessQueue(this, "Queue", {
      consumer: microservices.orderMicroservice,
      alertEmail,
    });

    new EspacoFitnessApiGateway(this, "ApiGateway", {
      productMicroservice: microservices.productMicroservice,
      basketMicroservice: microservices.basketMicroservice,
      orderApiMicroservice: microservices.orderApiMicroservice,
      userPoolId,
      allowedOrigins,
    });

    new EspacoFitnessFrontend(this, "Frontend");

    new EspacoFitnessEventBus(this, "EventBus", {
      publisherFunction: microservices.basketMicroservice,
      targetQueue: queue.orderQueue,
    });
  }
}
