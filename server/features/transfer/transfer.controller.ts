import type { IncomingMessage, ServerResponse } from "node:http";
import { json, sendError } from "../../utils/http.ts";
import { listTransfers, receiveTransfer } from "./transfer.service.ts";

export const getTransfers = (_req: IncomingMessage, res: ServerResponse) =>
  json(res, 200, { transfers: listTransfers() });

export const postTransfer = async (req: IncomingMessage, res: ServerResponse) => {
  try {
    const transfer = await receiveTransfer(req);
    return json(res, 201, { message: "File received", transfer });
  } catch (error) {
    return sendError(res, error);
  }
};
