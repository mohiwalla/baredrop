import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDownToLine,
  Laptop,
  Moon,
  Send,
  Settings,
  Smartphone,
  Sun,
  Tablet,
} from 'lucide-react'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'

type View = 'send' | 'receive' | 'settings'

const THEME_STORAGE_KEY = 'baredrop-theme'

const navigation = [
  { id: 'send' as const, label: 'Send', icon: Send },
  { id: 'receive' as const, label: 'Receive', icon: ArrowDownToLine },
  { id: 'settings' as const, label: 'Settings', icon: Settings },
]

const contacts = [
  { name: 'Ava', device: 'MacBook Pro', initials: 'AV', icon: Laptop, color: 'bg-sky-500' },
  { name: 'Milo', device: 'Pixel 9', initials: 'MI', icon: Smartphone, color: 'bg-emerald-500' },
  { name: 'Nora', device: 'iPad Air', initials: 'NO', icon: Tablet, color: 'bg-violet-500' },
  { name: 'Leo', device: 'Surface Laptop', initials: 'LE', icon: Laptop, color: 'bg-amber-500' },
  { name: 'Iris', device: 'iPhone', initials: 'IR', icon: Smartphone, color: 'bg-rose-500' },
  { name: 'Sam', device: 'Workstation', initials: 'SA', icon: Laptop, color: 'bg-cyan-600' },
]

function App() {
  const [activeView, setActiveView] = useState<View>('send')
  const [darkMode, setDarkMode] = useState(() => {
    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)

    if (storedTheme === 'dark') {
      return true
    }

    if (storedTheme === 'light') {
      return false
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })

  useEffect(() => {
    window.localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light')
  }, [darkMode])

  const page = useMemo(() => {
    if (activeView === 'receive') {
      return {
        title: 'Receive',
        description: 'Nearby devices that can send files to this computer.',
        actionLabel: 'Ready to receive',
      }
    }

    if (activeView === 'settings') {
      return {
        title: 'Settings',
        description: 'Preferences for this device.',
        actionLabel: '',
      }
    }

    return {
      title: 'Send',
      description: 'Choose a nearby contact to start a file transfer.',
      actionLabel: 'Send file',
    }
  }, [activeView])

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
          </header>

          <div className="min-h-0 flex-1 overflow-auto px-8 py-8">
            {activeView === 'settings' ? (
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
            ) : (
              <ContactGrid actionLabel={page.actionLabel} />
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

function ContactGrid({ actionLabel }: { actionLabel: string }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-4">
      {contacts.map((contact) => {
        const DeviceIcon = contact.icon

        return (
          <button
            className="group flex min-h-[122px] min-w-0 flex-col items-center justify-start rounded-md px-2 py-3 pb-4 text-center transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            key={`${contact.name}-${contact.device}`}
            type="button"
          >
            <div className="relative mx-auto size-12 shrink-0">
              <Avatar className="size-12" size="lg">
                <AvatarFallback className={`${contact.color} text-sm font-semibold text-white`}>
                  {contact.initials}
                </AvatarFallback>
              </Avatar>
              <span className="absolute bottom-0 right-0 flex size-5 translate-x-1/4 translate-y-1/4 items-center justify-center rounded-full border bg-background shadow-sm">
                <DeviceIcon className="size-3 text-muted-foreground" />
              </span>
            </div>
            <span className="mt-2 block w-full truncate text-[13px] font-medium leading-4">
              {contact.name}
            </span>
            <span className="mt-0.5 block w-full truncate text-[11px] leading-4 text-muted-foreground">
              {contact.device}
            </span>
            <span className="mt-0.5 block h-4 w-full truncate text-[11px] font-medium leading-4 text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              {actionLabel}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default App
