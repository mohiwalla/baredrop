import type { IncomingMessage, ServerResponse } from "node:http";

type JsonData = Record<string, unknown>;

export const json = (res: ServerResponse, code: number, data: JsonData) => {
  res.writeHead(code, {
    "Content-Type": "application/json",
  });
  res.end(JSON.stringify(data));
};

export class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const parseUrl = (req: IncomingMessage) =>
  new URL(req.url ?? "/", "http://localhost");

export const methodNotAllowed = (
  res: ServerResponse,
  allowedMethods: string[],
) => {
  res.setHeader("Allow", allowedMethods.join(", "));
  return json(res, 405, { error: "Method not allowed", allowedMethods });
};

export const sendError = (
  res: ServerResponse,
  error: unknown,
  fallbackMessage = "Invalid request",
) => {
  if (error instanceof HttpError) {
    return json(res, error.statusCode, { error: error.message });
  }

  return json(res, 400, {
    error: error instanceof Error ? error.message : fallbackMessage,
  });
};

export const body = (req: IncomingMessage, maxBytes = 1_048_576) =>
  new Promise<Record<string, unknown>>((resolve, reject) => {
    let data = "";
    let receivedBytes = 0;

    req.on("data", (chunk: Buffer) => {
      receivedBytes += chunk.length;

      if (receivedBytes > maxBytes) {
        reject(new HttpError(413, "JSON body is too large"));
        req.destroy();
        return;
      }

      data += chunk;
    });
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", () => reject(new Error("Unable to read request body")));
  });
