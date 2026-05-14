import { createSender } from "./sender.model.ts";

type SenderPayload = {
  name?: unknown;
  deviceId?: unknown;
};

export const registerSender = ({ name, deviceId }: SenderPayload) => {
  const senderName = typeof name === "string" ? name.trim() : "";
  const senderDeviceId = typeof deviceId === "string" ? deviceId.trim() : "";

  if (!senderName || !senderDeviceId) {
    throw new Error("Sender name and deviceId are required");
  }

  return createSender({ name: senderName, deviceId: senderDeviceId });
};
