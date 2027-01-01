import { Bookmark, CircleUser, History, LayoutGrid, ListPlus, LogOut, Settings, ShieldCheck, Timer } from 'lucide-react'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../../api/client'
import { useAuth, useUser } from '../../hooks/useAuth'
import { useShortMenus, useShowEverything } from '../../hooks/useMenus'
import { Avatar } from '../ui/Avatar'
import { useToast } from '../ui/Toast'

const ITEM = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-ink-2 hover:bg-hover hover:text-ink'

export function UserMenu() {
  const user = useUser()
  const { logOut } = useAuth()
  const toast = useToast()
  const short = useShortMenus()
  const showEverything = useShowEverything()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    root.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus()
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  function onKeyDown(e: KeyboardEvent) {
    if (!open) return
    if (e.key === 'Escape') {
      setOpen(false)
      trigger.current?.focus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const items = [...root.current!.querySelectorAll<HTMLElement>('[role=menuitem]')]
      const index = items.indexOf(document.activeElement as HTMLElement)
      items[(index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus()
    }
  }

  async function expand() {
    setOpen(false)
    try {
      await showEverything(true)
      toast('All features are in the menus now. You can change this in Settings.')
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  async function leave() {
    setOpen(false)
    try {
      await logOut()
    } catch (error) {
      toast(errorMessage(error), 'error')
    }
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen(!open)}
        className="block rounded-full transition-opacity hover:opacity-80"
      >
        <Avatar username={user.username} displayName={user.displayName} className="h-8 w-8 text-sm" />
      </button>
      {open && (
        <div role="menu" aria-label="Account" className="absolute right-0 top-full z-40 mt-2 w-60 animate-rise rounded-lg border border-line-strong bg-raised p-1.5 shadow-2xl">
          <div className="mb-1.5 border-b border-line px-2.5 pb-2.5 pt-1.5">
            <p className="truncate font-medium">{user.displayName}</p>
            <p className="truncate text-sm text-ink-3">{user.email}</p>
          </div>
          <Link role="menuitem" to={`/u/${user.username}`} onClick={() => setOpen(false)} className={ITEM}>
            <CircleUser size={15} aria-hidden /> Profile
          </Link>
          {!short && (
            <>
              <Link role="menuitem" to="/bookmarks" onClick={() => setOpen(false)} className={ITEM}>
                <Bookmark size={15} aria-hidden /> Bookmarks
              </Link>
              <Link role="menuitem" to="/lists" onClick={() => setOpen(false)} className={ITEM}>
                <ListPlus size={15} aria-hidden /> My lists
              </Link>
              <Link role="menuitem" to="/interviews" onClick={() => setOpen(false)} className={ITEM}>
                <Timer size={15} aria-hidden /> Mock interviews
              </Link>
              <Link role="menuitem" to="/submissions" onClick={() => setOpen(false)} className={ITEM}>
                <History size={15} aria-hidden /> Submission history
              </Link>
            </>
          )}
          <Link role="menuitem" to="/settings" onClick={() => setOpen(false)} className={ITEM}>
            <Settings size={15} aria-hidden /> Settings
          </Link>
          {short && (
            <button role="menuitem" type="button" onClick={expand} className={ITEM}>
              <LayoutGrid size={15} aria-hidden /> Show all features
            </button>
          )}
          {user.isAdmin && (
            <Link role="menuitem" to="/admin" onClick={() => setOpen(false)} className={ITEM}>
              <ShieldCheck size={15} aria-hidden /> Admin
            </Link>
          )}
          <button role="menuitem" type="button" onClick={leave} className={ITEM}>
            <LogOut size={15} aria-hidden /> Log out
          </button>
        </div>
      )}
    </div>
  )
}
