import { useCallback, useEffect, useState } from 'react'
import { profile } from './data'

export function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  const toggle = useCallback(() => {
    setDark((d) => {
      const next = !d
      document.documentElement.classList.toggle('dark', next)
      try {
        localStorage.setItem('theme', next ? 'dark' : 'light')
      } catch {
        /* private mode: theme just won't persist */
      }
      return next
    })
  }, [])

  return { dark, toggle }
}

export type RepoInfo = { stars: number; pushedAt: string }

// Live repo stats from the public GitHub API, cached for an hour so
// visitors stay well under the 60 requests/hour anonymous limit.
export function useGithubRepos() {
  const [repos, setRepos] = useState<Record<string, RepoInfo>>({})

  useEffect(() => {
    const key = 'gh-repos-v1'
    try {
      const cached = JSON.parse(sessionStorage.getItem(key) ?? 'null')
      if (cached && Date.now() - cached.at < 3_600_000) {
        setRepos(cached.data)
        return
      }
    } catch {
      /* ignore bad cache */
    }

    const ctrl = new AbortController()
    fetch(`https://api.github.com/users/${profile.githubUser}/repos?per_page=100`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((list: { name: string; stargazers_count: number; pushed_at: string }[]) => {
        const data: Record<string, RepoInfo> = {}
        for (const r of list) data[r.name.toLowerCase()] = { stars: r.stargazers_count, pushedAt: r.pushed_at }
        setRepos(data)
        sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data }))
      })
      .catch(() => {
        /* stats are a nice extra; the page works without them */
      })
    return () => ctrl.abort()
  }, [])

  return repos
}

export function timeAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days < 1) return 'today'
  if (days < 2) return 'yesterday'
  if (days < 30) return `${days} days ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months} month${months > 1 ? 's' : ''} ago`
  const years = Math.floor(months / 12)
  return `${years} year${years > 1 ? 's' : ''} ago`
}

export function useCopy() {
  const [copied, setCopied] = useState(false)
  const copy = useCallback((text: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }, [])
  return { copied, copy }
}
