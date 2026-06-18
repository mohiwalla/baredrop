import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowDownToLine,
  CheckCircle2,
  FileUp,
  Laptop,
  Moon,
  RefreshCw,
  Send,
  Settings,
  Smartphone,
  Sun,
  Tablet,
  Wifi,
} from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  deviceApi,
  receiverApi,
  transferApi,
  type DevicePeer,
  type Receiver,
  type Transfer,
} from '@/lib/api'

type View = 'send' | 'receive' | 'settings'
type SendTarget = {
  device: DevicePeer
  receiver: Receiver
}

const THEME_STORAGE_KEY = 'baredrop-theme'
const DEVICE_ID_STORAGE_KEY = 'baredrop-device-id'
const DEVICE_NAME_STORAGE_KEY = 'baredrop-device-name'

const navigation = [
  { id: 'send' as const, label: 'Send', icon: Send },
  { id: 'receive' as const, label: 'Receive', icon: ArrowDownToLine },
  { id: 'settings' as const, label: 'Settings', icon: Settings },
]

const palette = [
  'bg-sky-500',
  'bg-emerald-500',
  'bg-violet-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-cyan-600',
]

const getStoredDeviceId = () => {
  const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY)

  if (existing) return existing

  const deviceId = crypto.randomUUID()
  window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, deviceId)
  return deviceId
}

const getStoredDeviceName = () => {
  const existing = window.localStorage.getItem(DEVICE_NAME_STORAGE_KEY)

  if (existing) return existing

  const fallbackName = navigator.platform ? `${navigator.platform} Device` : 'Baredrop Device'
  window.localStorage.setItem(DEVICE_NAME_STORAGE_KEY, fallbackName)
  return fallbackName
}

const getDeviceType = () => {
  const agent = navigator.userAgent.toLowerCase()

  if (/iphone|android.*mobile/.test(agent)) return 'phone'
  if (/ipad|tablet/.test(agent)) return 'tablet'
  return 'desktop'
}

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'BD'

const getDeviceIcon = (deviceType: string) => {
  if (deviceType.toLowerCase().includes('phone')) return Smartphone
  if (deviceType.toLowerCase().includes('tablet')) return Tablet
  return Laptop
}

const getReceiverColor = (receiver: Receiver) => {
  const index = receiver.deviceId
    .split('')
    .reduce((total, character) => total + character.charCodeAt(0), 0)

  return palette[index % palette.length]
}

function App() {
  const [activeView, setActiveView] = useState<View>('send')
  const [deviceId] = useState(getStoredDeviceId)
  const [deviceName] = useState(getStoredDeviceName)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [receivers, setReceivers] = useState<Receiver[]>([])
  const [devices, setDevices] = useState<DevicePeer[]>([])
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [receiver, setReceiver] = useState<Receiver | null>(null)
  const [isLoadingReceivers, setIsLoadingReceivers] = useState(false)
  const [isScanningDevices, setIsScanningDevices] = useState(false)
  const [isRegistering, setIsRegistering] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)
  const [sendMessage, setSendMessage] = useState<string | null>(null)
  const [selectedTarget, setSelectedTarget] = useState<SendTarget | null>(null)
  const [darkMode, setDarkMode] = useState(() => {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)

    if (storedTheme === 'dark') return true
    if (storedTheme === 'light') return false

    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  const availableReceivers = useMemo(
    () => receivers.filter((item) => item.deviceId !== deviceId),
    [deviceId, receivers],
  )

  const sendTargets = useMemo(
    () =>
      devices.flatMap((device) =>
        device.receivers
          .filter((item) => item.deviceId !== deviceId && item.status === 'available')
          .map((item) => ({ device, receiver: item })),
      ),
    [deviceId, devices],
  )

  const refreshReceivers = useCallback(async () => {
    setIsLoadingReceivers(true)
    setApiError(null)

    try {
      const data = await receiverApi.list()
      setReceivers(data.receivers)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to load receivers')
    } finally {
      setIsLoadingReceivers(false)
    }
  }, [])

  const refreshDevices = useCallback(async () => {
    setIsScanningDevices(true)
    setApiError(null)

    try {
      const data = await deviceApi.scan()
      setDevices(data.devices)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to scan devices')
    } finally {
      setIsScanningDevices(false)
    }
  }, [])

  const refreshTransfers = useCallback(async () => {
    try {
      const data = await transferApi.list()
      setTransfers(data.transfers)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to load transfers')
    }
  }, [])

  useEffect(() => {
    window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light')
  }, [darkMode])

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => {
      void refreshDevices()
    }, 0)

    const interval = window.setInterval(() => {
      void refreshDevices()
    }, 15_000)

    return () => {
      window.clearTimeout(initialRefresh)
      window.clearInterval(interval)
    }
  }, [refreshDevices])

  useEffect(() => {
    if (activeView !== 'receive') return undefined

    let mounted = true
    let registeredReceiverId: string | null = null

    const register = async () => {
      setIsRegistering(true)
      setApiError(null)

      try {
        const data = await receiverApi.register({
          name: deviceName,
          deviceId,
          deviceType: getDeviceType(),
          acceptMimeTypes: ['*/*'],
          maxFileSizeMb: 1024,
        })

        if (!mounted) return

        registeredReceiverId = data.receiver.id
        setReceiver(data.receiver)
        await refreshReceivers()
        await refreshTransfers()
      } catch (error) {
        if (mounted) {
          setApiError(error instanceof Error ? error.message : 'Unable to register receiver')
          setReceiver(null)
        }
      } finally {
        if (mounted) setIsRegistering(false)
      }
    }

    void register()

    const heartbeat = window.setInterval(() => {
      if (!registeredReceiverId) return

      receiverApi
        .heartbeat(registeredReceiverId)
        .then((data) => {
          if (mounted) setReceiver(data.receiver)
        })
        .catch((error: unknown) => {
          if (mounted) {
            setApiError(error instanceof Error ? error.message : 'Receiver heartbeat failed')
          }
        })
    }, 60_000)

    const transferRefresh = window.setInterval(() => {
      void refreshTransfers()
    }, 5_000)

    return () => {
      mounted = false
      window.clearInterval(heartbeat)
      window.clearInterval(transferRefresh)
      setReceiver(null)

      if (registeredReceiverId) {
        void receiverApi.unregister(registeredReceiverId).finally(() => {
          void refreshReceivers()
        })
      }
    }
  }, [activeView, deviceId, deviceName, refreshReceivers, refreshTransfers])

  const handleTargetSelect = (target: SendTarget) => {
    setSelectedTarget(target)
    setSendMessage(null)
    fileInputRef.current?.click()
  }

  const handleFileSelected = async (fileList: FileList | null) => {
    const file = fileList?.[0]

    if (!file || !selectedTarget) return

    setIsSending(true)
    setApiError(null)
    setSendMessage(null)

    try {
      await transferApi.sendFile({
        apiBaseUrl: selectedTarget.device.apiBaseUrl,
        deviceId,
        file,
        receiverId: selectedTarget.receiver.id,
        senderName: deviceName,
      })
      setSendMessage(`Sent ${file.name} to ${selectedTarget.receiver.name}`)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Unable to send file')
    } finally {
      setIsSending(false)
      setSelectedTarget(null)

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const page = useMemo(() => {
    if (activeView === 'receive') {
      return {
        title: 'Receive',
        description: receiver ? 'This device is discoverable on the local network.' : 'Bring this device online.',
      }
    }

    if (activeView === 'settings') {
      return {
        title: 'Settings',
        description: 'Preferences for this device.',
      }
    }

    return {
      title: 'Send',
      description: 'Choose an available device on the local network.',
    }
  }, [activeView, receiver])

  return (
    <div className={darkMode ? 'dark' : undefined}>
      <main className="flex h-screen overflow-hidden bg-background text-foreground">
        <aside className="native-sidebar flex w-56 shrink-0 flex-col border-r border-sidebar-border text-sidebar-foreground">
          <div className="app-header h-20 shrink-0" />

          <div className="px-3 pb-4">
            <div className="mb-6 px-2">
              <h1 className="text-[13px] font-semibold leading-none">Baredrop</h1>
            </div>

            <nav className="space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon
                const isActive = activeView === item.id

                return (
                  <button
                    className={[
                      'flex h-9 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] font-medium transition-colors',
                      isActive
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm'
                        : 'text-sidebar-foreground/72 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground',
                    ].join(' ')}
                    key={item.id}
                    onClick={() => setActiveView(item.id)}
                    type="button"
                  >
                    <Icon className="size-4" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="app-header flex h-20 shrink-0 items-start justify-between border-b px-8 pt-4">
            <div className="pointer-events-none">
              <h2 className="text-xl font-semibold">{page.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{page.description}</p>
            </div>
            {activeView !== 'settings' ? (
              <Button
                className="app-action"
                disabled={activeView === 'send' ? isScanningDevices : isLoadingReceivers}
                onClick={() => {
                  if (activeView === 'send') {
                    void refreshDevices()
                    return
                  }

                  void refreshReceivers()
                }}
                size="icon"
                type="button"
                variant="outline"
              >
                <RefreshCw
                  className={
                    activeView === 'send' && isScanningDevices
                      ? 'size-4 animate-spin'
                      : isLoadingReceivers
                        ? 'size-4 animate-spin'
                        : 'size-4'
                  }
                />
              </Button>
            ) : null}
          </header>

          <div className="min-h-0 flex-1 overflow-auto px-8 py-8">
            <ApiBanner error={apiError} />
            {sendMessage ? (
              <div className="mb-5 flex max-w-2xl items-center gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-4 shrink-0" />
                <span className="min-w-0 truncate">{sendMessage}</span>
              </div>
            ) : null}

            <input
              className="hidden"
              onChange={(event) => void handleFileSelected(event.currentTarget.files)}
              ref={fileInputRef}
              type="file"
            />

            {activeView === 'settings' ? (
              <SettingsView darkMode={darkMode} setDarkMode={setDarkMode} />
            ) : null}

            {activeView === 'send' ? (
              <SendView
                targets={sendTargets}
                fallbackReceivers={availableReceivers}
                isLoading={isScanningDevices}
                isSending={isSending}
                onSelectTarget={handleTargetSelect}
              />
            ) : null}

            {activeView === 'receive' ? (
              <ReceiveView
                deviceName={deviceName}
                isRegistering={isRegistering}
                receiver={receiver}
                transfers={transfers}
              />
            ) : null}
          </div>
        </section>
      </main>
    </div>
  )
}

function ApiBanner({ error }: { error: string | null }) {
  if (!error) return null

  return (
    <div className="mb-5 flex max-w-2xl items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
      <AlertCircle className="size-4 shrink-0" />
      <span className="min-w-0 truncate">{error}</span>
    </div>
  )
}

function SendView({
  targets,
  fallbackReceivers,
  isLoading,
  isSending,
  onSelectTarget,
}: {
  targets: SendTarget[]
  fallbackReceivers: Receiver[]
  isLoading: boolean
  isSending: boolean
  onSelectTarget: (target: SendTarget) => void
}) {
  if (isLoading && !targets.length) {
    return <EmptyState title="Scanning devices" detail="Checking the local network for receivers." />
  }

  if (!targets.length) {
    const detail = fallbackReceivers.length
      ? 'Receivers are registered on this backend, but no LAN device endpoint was found.'
      : 'Open Receive on another device connected to this network.'

    return <EmptyState title="No devices online" detail={detail} />
  }

  return <ReceiverGrid targets={targets} disabled={isSending} onSelectTarget={onSelectTarget} />
}

function ReceiveView({
  deviceName,
  isRegistering,
  receiver,
  transfers,
}: {
  deviceName: string
  isRegistering: boolean
  receiver: Receiver | null
  transfers: Transfer[]
}) {
  if (isRegistering && !receiver) {
    return <EmptyState title="Registering receiver" detail="Connecting this device to the backend." />
  }

  if (!receiver) {
    return <EmptyState title="Receiver offline" detail="The backend has not registered this device." />
  }

  return (
    <section className="max-w-2xl space-y-6">
      <div className="flex items-start gap-4 border-b pb-6">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-md bg-emerald-500 text-white">
          <Wifi className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">{deviceName}</h3>
            <span className="inline-flex h-6 items-center gap-1 rounded-md bg-emerald-500/10 px-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="size-3.5" />
              Online
            </span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Registered as {receiver.deviceType} and accepting files up to {receiver.maxFileSizeMb} MB.
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <ReceiverMetric label="Pairing code" value={receiver.pairingCode} />
        <ReceiverMetric label="Status" value={receiver.status} />
        <ReceiverMetric label="Expires" value={new Date(receiver.expiresAt).toLocaleTimeString()} />
      </dl>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Received files</h3>
        {transfers.length ? (
          <div className="divide-y rounded-md border">
            {transfers.slice(0, 8).map((transfer) => (
              <div className="flex min-w-0 items-center gap-3 px-3 py-3" key={transfer.id}>
                <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <FileUp className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{transfer.fileName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    From {transfer.senderName} - {formatBytes(transfer.sizeBytes)}
                  </p>
                </div>
                <time className="shrink-0 text-xs text-muted-foreground">
                  {new Date(transfer.receivedAt).toLocaleTimeString()}
                </time>
              </div>
            ))}
          </div>
        ) : (
          <p className="border-b pb-3 text-sm text-muted-foreground">No files received yet.</p>
        )}
      </div>
    </section>
  )
}

function ReceiverMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b pb-3">
      <dt className="text-xs font-medium uppercase text-muted-foreground">{label}</dt>
      <dd className="mt-1 truncate text-lg font-semibold">{value}</dd>
    </div>
  )
}

function SettingsView({
  darkMode,
  setDarkMode,
}: {
  darkMode: boolean
  setDarkMode: (value: boolean) => void
}) {
  return (
    <section className="max-w-xl">
      <div className="flex items-center justify-between border-b py-4">
        <div className="flex items-center gap-3">
          {darkMode ? (
            <Moon className="size-5 text-muted-foreground" />
          ) : (
            <Sun className="size-5 text-muted-foreground" />
          )}
          <div>
            <h3 className="text-sm font-medium">Dark mode</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Switch the interface between light and dark appearance.
            </p>
          </div>
        </div>
        <Switch checked={darkMode} onCheckedChange={setDarkMode} />
      </div>
    </section>
  )
}

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function ReceiverGrid({
  targets,
  disabled,
  onSelectTarget,
}: {
  targets: SendTarget[]
  disabled: boolean
  onSelectTarget: (target: SendTarget) => void
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-4">
      {targets.map((target) => {
        const { device, receiver } = target
        const DeviceIcon = getDeviceIcon(receiver.deviceType)

        return (
          <button
            className="group flex min-h-[132px] min-w-0 flex-col items-center justify-start rounded-md px-2 py-3 pb-4 text-center transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            disabled={disabled}
            key={`${device.host}-${receiver.id}`}
            onClick={() => onSelectTarget(target)}
            type="button"
          >
            <div className="relative mx-auto size-12 shrink-0">
              <Avatar className="size-12" size="lg">
                <AvatarFallback
                  className={`${getReceiverColor(receiver)} text-sm font-semibold text-white`}
                >
                  {getInitials(receiver.name)}
                </AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0 right-0 flex size-5 translate-x-1/4 translate-y-1/4 items-center justify-center rounded-full border bg-background shadow-sm">
                <DeviceIcon className="size-3 text-muted-foreground" />
              </span>
            </div>
            <span className="mt-2 block w-full truncate text-[13px] font-medium leading-4">
              {receiver.name}
            </span>
            <span className="mt-0.5 block w-full truncate text-[11px] leading-4 text-muted-foreground">
              {device.host}
            </span>
            <span className="mt-0.5 block h-4 w-full truncate text-[11px] font-medium leading-4 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              {disabled ? 'Sending...' : 'Send file'}
            </span>
          </button>
        )
      })}
    </div>
  )
}

function EmptyState({ detail, title }: { detail: string; title: string }) {
  return (
    <div className="flex min-h-[220px] max-w-md flex-col justify-center border-b py-8">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
    </div>
  )
}

export default App
