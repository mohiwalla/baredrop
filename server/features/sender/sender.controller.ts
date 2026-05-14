import type { IncomingMessage, ServerResponse } from "node:http";
import { body, json } from "../../utils/http.ts";
import { registerSender } from "./sender.service.ts";

export const getSender = (_req: IncomingMessage, res: ServerResponse) =>
  json(res, 200, {
    message: "Sender route is ready",
    sender: { status: "idle" },
  });

export const postSender = async (req: IncomingMessage, res: ServerResponse) => {
  try {
    const data = await body(req);
    return json(res, 201, {
      message: "Sender registered",
      sender: registerSender(data),
    });
  } catch (error) {
    return json(res, 400, {
      error: error instanceof Error ? error.message : "Invalid request",
    });
  }
};
