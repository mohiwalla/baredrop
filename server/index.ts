import http from "node:http";
import { randomUUID } from "node:crypto";
import { receiverRoutes } from "./features/receiver/receiver.routes.ts";
import { senderRoutes } from "./features/sender/sender.routes.ts";
import { corsMiddleware } from "./middlewares/cors.middleware.ts";
import { json } from "./utils/http.ts";

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "127.0.0.1";

http
  .createServer((req, res) => {
    res.setHeader("X-Request-Id", randomUUID());

    if (corsMiddleware(req, res)) return;
    if (req.url === "/") {
      return json(res, 200, { status: "Baredrop backend is live" });
    }
    if (req.url === "/api/health") return json(res, 200, { status: "ok" });
    if (senderRoutes(req, res)) return;
    if (receiverRoutes(req, res)) return;
    return json(res, 404, { error: "Route not found" });
  })
  .listen(port, host, () =>
    console.log(`Baredrop API running at http://${host}:${port}`),
  );
