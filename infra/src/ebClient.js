const { EventBridgeClient } = require("@aws-sdk/client-eventbridge");

const ebClient = new EventBridgeClient();

module.exports = { ebClient };