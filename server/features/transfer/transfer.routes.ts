import type { IncomingMessage, ServerResponse } from "node:http";
import { methodNotAllowed, parseUrl } from "../../utils/http.ts";
import { getTransfers, postTransfer } from "./transfer.controller.ts";

export const transferRoutes = (req: IncomingMessage, res: ServerResponse) => {
  const url = parseUrl(req);

  if (url.pathname !== "/api/transfers") return false;

  if (req.method === "GET") return getTransfers(req, res), true;
  if (req.method === "POST") return postTransfer(req, res), true;

  return methodNotAllowed(res, ["GET", "POST"]), true;
};
