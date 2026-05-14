import type { IncomingMessage, ServerResponse } from "node:http";
import { getSender, postSender } from "./sender.controller.ts";

export const senderRoutes = (req: IncomingMessage, res: ServerResponse) => {
  if (req.url !== "/api/sender") return false;
  if (req.method === "GET") return getSender(req, res), true;
  if (req.method === "POST") return postSender(req, res), true;
  return false;
};
