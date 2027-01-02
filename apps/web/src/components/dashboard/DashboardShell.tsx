import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import {
  CheckCircle2,
  ChevronDown,
  Download,
  FolderKanban,
  Inbox,
  Info,
  LogOut,
  Menu,
  Settings,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { LogoMark } from '../Brand'
import { Container } from '../Container'
import { errorMessage, logout, normalizePlan, switchWorkspace, type Me } from '../../lib/dashboard-client'
import { cx, initials } from './format'
import { PlanTag, Spinner } from './ui'

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

type ToastTone = 'default' | 'success' | 'error'

type Toast = { id: string; message: string; tone: ToastTone }

type DashboardContextValue = {
  me: Me
  setMe: (me: Me) => void
  refreshMe: () => Promise<Me | null>
  notify: (message: string, tone?: ToastTone) => void
}

const DashboardContext = createContext<DashboardContextValue | null>(null)

export function useDashboard(): DashboardContextValue {
  const value = useContext(DashboardContext)
  if (!value) throw new Error('useDashboard must be used inside DashboardProvider')
  return value
}

export function DashboardProvider({
  me,
  setMe,
  refreshMe,
  children,
}: {
  me: Me
  setMe: (me: Me) => void
  refreshMe: () => Promise<Me | null>
  children: ReactNode
}) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const counter = useRef(0)

  const dismiss = useCallback((id: string) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id))
  }, [])

  const notify = useCallback((message: string, tone: ToastTone = 'default') => {
    counter.current += 1
    const id = `toast-${Date.now()}-${counter.current}`
    setToasts((previous) => [...previous.slice(-2), { id, message, tone }])
    window.setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id))
    }, 3400)
  }, [])

  const value = useMemo<DashboardContextValue>(
    () => ({ me, setMe, refreshMe, notify }),
    [me, setMe, refreshMe, notify],
  )

  return (
    <DashboardContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </DashboardContext.Provider>
  )
}

function ToastViewport({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  return (
    <div className="d-toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? TriangleAlert : Info
        return (
          <div key={toast.id} className={cx('d-toast', `d-toast-${toast.tone}`)} role="status">
            <span className="d-toast-icon" aria-hidden="true">
              <Icon size={16} />
            </span>
            <span className="d-toast-msg">{toast.message}</span>
            <button type="button" className="d-toast-close" onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Chrome (sidebar + mobile bar + main region)
// ---------------------------------------------------------------------------

type NavItem = {
  label: string
  to: '/app' | '/app/projects' | '/app/migrate' | '/app/settings'
  icon: LucideIcon
}

const PRIMARY_NAV: NavItem[] = [
  { label: 'Inbox', to: '/app', icon: Inbox },
  { label: 'Projects', to: '/app/projects', icon: FolderKanban },
  { label: 'Import & export', to: '/app/migrate', icon: Download },
]

const ACCOUNT_NAV: NavItem[] = [{ label: 'Settings', to: '/app/settings', icon: Settings }]

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/app') return pathname === '/app' || pathname === '/app/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function DashboardChrome({ children }: { children: ReactNode }) {
  const { me, notify } = useDashboard()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const [navOpen, setNavOpen] = useState(false)
  const [switchingWorkspace, setSwitchingWorkspace] = useState(false)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const plan = normalizePlan(me.workspace.plan)
  const workspaceName = me.workspace.name || 'My studio'
  const workspaces = me.workspaces && me.workspaces.length > 0 ? me.workspaces : []
  const canSwitchWorkspace = workspaces.length > 1

  useEffect(() => {
    setNavOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!navOpen) return
    const menuBtn = menuButtonRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 40)
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setNavOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
      menuBtn?.focus()
    }
  }, [navOpen])

  async function handleSwitchWorkspace(nextWorkspaceId: string) {
    if (switchingWorkspace || !nextWorkspaceId || nextWorkspaceId === me.workspace.id) return
    setSwitchingWorkspace(true)
    try {
      await switchWorkspace(nextWorkspaceId)
      window.location.assign('/app')
    } catch (error) {
      notify(errorMessage(error, 'We could not switch workspaces. Try again.'), 'error')
      setSwitchingWorkspace(false)
    }
  }

  return (
    <div className={cx('d-shell', navOpen && 'nav-open')}>
      <a href="#d-content" className="d-skip">
        Skip to content
      </a>

      <div className="d-side-overlay" onClick={() => setNavOpen(false)} aria-hidden="true" />

      <aside id="d-sidebar" className="d-sidebar" aria-label="Dashboard navigation">
        <div className="d-side-head">
          <Link to="/app" className="d-brand" aria-label="Pinloom dashboard">
            <LogoMark className="d-brand-mark" />
            <span className="d-brand-word">pinloom</span>
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            className="d-icon-btn d-sidebar-close"
            onClick={() => setNavOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="d-workspace" title={workspaceName}>
          <span className="d-workspace-glyph" aria-hidden="true">
            {initials(workspaceName)}
          </span>
          <span className="d-workspace-text">
            {canSwitchWorkspace ? (
              <select
                className="d-ws-select"
                value={me.workspace.id}
                onChange={(event) => void handleSwitchWorkspace(event.target.value)}
                disabled={switchingWorkspace}
                aria-label="Switch workspace"
              >
                {workspaces.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name}
                  </option>
                ))}
                {!workspaces.some((workspace) => workspace.id === me.workspace.id) ? (
                  <option value={me.workspace.id}>{workspaceName}</option>
                ) : null}
              </select>
            ) : (
              <strong>{workspaceName}</strong>
            )}
          </span>
          <PlanTag plan={plan} selfHosted={me.isSelfHosted} />
        </div>

        <nav className="d-nav" aria-label="Studio sections">
          {PRIMARY_NAV.map((item) => {
            const active = isActivePath(pathname, item.to)
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cx('d-nav-item', active && 'is-active')}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}

          <div className="d-nav-divider" aria-hidden="true" />

          {ACCOUNT_NAV.map((item) => {
            const active = isActivePath(pathname, item.to)
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cx('d-nav-item', active && 'is-active')}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>

        <div className="d-side-foot">
          <ProfileMenu me={me} variant="sidebar" />
        </div>
      </aside>

      <header className="d-topbar">
        <button
          ref={menuButtonRef}
          type="button"
          className="d-icon-btn d-topbar-menu"
          onClick={() => setNavOpen(true)}
          aria-label="Open navigation"
          aria-expanded={navOpen}
          aria-controls="d-sidebar"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <Link to="/app" className="d-topbar-brand" aria-label="Pinloom dashboard">
          <LogoMark className="d-topbar-mark" />
          <span>pinloom</span>
        </Link>
        <span className="d-topbar-spacer" />
        <PlanTag plan={plan} selfHosted={me.isSelfHosted} />
        <ProfileMenu me={me} variant="topbar" />
      </header>

      <div className="d-content">
        <main id="d-content" className="d-main" tabIndex={-1}>
          <Container className="d-main-inner">{children}</Container>
        </main>
      </div>
    </div>
  )
}

function ProfileMenu({ me, variant }: { me: Me; variant: 'sidebar' | 'topbar' }) {
  const navigate = useNavigate()
  const { notify } = useDashboard()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      await logout()
      navigate({ to: '/login', replace: true })
    } catch (error) {
      notify(errorMessage(error, 'We could not sign you out. Try again.'), 'error')
      setSigningOut(false)
    }
  }

  return (
    <div className={cx('d-profile-menu', variant === 'topbar' && 'is-topbar')} ref={rootRef}>
      {variant === 'sidebar' ? (
        <button
          type="button"
          className="d-user d-profile-trigger"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-haspopup="menu"
        >
          <span className="d-avatar d-avatar-ink" aria-hidden="true">
            {initials(me.user.name)}
          </span>
          <span className="d-user-text">
            <strong>{me.user.name}</strong>
            <span>{me.user.email}</span>
          </span>
          <ChevronDown size={14} className="d-profile-chevron" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          className="d-topbar-profile"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label={`Account menu for ${me.user.name}`}
        >
          <span className="d-avatar d-avatar-ink" aria-hidden="true">
            {initials(me.user.name)}
          </span>
        </button>
      )}

      {open ? (
        <div className="d-profile-popover" role="menu" aria-label="Account menu">
          <div className="d-profile-popover-head">
            <strong>{me.user.name}</strong>
            <span>{me.user.email}</span>
          </div>
          <Link
            to="/app/settings"
            search={{ tab: 'profile' }}
            role="menuitem"
            className="d-profile-item"
            onClick={() => setOpen(false)}
          >
            <Settings size={16} aria-hidden="true" />
            Profile settings
          </Link>
          <button
            type="button"
            role="menuitem"
            className="d-profile-item"
            onClick={() => void handleSignOut()}
            disabled={signingOut}
          >
            {signingOut ? <Spinner size={14} /> : <LogOut size={16} aria-hidden="true" />}
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Boot screens while the session is checked
// ---------------------------------------------------------------------------

export function DashboardBoot({ label = 'Opening your studio...' }: { label?: string }) {
  return (
    <div className="d-boot" role="status" aria-live="polite">
      <div className="d-boot-inner">
        <LogoMark className="d-boot-mark" />
        <div className="d-boot-bar" aria-hidden="true">
          <span />
        </div>
        <p>{label}</p>
      </div>
    </div>
  )
}

export function DashboardBootError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="d-boot">
      <div className="d-boot-card" role="alert">
        <span className="d-boot-icon" aria-hidden="true">
          <TriangleAlert size={20} />
        </span>
        <h1>We could not open your dashboard</h1>
        <p>{message}</p>
        <div className="d-boot-actions">
          <button type="button" className="d-btn d-btn-primary d-btn-sm" onClick={onRetry}>
            Try again
          </button>
          <Link to="/" className="d-btn d-btn-secondary d-btn-sm">
            Back to site
          </Link>
        </div>
      </div>
    </div>
  )
}
