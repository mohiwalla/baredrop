import { HttpError } from "../../utils/http.ts";
import {
  createReceiver,
  isReceiverExpired,
  refreshReceiver,
  type Receiver,
  type ReceiverInput,
} from "./receiver.model.ts";

type ReceiverPayload = {
  name?: unknown;
  deviceId?: unknown;
  deviceType?: unknown;
  acceptMimeTypes?: unknown;
  maxFileSizeMb?: unknown;
  storagePath?: unknown;
};

const receivers = new Map<string, Receiver>();
const DEFAULT_ACCEPT_MIME_TYPES = ["application/octet-stream"];
const MAX_RECEIVER_FILE_SIZE_MB = 10_240;

const cleanText = (value: unknown, field: string, maxLength = 80) => {
  const text = typeof value === "string" ? value.trim() : "";

  if (!text) {
    throw new HttpError(422, `${field} is required`);
  }

  if (text.length > maxLength) {
    throw new HttpError(422, `${field} must be ${maxLength} characters or less`);
  }

  return text;
};

const parseMimeTypes = (value: unknown) => {
  if (value === undefined) return DEFAULT_ACCEPT_MIME_TYPES;

  if (!Array.isArray(value)) {
    throw new HttpError(422, "acceptMimeTypes must be an array of strings");
  }

  const mimeTypes = value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  if (!mimeTypes.length) {
    throw new HttpError(422, "acceptMimeTypes must include at least one MIME type");
  }

  if (mimeTypes.length > 20) {
    throw new HttpError(422, "acceptMimeTypes can include up to 20 values");
  }

  return [...new Set(mimeTypes)];
};

const parseMaxFileSizeMb = (value: unknown) => {
  if (value === undefined) return 512;

  const size = Number(value);

  if (!Number.isInteger(size) || size < 1 || size > MAX_RECEIVER_FILE_SIZE_MB) {
    throw new HttpError(
      422,
      `maxFileSizeMb must be an integer from 1 to ${MAX_RECEIVER_FILE_SIZE_MB}`,
    );
  }

  return size;
};

const pruneExpiredReceivers = () => {
  const now = new Date();

  for (const [id, receiver] of receivers) {
    if (isReceiverExpired(receiver, now)) {
      receivers.delete(id);
    }
  }
};

const toReceiverInput = ({
  name,
  deviceId,
  deviceType,
  acceptMimeTypes,
  maxFileSizeMb,
  storagePath,
}: ReceiverPayload): ReceiverInput => ({
  name: cleanText(name, "name"),
  deviceId: cleanText(deviceId, "deviceId", 120),
  deviceType:
    typeof deviceType === "string" && deviceType.trim()
      ? deviceType.trim().slice(0, 40)
      : "desktop",
  acceptMimeTypes: parseMimeTypes(acceptMimeTypes),
  maxFileSizeMb: parseMaxFileSizeMb(maxFileSizeMb),
  storagePath:
    typeof storagePath === "string" && storagePath.trim()
      ? storagePath.trim().slice(0, 260)
      : undefined,
});

export const getReceiverRegistrySummary = () => {
  pruneExpiredReceivers();

  return {
    status: "ready",
    activeReceivers: receivers.size,
    receiverTtlSeconds: 300,
  };
};

export const listReceivers = () => {
  pruneExpiredReceivers();
  return [...receivers.values()].sort((left, right) =>
    right.lastSeenAt.localeCompare(left.lastSeenAt),
  );
};

export const registerReceiver = (payload: ReceiverPayload) => {
  pruneExpiredReceivers();

  const input = toReceiverInput(payload);
  const existing = [...receivers.values()].find(
    (receiver) => receiver.deviceId === input.deviceId,
  );

  if (existing) {
    const refreshed = refreshReceiver({ ...existing, ...input });
    receivers.set(existing.id, refreshed);
    return refreshed;
  }

  const receiver = createReceiver(input);
  receivers.set(receiver.id, receiver);
  return receiver;
};

export const getReceiver = (id: string) => {
  pruneExpiredReceivers();

  const receiver = receivers.get(id);

  if (!receiver) {
    throw new HttpError(404, "Receiver not found");
  }

  return receiver;
};

export const heartbeatReceiver = (id: string) => {
  const receiver = getReceiver(id);
  const refreshed = refreshReceiver(receiver);
  receivers.set(id, refreshed);
  return refreshed;
};

export const unregisterReceiver = (id: string) => {
  const receiver = getReceiver(id);
  receivers.delete(id);
  return receiver;
};
