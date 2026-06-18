import type { IncomingMessage, ServerResponse } from "node:http";

export const corsMiddleware = (req: IncomingMessage, res: ServerResponse) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
<<<<<<< HEAD
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type,X-File-Name,X-Receiver-Id,X-Sender-Name,X-Sender-Device-Id",
  );
=======
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
>>>>>>> parent of d9bbd75 (Add receiver backend API)

  if (req.method !== "OPTIONS") return false;

  res.writeHead(204);
  res.end();
  return true;
};
