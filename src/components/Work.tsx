import { ArrowRight, ArrowUpRight, FileText, Lock, ScanText, Sparkles, Stethoscope } from 'lucide-react'
import { useMemo, useState } from 'react'
import { EnergyFlow } from './EnergyFlow'
import { ScanMeasure } from './ScanMeasure'
import { allProjects, type Category, featured, type Project, repoUrl } from '../data'
import { type RepoInfo, timeAgo, useGithubRepos } from '../hooks'

export function SectionHeading({ index, title, aside }: { index: string; title: string; aside?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <h2 className="font-serif text-[40px] leading-none tracking-[-0.01em] sm:text-5xl">
        <span className="mr-4 align-top font-sans text-sm tracking-normal text-faint tabular-nums">{index}</span>
        {title}
      </h2>
      {aside}
    </div>
  )
}

export function Work() {
  const repos = useGithubRepos()

  return (
    <section id="work" className="mx-auto max-w-6xl px-6 py-24 sm:px-8">
      <SectionHeading index="01" title="Selected work" aside={<p className="text-sm text-faint">Five projects, measured</p>} />
      <div className="mt-12 space-y-12">
        {featured.map((p, i) => (
          <SpecSheet key={p.slug} project={p} n={i + 1} repo={p.repo ? repos[p.repo.toLowerCase()] : undefined} />
        ))}
      </div>
      <ProjectIndex repos={repos} />
    </section>
  )
}

function SpecSheet({ project: p, n, repo }: { project: Project; n: number; repo?: RepoInfo }) {
  return (
    <article id={p.slug} className="overflow-hidden rounded-[20px] border border-line bg-surface">
      <div className="relative h-[260px] overflow-hidden border-b border-line bg-raised sm:h-[420px]">
        <Visual project={p} />
      </div>

      <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <p className="text-sm text-faint tabular-nums">
            0{n} · {p.categories.join(' · ')}
            {p.badge && <span className="ml-3 text-accent">{p.badge}</span>}
          </p>
          <h3 className="mt-3 font-serif text-4xl leading-tight">{p.name}</h3>
          <p className="mt-1 text-muted">{p.tagline}</p>
          <p className="mt-6 max-w-[38rem] leading-[1.7] text-pretty">{p.summary}</p>
          <ul className="mt-6 max-w-[38rem] space-y-3 text-[15px] leading-[1.6] text-muted">
            {p.points.map((pt) => (
              <li key={pt} className="grid grid-cols-[16px_1fr] gap-2">
                <span className="mt-[11px] h-px w-2 bg-faint" />
                {pt}
              </li>
            ))}
          </ul>
        </div>

        <aside className="flex flex-col lg:col-span-5">
          <p className="text-sm text-faint">{p.privateNote ? 'At a glance' : 'Measured'}</p>
          <dl className="mt-4 divide-y divide-line border-y border-line">
            {p.metrics.map((m) => (
              <div key={m.label} className="grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-3 py-4">
                <dt className="text-sm text-muted">{m.label}</dt>
                <dd className={`text-right leading-none tabular-nums ${/[඀-෿]/.test(m.value) ? 'font-si text-2xl' : m.value.length > 7 ? 'text-xl' : 'text-[28px]'}`}>
                  {m.value}
                </dd>
                <div className="dim col-span-2" aria-hidden="true" />
              </div>
            ))}
          </dl>

          <p className="mt-6 text-sm text-muted">{p.stack.join(' · ')}</p>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-8">
            {p.repo ? (
              <a
                href={repoUrl(p)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-line-strong px-4 text-sm font-medium transition-colors duration-150 hover:bg-raised"
              >
                Source on GitHub <ArrowUpRight className="size-4" strokeWidth={1.75} />
              </a>
            ) : (
              <span className="inline-flex h-10 items-center gap-2 text-sm text-faint">
                <Lock className="size-4" strokeWidth={1.5} /> {p.privateNote}
              </span>
            )}
            {repo && <span className="text-xs text-faint">Updated {timeAgo(repo.pushedAt)}</span>}
          </div>
        </aside>
      </div>
    </article>
  )
}

function Visual({ project: p }: { project: Project }) {
  if (p.slug === 'health-report-analyzer') return <HealthPipeline />
  if (p.slug === 'thullex-rms') return <ScanMeasure />
  if (p.slug === 'energy-rems') return <EnergyFlow />
  const imgs = p.images ?? []

  if (imgs.length > 1) {
    // Phone screenshots rising from the bottom edge.
    return (
      <div className="absolute inset-x-0 top-10 flex justify-center gap-4 px-6 sm:top-14 sm:gap-8">
        {imgs.map((img, i) => (
          <img
            key={img.src}
            src={img.src}
            alt={img.alt}
            loading="lazy"
            width={360}
            height={731}
            className={`w-[30%] max-w-[220px] rounded-[28px] border-[6px] border-[#0b0b0c] bg-[#0b0b0c] shadow-soft ${i === 1 ? '' : 'mt-10'}`}
          />
        ))}
      </div>
    )
  }

  return (
    <img
      src={imgs[0]?.src}
      alt={imgs[0]?.alt}
      loading="lazy"
      width={1402}
      height={877}
      className="absolute top-10 left-1/2 w-[92%] max-w-[760px] -translate-x-1/2 rounded-xl shadow-soft sm:top-14"
    />
  )
}

// A lab report on a desk at night, with the analyzer's Sinhala summary resting beside it.
function HealthPipeline() {
  const steps = [
    { icon: ScanText, name: 'Reader' },
    { icon: Stethoscope, name: 'Analyst' },
    { icon: Sparkles, name: 'Explainer' },
  ]

  return (
    <>
      <img
        src="/projects/health-desk.webp"
        alt="A printed lab report on a wooden desk at night, with reading glasses and a stethoscope beside it"
        loading="lazy"
        width={1942}
        height={809}
        className="absolute inset-0 size-full object-cover object-[70%_50%]"
      />

      <div className="absolute top-1/2 left-10 hidden w-[400px] -translate-y-1/2 rounded-2xl border border-line bg-surface p-5 shadow-soft md:block">
        <div className="flex items-center gap-2 text-sm text-muted">
          <FileText className="size-4" strokeWidth={1.5} /> full_blood_count_nov.pdf
        </div>

        <ol className="mt-4 flex items-center gap-2 border-y border-line py-3 text-xs text-muted">
          {steps.map((s, i) => (
            <li key={s.name} className="flex items-center gap-2">
              <s.icon className="size-4 text-faint" strokeWidth={1.5} />
              {s.name}
              {i < steps.length - 1 && <ArrowRight className="size-3.5 text-faint" strokeWidth={1.5} />}
            </li>
          ))}
        </ol>

        <div className="mt-4 flex items-baseline justify-between gap-4">
          <p className="text-sm font-medium">Summary</p>
          <p className="text-xs text-faint">
            Hemoglobin <span className="text-accent tabular-nums">10.9 g/dL</span> · 12.0–15.5
          </p>
        </div>
        <p className="mt-2 font-si text-[15px] leading-[1.8]" lang="si">
          ඔබේ Hemoglobin අගය සාමාන්‍ය මට්ටමට වඩා ටිකක් අඩුයි. මෙය යකඩ ඌනතාවයක ලක්ෂණයක් විය හැකි නිසා
          වෛද්‍යවරයෙකු හමුවී උපදෙස් ලබාගන්න.
        </p>
      </div>
    </>
  )
}

const filters: ('All' | Category)[] = ['All', 'Vision', 'AI', 'Web', 'Mobile', 'Desktop']

function ProjectIndex({ repos }: { repos: Record<string, RepoInfo> }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>('All')
  const rows = useMemo(
    () => allProjects.map((p, i) => ({ p, n: i + 1 })).filter(({ p }) => filter === 'All' || p.categories.includes(filter)),
    [filter],
  )

  return (
    <div className="mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h3 className="font-serif text-3xl">Index</h3>
          <p className="mt-1 text-sm text-faint">Every project, with the number that matters most</p>
        </div>
        <div role="tablist" aria-label="Filter projects" className="flex gap-1 rounded-[10px] border border-line bg-surface p-1">
          {filters.map((f) => (
            <button
              key={f}
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={`h-8 rounded-md px-3 text-sm transition-colors duration-150 ${
                filter === f ? 'bg-raised text-fg' : 'text-muted hover:text-fg'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <ul className="mt-6 border-t border-line">
        {rows.map(({ p, n }) => {
          const isFeatured = featured.includes(p)
          const repo = p.repo ? repos[p.repo.toLowerCase()] : undefined
          const m = p.metrics[0]
          return (
            <li key={p.slug} id={isFeatured ? undefined : p.slug} className="border-b border-line">
              <div className="group grid grid-cols-[32px_1fr_auto] items-center gap-x-4 py-5 md:grid-cols-[40px_minmax(0,1fr)_220px_minmax(0,220px)_88px]">
                <span className="text-sm text-faint tabular-nums">{String(n).padStart(2, '0')}</span>

                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-2 font-medium">
                    {p.name}
                    {p.badge && <span className="text-xs font-normal text-accent">{p.badge}</span>}
                  </p>
                  <p className="truncate text-sm text-muted">{p.tagline}</p>
                </div>

                <p className="hidden text-sm md:block">
                  <span className={`tabular-nums ${/[඀-෿]/.test(m.value) ? 'font-si' : ''}`}>{m.value}</span>{' '}
                  <span className="text-faint">{m.label}</span>
                </p>

                <p className="hidden truncate text-sm text-faint md:block">{p.stack.slice(0, 3).join(' · ')}</p>

                <div className="flex items-center justify-end gap-3 text-sm">
                  {isFeatured ? (
                    <a href={'#' + p.slug} className="text-muted underline decoration-line-strong underline-offset-4 hover:text-fg">
                      Above
                    </a>
                  ) : (
                    <>
                      {p.extraLink && (
                        <a href={p.extraLink.href} target="_blank" rel="noreferrer" className="hidden text-muted underline decoration-line-strong underline-offset-4 hover:text-fg sm:inline">
                          {p.extraLink.label}
                        </a>
                      )}
                      <a
                        href={repoUrl(p)}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${p.name} on GitHub`}
                        title={repo ? `Updated ${timeAgo(repo.pushedAt)}` : 'GitHub'}
                        className="grid size-8 place-items-center rounded-lg border border-line text-muted transition-colors duration-150 group-hover:border-line-strong group-hover:text-fg"
                      >
                        <ArrowUpRight className="size-4" strokeWidth={1.5} />
                      </a>
                    </>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
