const http = require("node:http");
const { handler } = require("./index");

//SERVIDOR SIMPLES QUE IMITA O API GATEWAY
http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", async () => {
        if(req.method === "OPTIONS"){
            res.writeHead(204, {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type"});
            return res.end();
        }
        const r = await handler({path: req.url, body});
        res.writeHead(r.statusCode, r.headers);
        res.end(r.body);
    });
}).listen(3001, () => console.log("IA local em http://localhost:3001"));