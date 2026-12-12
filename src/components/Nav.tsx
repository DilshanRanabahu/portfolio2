import { Moon, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { profile } from '../data'

const links = [
  { href: '#work', label: 'Work' },
  { href: '#experience', label: 'Experience' },
  { href: '#skills', label: 'Tools' },
  { href: '#contact', label: 'Contact' },
]

type Props = { dark: boolean; onToggleTheme: () => void; onOpenPalette: () => void }

export function Nav({ dark, onToggleTheme, onOpenPalette }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-200 ${
        scrolled ? 'border-line bg-bg/90 backdrop-blur-md' : 'border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-6 sm:px-8">
        <a href="#top" className="text-[17px] font-semibold">
          {profile.name}
        </a>
        <div className="ml-auto hidden items-center gap-7 text-[15px] text-muted md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="transition-colors duration-150 hover:text-fg">
              {l.label}
            </a>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <button
            onClick={onOpenPalette}
            className="flex h-9 items-center gap-1 rounded-lg border border-line-strong px-2 text-muted transition-colors duration-150 hover:bg-raised hover:text-fg"
            aria-label="Open command menu"
          >
            <kbd className="rounded border border-line bg-surface px-1.5 font-sans text-xs leading-5">{isMac ? '⌘' : 'Ctrl'}</kbd>
            <kbd className="rounded border border-line bg-surface px-1.5 font-sans text-xs leading-5">K</kbd>
          </button>
          <button
            onClick={onToggleTheme}
            className="grid size-9 place-items-center rounded-lg border border-line-strong text-muted transition-colors duration-150 hover:bg-raised hover:text-fg"
            aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {dark ? <Sun className="size-4" strokeWidth={1.5} /> : <Moon className="size-4" strokeWidth={1.5} />}
          </button>
        </div>
      </nav>
    </header>
  )
}
