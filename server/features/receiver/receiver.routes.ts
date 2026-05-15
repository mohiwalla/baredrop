import type { IncomingMessage, ServerResponse } from "node:http";
import { methodNotAllowed, parseUrl } from "../../utils/http.ts";
import {
  deleteReceiver,
  getReceiverById,
  getReceivers,
  getReceiverStatus,
  patchReceiverHeartbeat,
  postReceiver,
} from "./receiver.controller.ts";

export const receiverRoutes = (req: IncomingMessage, res: ServerResponse) => {
  const url = parseUrl(req);

  if (url.pathname === "/api/receiver") {
    if (req.method === "GET") return getReceiverStatus(req, res), true;
    if (req.method === "POST") return postReceiver(req, res), true;
    return methodNotAllowed(res, ["GET", "POST"]), true;
  }

  if (url.pathname === "/api/receivers") {
    if (req.method === "GET") return getReceivers(req, res), true;
    return methodNotAllowed(res, ["GET"]), true;
  }

  const receiverMatch = url.pathname.match(
    /^\/api\/receiver\/([^/]+)(?:\/(heartbeat))?$/,
  );

  if (!receiverMatch) return false;

  const [, id, action] = receiverMatch;

  if (action === "heartbeat") {
    if (req.method === "PATCH") {
      return patchReceiverHeartbeat(req, res, id), true;
    }

    return methodNotAllowed(res, ["PATCH"]), true;
  }

  if (req.method === "GET") return getReceiverById(req, res, id), true;
  if (req.method === "DELETE") return deleteReceiver(req, res, id), true;

  return methodNotAllowed(res, ["GET", "DELETE"]), true;
};
