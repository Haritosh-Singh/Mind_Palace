import { useRef, useState, type ReactNode } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowUpRight, BookOpen, Brain, Check, ChevronDown, Image, Lightbulb, MapPin, Route, TimerReset } from 'lucide-react'
import { methodOfLoci as method } from '../../data/methodOfLoci'
import dashboardDesktop from '../../assets/dashboard.webp'
import dashboardMobile from '../../assets/dashboard-mobile.webp'
import { Formula } from './KeyVisuals'
import { concepts } from './demo'
import './sections.css'

export function Reveal({ children, index = 0 }: { children: ReactNode; index?: number }) {
  return (
    <motion.div className="kp-reveal" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px 50px' }} transition={{ duration: .43, delay: index * .08 }}>
      {children}
    </motion.div>
  )
}

export function HowItWorks() {
  const [code, choose] = useState('KeyQ')
  const [show, flip] = useState(false)
  const key = code.slice(-1)
  const title = concepts.get(code)!.title
  return (
    <section id="how-it-works" className="kp-section" aria-labelledby="steps-title">
      <div className="kp-wrap">
        <h2 id="steps-title">How it works</h2>
        <div className="kp-steps">
          <Reveal>
            <div className="kp-example kp-pick" role="group" aria-label="Try a letter">
              {['Q', 'W', 'E', 'R', 'A', 'S', 'D'].map(letter =>
                <button key={letter} aria-pressed={key === letter} onClick={() => {
                  choose('Key' + letter)
                  flip(false)
                }}>{letter}</button>
              )}
            </div>
            <h3><span>01</span>Pick a key</h3>
            <p>Choose a letter above. Find it on your own keyboard and notice which keys surround it.</p>
          </Reveal>
          <Reveal index={1}>
            <div className="kp-example" aria-live="polite">
              <div className="kp-saved" key={code}><small><Check size={15} />{title}</small><Formula code={code} /></div>
            </div>
            <h3><span>02</span>Store a concept</h3>
            <p>Pair {key} with a formula. Add a sketch or a note in your own words to make it easier to picture.</p>
          </Reveal>
          <Reveal index={2}>
            <div className="kp-example">
              <button className="kp-recall" onClick={() => flip(!show)} aria-pressed={show}>
                {show ? <Formula code={code} /> : <span><kbd>{key}</kbd><i /><Brain size={38} /></span>}
                <small>{show ? 'Hide answer' : 'Check your recall'}</small>
              </button>
            </div>
            <h3><span>03</span>Recall it in the exam</h3>
            <p>Look at {key} and try to recall the formula before checking your answer. Practise until the key alone is enough.</p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

const principles = [
  ...method.cards,
  { title: 'Active recall', icon: 'recall', text: 'Look at a key and say the idea from memory. Then open its room and check what you missed.' },
] as const
const icons = { place: MapPin, image: Image, path: Route, thought: Lightbulb, recall: Brain }

function MemoryNetwork({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 90%', 'center 45%'] })
  const points = [[86, 146], [212, 82], [320, 223], [447, 131]]
  return (
    <figure ref={ref} className="kp-illustration" aria-label={method.path}>
      <svg viewBox="0 0 528 330" fill="none" aria-hidden>
        {[78, 123, 160].map(r => <circle cx="265" cy="164" r={r} stroke="#ffffff19" strokeDasharray="3 5" key={r} />)}
        <g stroke="#ffffff27">
          <path d="M48 63L86 146 161 238 264 301 411 267 447 131 380 40 212 82 144 28 48 63 212 82 161 238 320 223 380 40 411 267 320 223 264 301 212 82 86 146 320 223 447 131 212 82" />
          <path d="M161 238L103 277 86 146 28 187 103 277M380 40L478 68 447 131 502 221 411 267" />
        </g>
        {[[48,63],[161,238],[264,301],[411,267],[380,40],[144,28],[103,277],[28,187],[478,68],[502,221]].map(([x,y]) =>
          <circle key={x} cx={x} cy={y} r="4" fill="#797980" />)}
        <motion.path d="M86 146L212 82 320 223 447 131" stroke="var(--signal)" strokeWidth="2"
          style={paused ? undefined : { pathLength: scrollYProgress }} />
        {points.map(([x, y], i) =>
          <motion.g key={x} initial={{ opacity: .45 }} whileInView={{ opacity: 1 }}
            transition={{ delay: paused ? 0 : i * .2 }} viewport={{ once: true }}>
            <circle cx={x} cy={y} r="47" fill="#ff203608" stroke="#fd304434" />
            <rect x={x - 27} y={y - 27} width="54" height="54" rx="11" fill={i ? '#1d1519' : '#df1733'} stroke="#ff5065" />
            <text x={x} y={y + 8} fill="white" fontSize="24" fontFamily="var(--kp-mono)" textAnchor="middle">{'QWER'[i]}</text>
          </motion.g>)}
      </svg>
    </figure>
  )
}

export function MethodOfLoci({ paused }: { paused: boolean }) {
  return (
    <section id="science" className="kp-science kp-section" aria-labelledby="science-title">
      <div className="kp-wrap">
        <div className="kp-science-grid">
          <div>
            <div className="kp-label">{method.label}</div>
            <h2 id="science-title">{method.headline}</h2>
            <Reveal><p>{method.intro}</p></Reveal>
            <MemoryNetwork paused={paused} />
          </div>
          <div>
            {principles.map(({ title, text, icon }, i) => {
              const Icon = icons[icon]
              return (
                <Reveal key={title} index={i}>
                  <details open={i === 0}>
                    <summary><Icon size={21} aria-hidden />{title}<ChevronDown size={18} aria-hidden /></summary>
                    <p>{text}</p>
                  </details>
                </Reveal>
              )
            })}
          </div>
        </div>
        <aside className="kp-research">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <strong className="flex items-center gap-2"><BookOpen size={17} aria-hidden />{method.research}</strong>
            {method.references.map(({ authors, journal, url }) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">
                {authors}, <cite>{journal}</cite> <ArrowUpRight className="inline" size={14} aria-hidden />
              </a>
            ))}
          </div>
          <p>{method.note}</p>
        </aside>
      </div>
    </section>
  )
}

// Vite resolves an imported image to a URL, Next exports static image metadata.
function assetUrl(image: string | { src: string }) {
  return typeof image === 'string' ? image : image.src
}

export function DashboardShowcase({ dashboard, paused }: { dashboard: string; paused: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 90%', 'center 50%'] })
  const scale = useTransform(scrollYProgress, [0, 1], [.91, 1])
  const rotateX = useTransform(scrollYProgress, [0, 1], [9, 0])
  return (
    <section ref={ref} className="kp-showcase kp-section" aria-labelledby="dashboard-title">
      <div className="kp-wrap">
        <div className="kp-label">Dashboard</div>
        <h2 id="dashboard-title">Plan your next review.</h2>
        <p>See which keys are due, then practise recalling them from memory.</p>
        <motion.figure className="kp-frame" style={paused ? {} : { scale, rotateX }}>
          <div className="kp-chrome"><i/><i/><i/><span>KeyPalace / Dashboard</span></div>
          <picture>
            <source media="(max-width: 639px)" srcSet={assetUrl(dashboardMobile)} />
            <img loading="lazy" decoding="async" src={assetUrl(dashboardDesktop)} width={1376} height={964}
              alt="KeyPalace dashboard with the starter Mathematics palace, 18 keys filled and three practice modes." />
          </picture>
          <figcaption>
            <Reveal><span className="kp-toast"><TimerReset size={18} />18 keys due today</span></Reveal>
            <Reveal index={2}><span className="kp-toast"><Brain size={18} />Recall practice</span></Reveal>
          </figcaption>
        </motion.figure>
        <a className="kp-btn" href={dashboard}>Open dashboard <ArrowUpRight size={17} aria-hidden /></a>
      </div>
    </section>
  )
}
