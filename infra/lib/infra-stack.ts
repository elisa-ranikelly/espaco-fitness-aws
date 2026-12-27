import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';
import { EspacoFitnessDatabase } from "./database";
import { EspacoFitnessMicroservice } from './microservice';
import { EspacoFitnessApiGateway } from "./apigateway";
import { EspacoFitnessFrontend } from "./frontend";
import { EspacoFitnessEventBus } from "./eventbus";
import { EspacoFitnessQueue } from "./queue";

export class InfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

     //DOMÍNIOS QUE PODEM CHAMAR A API DO CARRINHO E O USER POOL DO COGNITO
    const allowedOrigins = [process.env.SITE_ORIGIN ?? "https://d38rfawutmimgp.cloudfront.net", "http://localhost:5173"];
    const userPoolId = process.env.COGNITO_USER_POOL_ID;
    if(!userPoolId) throw new Error("Defina COGNITO_USER_POOL_ID antes de rodar o cdk.");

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
    });

    new EspacoFitnessApiGateway(this, "ApiGateway", {
      productMicroservice: microservices.productMicroservice,
      basketMicroservice: microservices.basketMicroservice,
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
