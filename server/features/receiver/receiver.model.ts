import { randomInt, randomUUID } from "node:crypto";

export type ReceiverStatus = "available" | "busy" | "offline";

export type ReceiverInput = {
  name: string;
  deviceId: string;
  deviceType: string;
  acceptMimeTypes: string[];
  maxFileSizeMb: number;
  storagePath?: string;
};

export type Receiver = ReceiverInput & {
  id: string;
  pairingCode: string;
  status: ReceiverStatus;
  registeredAt: string;
  lastSeenAt: string;
  expiresAt: string;
};

const RECEIVER_TTL_MS = 5 * 60 * 1000;

const createPairingCode = () =>
  `${randomInt(0, 1_000_000)}`.padStart(6, "0");

export const createReceiver = (input: ReceiverInput): Receiver => {
  const now = new Date();

  return {
    ...input,
    id: randomUUID(),
    pairingCode: createPairingCode(),
    status: "available",
    registeredAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + RECEIVER_TTL_MS).toISOString(),
  };
};

export const refreshReceiver = (receiver: Receiver): Receiver => {
  const now = new Date();

  return {
    ...receiver,
    status: "available",
    lastSeenAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + RECEIVER_TTL_MS).toISOString(),
  };
};

export const isReceiverExpired = (receiver: Receiver, now = new Date()) =>
  new Date(receiver.expiresAt).getTime() <= now.getTime();
