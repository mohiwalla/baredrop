import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import type { IncomingMessage } from "node:http";
import { HttpError } from "../../utils/http.ts";
import { getReceiver } from "../receiver/receiver.service.ts";
import { createTransfer, type Transfer } from "./transfer.model.ts";

const transfers: Transfer[] = [];
const BYTES_PER_MB = 1024 * 1024;

const cleanHeader = (
  value: string | string[] | undefined,
  fallback: string,
  shouldDecode = false,
) => {
  const text = Array.isArray(value) ? value[0] : value;

  if (!text?.trim()) return fallback;

  if (!shouldDecode) return text.trim();

  try {
    return decodeURIComponent(text).trim() || fallback;
  } catch {
    return fallback;
  }
};

const safeFileName = (fileName: string) => {
  const parsed = path.basename(fileName);
  const cleaned = parsed.replace(/[<>:"/\\|?*\x00-\x1F]/g, "_").trim();
  return cleaned || "received-file";
};

const getStoragePath = () =>
  path.join(os.homedir(), "Downloads", "Baredrop");

const acceptsMimeType = (acceptMimeTypes: string[], mimeType: string) =>
  acceptMimeTypes.some((accepted) => {
    if (accepted === "*/*") return true;
    if (accepted.endsWith("/*")) {
      return mimeType.startsWith(`${accepted.slice(0, -1)}`);
    }

    return accepted === mimeType;
  });

export const listTransfers = () =>
  [...transfers].sort((left, right) => right.receivedAt.localeCompare(left.receivedAt));

export const receiveTransfer = async (req: IncomingMessage) => {
  const receiverId = cleanHeader(req.headers["x-receiver-id"], "");

  if (!receiverId) {
    throw new HttpError(422, "Receiver id is required");
  }

  const receiver = getReceiver(receiverId);

  if (receiver.status !== "available") {
    throw new HttpError(409, "Receiver is not available");
  }

  const sizeBytes = Number(req.headers["content-length"] ?? 0);

  if (!Number.isFinite(sizeBytes) || sizeBytes < 1) {
    throw new HttpError(411, "Content-Length is required");
  }

  if (sizeBytes > receiver.maxFileSizeMb * BYTES_PER_MB) {
    throw new HttpError(413, "File is larger than the receiver limit");
  }

  const fileName = safeFileName(cleanHeader(req.headers["x-file-name"], "received-file", true));
  const senderName = cleanHeader(req.headers["x-sender-name"], "Unknown sender", true);
  const senderDeviceId = cleanHeader(req.headers["x-sender-device-id"], "unknown-device");
  const mimeType = cleanHeader(req.headers["content-type"], "application/octet-stream");

  if (!acceptsMimeType(receiver.acceptMimeTypes, mimeType)) {
    throw new HttpError(415, "Receiver does not accept this file type");
  }

  const storagePath = getStoragePath();
  const savedPath = path.join(storagePath, `${Date.now()}-${fileName}`);

  await fs.promises.mkdir(storagePath, { recursive: true });
  await pipeline(req, fs.createWriteStream(savedPath, { flags: "wx" }));

  const transfer = createTransfer({
    fileName,
    mimeType,
    savedPath,
    senderDeviceId,
    senderName,
    sizeBytes,
  });

  transfers.unshift(transfer);
  return transfer;
};
