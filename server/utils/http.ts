import type { IncomingMessage, ServerResponse } from "node:http";

type JsonData = Record<string, unknown>;

export const json = (res: ServerResponse, code: number, data: JsonData) => {
  res.writeHead(code, {
    "Content-Type": "application/json",
  });
  res.end(JSON.stringify(data));
};

export const body = (req: IncomingMessage) =>
  new Promise<Record<string, unknown>>((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
  });
