import type { IncomingMessage, ServerResponse } from "node:http";

export const corsMiddleware = (req: IncomingMessage, res: ServerResponse) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method !== "OPTIONS") return false;

  res.writeHead(204);
  res.end();
  return true;
};
