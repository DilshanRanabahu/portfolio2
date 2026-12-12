import { ArrowDownToLine, ArrowRight } from 'lucide-react'
import { TrainingViz } from './TrainingViz'
import { profile } from '../data'

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden">
      <TrainingViz />
      <div className="relative mx-auto flex max-w-6xl items-center px-6 pt-28 pb-[336px] sm:px-8 lg:min-h-[min(100svh,960px)] lg:pt-24 lg:pb-16">
      <div className="rise max-w-[36rem] lg:w-[48%]">
        <p className="text-sm text-muted">
          {profile.role} · {profile.location}
        </p>
        <h1 className="mt-6 font-serif text-[44px] leading-[1.04] tracking-[-0.01em] text-balance sm:text-[64px] lg:text-[68px]">
          {profile.headline}
        </h1>
        <p className="mt-6 max-w-[34rem] text-lg leading-[1.6] text-muted text-pretty">{profile.intro}</p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <a
            href={profile.cv}
            download
            className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-fg px-5 text-[15px] font-medium text-bg transition-[opacity,transform] duration-150 ease-out hover:opacity-90 active:scale-[0.98]"
          >
            <ArrowDownToLine className="size-4" strokeWidth={1.75} /> Download CV
          </a>
          <a
            href="#work"
            className="inline-flex h-12 items-center gap-2 rounded-[10px] border border-line-strong px-5 text-[15px] font-medium transition-colors duration-150 hover:bg-raised"
          >
            See my work <ArrowRight className="size-4" strokeWidth={1.75} />
          </a>
        </div>

        <p className="mt-8 flex items-center gap-5 text-sm text-muted">
          <a href={profile.github} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg hover:decoration-fg">
            GitHub
          </a>
          <a href={profile.linkedin} target="_blank" rel="noreferrer" className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg hover:decoration-fg">
            LinkedIn
          </a>
          <a href={`mailto:${profile.email}`} className="underline decoration-line-strong underline-offset-4 transition-colors hover:text-fg hover:decoration-fg">
            Email
          </a>
        </p>
      </div>
      </div>
    </section>
  )
}
