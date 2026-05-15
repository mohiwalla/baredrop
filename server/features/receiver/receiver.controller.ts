import type { IncomingMessage, ServerResponse } from "node:http";
import { body, json, sendError } from "../../utils/http.ts";
import {
  getReceiver,
  getReceiverRegistrySummary,
  heartbeatReceiver,
  listReceivers,
  registerReceiver,
  unregisterReceiver,
} from "./receiver.service.ts";

export const getReceiverStatus = (
  _req: IncomingMessage,
  res: ServerResponse,
) =>
  json(res, 200, {
    message: "Receiver route is ready",
    receiver: getReceiverRegistrySummary(),
  });

export const getReceivers = (_req: IncomingMessage, res: ServerResponse) =>
  json(res, 200, { receivers: listReceivers() });

export const postReceiver = async (
  req: IncomingMessage,
  res: ServerResponse,
) => {
  try {
    const data = await body(req);

    return json(res, 201, {
      message: "Receiver registered",
      receiver: registerReceiver(data),
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getReceiverById = (
  _req: IncomingMessage,
  res: ServerResponse,
  id: string,
) => {
  try {
    return json(res, 200, { receiver: getReceiver(id) });
  } catch (error) {
    return sendError(res, error);
  }
};

export const patchReceiverHeartbeat = (
  _req: IncomingMessage,
  res: ServerResponse,
  id: string,
) => {
  try {
    return json(res, 200, {
      message: "Receiver heartbeat accepted",
      receiver: heartbeatReceiver(id),
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const deleteReceiver = (
  _req: IncomingMessage,
  res: ServerResponse,
  id: string,
) => {
  try {
    const receiver = unregisterReceiver(id);
    return json(res, 200, { message: "Receiver unregistered", receiver });
  } catch (error) {
    return sendError(res, error);
  }
};
