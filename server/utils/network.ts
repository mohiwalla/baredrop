import os from "node:os";

const SCAN_TIMEOUT_MS = 450;
const SCAN_BATCH_SIZE = 32;

type DeviceProbe = {
  id: string;
  name: string;
  platform: string;
  port: number;
  receivers: unknown[];
};

const isPrivateIpv4 = (address: string) =>
  address.startsWith("10.") ||
  address.startsWith("192.168.") ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(address);

export const getLocalIpv4Addresses = () =>
  Object.values(os.networkInterfaces())
    .flat()
    .filter(
      (item): item is os.NetworkInterfaceInfo =>
        item !== undefined &&
        item !== null &&
        item.family === "IPv4" &&
        !item.internal,
    )
    .map((item) => item.address)
    .filter(isPrivateIpv4);

const getSubnetHosts = (address: string) => {
  const parts = address.split(".");

  if (parts.length !== 4) return [];

  const prefix = parts.slice(0, 3).join(".");

  return Array.from({ length: 254 }, (_, index) => `${prefix}.${index + 1}`);
};

const probeDevice = async (host: string, port: number) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SCAN_TIMEOUT_MS);
  const apiBaseUrl = `http://${host}:${port}`;

  try {
    const response = await fetch(`${apiBaseUrl}/api/device`, {
      signal: controller.signal,
    });

    if (!response.ok) return null;

    const device = (await response.json()) as DeviceProbe;

    return {
      ...device,
      host,
      apiBaseUrl,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

export const scanForDevices = async (port: number) => {
  const localAddresses = getLocalIpv4Addresses();
  const hosts = [...new Set(localAddresses.flatMap(getSubnetHosts))];
  const devices = [];

  for (let index = 0; index < hosts.length; index += SCAN_BATCH_SIZE) {
    const batch = hosts.slice(index, index + SCAN_BATCH_SIZE);
    const results = await Promise.all(batch.map((host) => probeDevice(host, port)));
    devices.push(...results.filter(Boolean));
  }

  return devices;
};
