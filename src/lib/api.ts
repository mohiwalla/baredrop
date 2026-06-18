const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:4000'

export type Receiver = {
  id: string
  name: string
  deviceId: string
  deviceType: string
  acceptMimeTypes: string[]
  maxFileSizeMb: number
  pairingCode: string
  status: 'available' | 'busy' | 'offline'
  registeredAt: string
  lastSeenAt: string
  expiresAt: string
  storagePath?: string
}

export type DevicePeer = {
  id: string
  name: string
  platform: string
  port: number
  host: string
  apiBaseUrl: string
  receivers: Receiver[]
}

export type Transfer = {
  id: string
  fileName: string
  mimeType: string
  sizeBytes: number
  savedPath: string
  senderName: string
  senderDeviceId: string
  receivedAt: string
}

export type RegisterReceiverPayload = {
  name: string
  deviceId: string
  deviceType: string
  acceptMimeTypes?: string[]
  maxFileSizeMb?: number
}

type ApiErrorPayload = {
  error?: string
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    ...init,
  })

  const data = (await response.json().catch(() => ({}))) as ApiErrorPayload

  if (!response.ok) {
    throw new Error(data.error ?? `Request failed with ${response.status}`)
  }

  return data as T
}

export const receiverApi = {
  list: () => request<{ receivers: Receiver[] }>('/api/receivers'),
  register: (payload: RegisterReceiverPayload) =>
    request<{ message: string; receiver: Receiver }>('/api/receiver', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  heartbeat: (receiverId: string) =>
    request<{ message: string; receiver: Receiver }>(`/api/receiver/${receiverId}/heartbeat`, {
      method: 'PATCH',
    }),
  unregister: (receiverId: string) =>
    request<{ message: string; receiver: Receiver }>(`/api/receiver/${receiverId}`, {
      method: 'DELETE',
    }),
}

export const deviceApi = {
  scan: () => request<{ devices: DevicePeer[] }>('/api/devices/scan'),
}

export const transferApi = {
  list: () => request<{ transfers: Transfer[] }>('/api/transfers'),
  sendFile: async ({
    apiBaseUrl,
    deviceId,
    file,
    receiverId,
    senderName,
  }: {
    apiBaseUrl: string
    deviceId: string
    file: File
    receiverId: string
    senderName: string
  }) => {
    const response = await fetch(`${apiBaseUrl}/api/transfers`, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
        'X-Receiver-Id': receiverId,
        'X-Sender-Device-Id': deviceId,
        'X-Sender-Name': encodeURIComponent(senderName),
      },
      body: file,
    })

    const data = (await response.json().catch(() => ({}))) as ApiErrorPayload

    if (!response.ok) {
      throw new Error(data.error ?? `Send failed with ${response.status}`)
    }

    return data as { message: string; transfer: Transfer }
  },
}
