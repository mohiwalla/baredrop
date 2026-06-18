import http from "node:http";
<<<<<<< HEAD
import { randomUUID } from "node:crypto";
import os from "node:os";
import { receiverRoutes } from "./features/receiver/receiver.routes.ts";
import { listReceivers } from "./features/receiver/receiver.service.ts";
=======
>>>>>>> parent of d9bbd75 (Add receiver backend API)
import { senderRoutes } from "./features/sender/sender.routes.ts";
import { transferRoutes } from "./features/transfer/transfer.routes.ts";
import { corsMiddleware } from "./middlewares/cors.middleware.ts";
import { json } from "./utils/http.ts";
import { scanForDevices } from "./utils/network.ts";

const port = Number(process.env.PORT ?? 4000);
const host = process.env.HOST ?? "0.0.0.0";

http
<<<<<<< HEAD
  .createServer(async (req, res) => {
    res.setHeader("X-Request-Id", randomUUID());

=======
  .createServer((req, res) => {
>>>>>>> parent of d9bbd75 (Add receiver backend API)
    if (corsMiddleware(req, res)) return;
    if (req.url === "/") {
      return json(res, 200, { status: "Baredrop backend is live" });
    }
    if (req.url === "/api/health") return json(res, 200, { status: "ok" });
    if (req.url === "/api/device") {
      return json(res, 200, {
        id: os.hostname(),
        name: os.hostname(),
        platform: process.platform,
        port,
        receivers: listReceivers(),
      });
    }
    if (req.url === "/api/devices/scan") {
      const devices = await scanForDevices(port);
      return json(res, 200, { devices });
    }
    if (senderRoutes(req, res)) return;
<<<<<<< HEAD
    if (receiverRoutes(req, res)) return;
    if (transferRoutes(req, res)) return;
=======
>>>>>>> parent of d9bbd75 (Add receiver backend API)
    return json(res, 404, { error: "Route not found" });
  })
  .listen(port, host, () =>
    console.log(`Baredrop API running at http://${host}:${port}`),
  );
