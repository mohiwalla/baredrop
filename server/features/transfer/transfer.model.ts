import { randomUUID } from "node:crypto";

export type Transfer = {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  savedPath: string;
  senderName: string;
  senderDeviceId: string;
  receivedAt: string;
};

export const createTransfer = ({
  fileName,
  mimeType,
  savedPath,
  senderDeviceId,
  senderName,
  sizeBytes,
}: Omit<Transfer, "id" | "receivedAt">): Transfer => ({
  id: randomUUID(),
  fileName,
  mimeType,
  savedPath,
  senderDeviceId,
  senderName,
  sizeBytes,
  receivedAt: new Date().toISOString(),
});
