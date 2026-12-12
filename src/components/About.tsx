import { ArrowUpRight, Check, Copy } from 'lucide-react'
import { certifications, education, experience, profile, skills } from '../data'
import { useCopy } from '../hooks'
import { SectionHeading } from './Work'

export function Experience() {
  return (
    <section id="experience" className="mx-auto max-w-6xl px-6 py-24 sm:px-8">
      <SectionHeading index="02" title="Experience" />

      <div className="mt-12 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {experience.map((e) => (
            <article key={e.org}>
              <p className="text-sm text-faint tabular-nums">{e.period}</p>
              <h3 className="mt-2 text-xl font-medium">{e.role}</h3>
              <p className="text-muted">{e.org}</p>
              <ul className="mt-6 space-y-4 text-[15px] leading-[1.7] text-muted">
                {e.points.map((pt) => (
                  <li key={pt} className="grid grid-cols-[16px_1fr] gap-2">
                    <span className="mt-[12px] h-px w-2 bg-faint" />
                    {pt}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <aside className="space-y-10 lg:col-span-5">
          <div>
            <p className="text-sm text-faint">Education</p>
            <div className="mt-4 border-t border-line pt-4">
              <h3 className="font-medium">{education.title}</h3>
              <p className="mt-1 text-sm text-muted">{education.org}</p>
              <p className="mt-1 text-sm text-faint tabular-nums">{education.period}</p>
            </div>
          </div>

          <div>
            <p className="text-sm text-faint">Certifications</p>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {certifications.map((c) => (
                <li key={c.title}>
                  <a href={c.href} target="_blank" rel="noreferrer" className="group flex items-start justify-between gap-4 py-4">
                    <span>
                      <span className="block font-medium transition-colors group-hover:text-accent">{c.title}</span>
                      <span className="text-sm text-muted">
                        {c.org} · {c.date}
                      </span>
                    </span>
                    <ArrowUpRight className="mt-1 size-4 shrink-0 text-faint transition-colors group-hover:text-accent" strokeWidth={1.5} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  )
}

export function Skills() {
  return (
    <section id="skills" className="mx-auto max-w-6xl px-6 py-24 sm:px-8">
      <SectionHeading index="03" title="Tools I use" />
      <dl className="divide-y divide-line">
        {skills.map((s) => (
          <div key={s.group} className="grid gap-2 py-5 sm:grid-cols-12 sm:gap-8">
            <dt className="text-sm text-faint sm:col-span-3 sm:pt-0.5">{s.group}</dt>
            <dd className="sm:col-span-9">{s.items.join(', ')}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export function Contact() {
  const { copied, copy } = useCopy()

  return (
    <section id="contact" className="mx-auto max-w-6xl px-6 pt-24 pb-12 sm:px-8">
      <div className="grid gap-10 rounded-[20px] border border-line bg-surface p-8 sm:p-12 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="text-sm text-faint">
            <span className="mr-4 tabular-nums">04</span>Contact
          </p>
          <h2 className="mt-4 font-serif text-[44px] leading-[1.05] text-balance sm:text-[56px]">
            Have a role or a project in mind?
          </h2>
          <p className="mt-4 max-w-[30rem] text-lg text-muted">
            Email is the quickest way to reach me. I usually reply within a day.
          </p>
        </div>

        <div className="space-y-3 lg:col-span-5">
          <a
            href={`mailto:${profile.email}`}
            className="flex h-12 items-center justify-center rounded-[10px] bg-fg px-5 text-[15px] font-medium text-bg transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
          >
            {profile.email}
          </a>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <button
              onClick={() => copy(profile.email)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] border border-line-strong transition-colors duration-150 hover:bg-raised"
            >
              {copied ? <Check className="size-4 text-accent" strokeWidth={1.75} /> : <Copy className="size-4" strokeWidth={1.5} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <a href={profile.linkedin} target="_blank" rel="noreferrer" className="grid h-10 place-items-center rounded-[10px] border border-line-strong transition-colors duration-150 hover:bg-raised">
              LinkedIn
            </a>
            <a href={profile.github} target="_blank" rel="noreferrer" className="grid h-10 place-items-center rounded-[10px] border border-line-strong transition-colors duration-150 hover:bg-raised">
              GitHub
            </a>
          </div>
        </div>
      </div>

      <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 text-sm text-faint">
        <p>{profile.name}, {new Date().getFullYear()}</p>
        <p>Built with React and Tailwind CSS</p>
      </footer>
    </section>
  )
}
