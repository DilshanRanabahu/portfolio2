import { ArrowDownToLine, CornerDownLeft, FolderGit2, Hash, Mail, MessageCircle, Moon, Search, Sun } from 'lucide-react'
import { type ComponentType, useEffect, useMemo, useRef, useState } from 'react'
import { allProjects, profile } from '../data'
import { openChat } from './ChatWidget'
import { GithubIcon, LinkedinIcon } from './icons'

type Item = { id: string; label: string; hint?: string; group: string; icon: ComponentType<{ className?: string }>; run: () => void }

type Props = { open: boolean; onClose: () => void; dark: boolean; onToggleTheme: () => void }

const go = (hash: string) => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

export function CommandPalette({ open, onClose, dark, onToggleTheme }: Props) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const items = useMemo<Item[]>(
    () => [
      ...[
        ['#work', 'Work'],
        ['#experience', 'Experience'],
        ['#skills', 'Skills'],
        ['#contact', 'Contact'],
      ].map(([h, l]) => ({ id: h, label: l, group: 'Go to', icon: Hash, run: () => go(h) })),
      ...allProjects.map((p) => ({
        id: p.slug,
        label: p.name,
        hint: p.stack.slice(0, 3).join(' · '),
        group: 'Projects',
        icon: FolderGit2,
        run: () => go('#' + p.slug),
      })),
      { id: 'chat', label: 'Ask about me', hint: 'AI chat', group: 'Actions', icon: MessageCircle, run: openChat },
      { id: 'theme', label: dark ? 'Switch to light theme' : 'Switch to dark theme', group: 'Actions', icon: dark ? Sun : Moon, run: onToggleTheme },
      {
        id: 'cv',
        label: 'Download CV',
        group: 'Actions',
        icon: ArrowDownToLine,
        run: () => {
          const a = document.createElement('a')
          a.href = profile.cv
          a.download = ''
          a.click()
        },
      },
      { id: 'email', label: 'Copy email address', hint: profile.email, group: 'Actions', icon: Mail, run: () => navigator.clipboard?.writeText(profile.email) },
      { id: 'gh', label: 'Open GitHub', group: 'Links', icon: GithubIcon, run: () => window.open(profile.github, '_blank', 'noopener') },
      { id: 'li', label: 'Open LinkedIn', group: 'Links', icon: LinkedinIcon, run: () => window.open(profile.linkedin, '_blank', 'noopener') },
    ],
    [dark, onToggleTheme],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((i) => `${i.label} ${i.hint ?? ''} ${i.group}`.toLowerCase().includes(q))
  }, [items, query])

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  useEffect(() => setActive(0), [query])

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  if (!open) return null

  const runItem = (item?: Item) => {
    if (!item) return
    onClose()
    // Let the dialog close before scrolling so focus returns cleanly.
    requestAnimationFrame(item.run)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      runItem(filtered[active])
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  let lastGroup = ''

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-[15vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command menu"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-line bg-surface shadow-soft"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="size-4 text-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects, sections, actions…"
            className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={filtered[active] ? `palette-${filtered[active].id}` : undefined}
          />
          <kbd className="rounded border border-line px-1.5 text-[10px] text-faint">Esc</kbd>
        </div>

        <ul ref={listRef} id="palette-list" role="listbox" className="max-h-80 overflow-y-auto p-2">
          {filtered.length === 0 && <li className="px-3 py-8 text-center text-sm text-faint">Nothing matches “{query}”</li>}
          {filtered.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null
            lastGroup = item.group
            return (
              <li key={item.id}>
                {header && <p className="px-3 pt-3 pb-1 text-xs text-faint">{header}</p>}
                <button
                  id={`palette-${item.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => runItem(item)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                    i === active ? 'bg-raised text-fg' : 'text-muted'
                  }`}
                >
                  <item.icon className="size-4 shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.hint && <span className="truncate text-xs text-faint">{item.hint}</span>}
                  {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-faint" />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
