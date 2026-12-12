import { useEffect, useState } from 'react'
import { Contact, Experience, Skills } from './components/About'
import { ChatWidget } from './components/ChatWidget'
import { CommandPalette } from './components/CommandPalette'
import { Hero } from './components/Hero'
import { Nav } from './components/Nav'
import { Work } from './components/Work'
import { useTheme } from './hooks'

export default function App() {
  const { dark, toggle } = useTheme()
  const [paletteOpen, setPaletteOpen] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <a href="#work" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-fg focus:px-3 focus:py-2 focus:text-bg">
        Skip to work
      </a>
      <Nav dark={dark} onToggleTheme={toggle} onOpenPalette={() => setPaletteOpen(true)} />
      <main>
        <Hero />
        <Work />
        <Experience />
        <Skills />
        <Contact />
      </main>
      <ChatWidget />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} dark={dark} onToggleTheme={toggle} />
    </>
  )
}
