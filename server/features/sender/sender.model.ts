import { randomUUID } from "node:crypto";

export type SenderInput = {
  name: string;
  deviceId: string;
};

export const createSender = ({ name, deviceId }: SenderInput) => ({
  id: randomUUID(),
  name,
  deviceId,
  status: "ready",
});
