'use client'

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Castle, Menu, Mouse, X } from 'lucide-react'
import { motion, MotionConfig } from 'framer-motion'
import { Keyboard3D } from '../components/landing/Keyboard3D'
import { DashboardShowcase, HowItWorks, MethodOfLoci } from '../components/landing/Sections'
import { ScrollStory } from '../components/landing/ScrollStory'
import { Features, HeatmapPreview } from '../components/landing/Features'
import { useMedia } from '../components/landing/demo'
import { study } from '../utils/studyUrl'
import '../components/landing/fonts.css'
import '../components/landing/landing.css'

function Brand() {
  return (
    <a href="#top" className="kp-brand inline-flex items-center gap-2.5" aria-label="KeyPalace home">
      <span><Castle size={22} aria-hidden /></span>KeyPalace
    </a>
  )
}

const links = [
  ['how-it-works', 'How it works'], ['science', 'The science'],
  ['features', 'Features'], ['heatmap', 'Heatmap'],
]

function Header({ dashboard }: { dashboard: string }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const [floating, setFloating] = useState(false)
  useEffect(() => {
    const sections = links.map(([id]) => document.getElementById(id)!)
    function sync() {
      setFloating(window.scrollY > 28)
      const current = sections.find(section => {
        const box = section.getBoundingClientRect()
        return box.top <= innerHeight * .4 && box.bottom > innerHeight * .4
      })
      setActive(current?.id ?? '')
    }
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])
  return (
    <header className="kp-header" data-float={floating || open}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
      onKeyDown={e => {
        if (open && e.key === 'Escape') {
          setOpen(false)
          document.getElementById('kp-toggle')?.focus()
        }
      }}>
      <div className="kp-header-inner flex items-center justify-between">
        <Brand />
        <div className="kp-nav-actions flex items-center">
          <a href={dashboard} className="kp-btn kp-open">Open dashboard <ArrowUpRight size={16} aria-hidden /></a>
          <button type="button" aria-controls="kp-menu" aria-label="Toggle navigation" id="kp-toggle"
            aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav aria-label="Page sections" id="kp-menu" data-open={open} onClick={() => setOpen(false)}>
          {links.map(([id, title]) => <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined}>{title}</a>)}
        </nav>
      </div>
    </header>
  )
}

function Start({ href, paused }: { href: string; paused: boolean }) {
  return (
    <motion.a className="kp-btn kp-primary" href={href} whileHover={paused ? {} : { scale: 1.035 }}
      whileTap={paused ? {} : { scale: .98 }} transition={{ type: 'spring', stiffness: 300, damping: 17 }}>
      Start building your palace <ArrowRight size={18} aria-hidden />
    </motion.a>
  )
}

function Headline() {
  let delay = 0
  return (
    <h1 id="hero-title">
      {['Turn your', 'keyboard into a', 'memory palace.'].map(line =>
        <span className="kp-line" key={line}>
          {line.split(' ').map(word =>
            <span key={word} style={{ animationDelay: (delay++ * 55) + 'ms' } as CSSProperties}>{word} </span>
          )}
        </span>
      )}
    </h1>
  )
}

const motionKey = 'keypalace-landing-motion'
function subscribeMotion(notify: () => void) {
  window.addEventListener('storage', notify)
  return () => window.removeEventListener('storage', notify)
}

function savedMotion() {
  try {
    const value = localStorage.getItem(motionKey)
    return value === 'on' || value === 'off' ? value : null
  } catch {
    return null
  }
}

export default function Home({ dashboard = '/dashboard' }: { dashboard?: string }) {
  const reduced = useMedia('(prefers-reduced-motion: reduce)')
  const saved = useSyncExternalStore(subscribeMotion, savedMotion, () => null)
  const [choice, setChoice] = useState<'on' | 'off' | null>(null)
  const motion = choice ?? saved
  const still = motion ? motion === 'off' : reduced
  function toggleMotion() {
    const next = still ? 'on' : 'off'
    setChoice(next)
    try {
      localStorage.setItem(motionKey, next)
    } catch {
      // The switch still works in this tab when storage is unavailable.
    }
  }
  useEffect(() => {
    if (dashboard !== '/dashboard') return
    function followBookmark() {
      if (location.hash === '#/') location.replace('/dashboard')
      if (/^#\/(trainer|palaces|recall|reviews|walkthrough|quiz|settings|progress)$/.test(location.hash)) {
        location.replace(study(location.hash.slice(2)))
      }
    }
    followBookmark()
    window.addEventListener('hashchange', followBookmark)
    return () => window.removeEventListener('hashchange', followBookmark)
  }, [dashboard])

  return (
    <MotionConfig reducedMotion={still ? 'always' : motion === 'on' ? 'never' : 'user'}>
      <div className="kp" id="top" data-paused={still} data-motion={motion}>
        <Header dashboard={dashboard} />
        <main>
          <section className="kp-hero" aria-labelledby="hero-title">
            <div className="kp-hero-inner kp-wrap">
              <div className="kp-copy">
                <div className="kp-label"><i />The method of loci</div>
                <Headline />
                <p>Map formulas and ideas to the 104 keys on your keyboard. In the exam, let each key bring a concept back to mind.</p>
                <div className="kp-actions flex flex-wrap gap-3">
                  <Start href={dashboard} paused={still} />
                  <a className="kp-btn" href="#demo" onClick={still ? toggleMotion : undefined}>
                    {still ? 'Play animated demo' : 'See the demo'} <ArrowDown size={16} aria-hidden />
                  </a>
                </div>
              </div>
              <Keyboard3D paused={still} onPause={toggleMotion} />
            </div>
            <a href="#demo" className="kp-explore"><Mouse size={17} aria-hidden />Scroll to explore</a>
          </section>
          <ScrollStory paused={still} />
          <HowItWorks />
          <MethodOfLoci paused={still} />
          <Features />
          <DashboardShowcase dashboard={dashboard} paused={still} />
          <HeatmapPreview />
          <section className="kp-close kp-section" aria-labelledby="closing-title">
            <div className="kp-last-cap" aria-hidden><kbd className="kp-float">Q</kbd></div>
            <h2 id="closing-title">Start with one key.</h2>
            <Start href={dashboard} paused={still} />
          </section>
        </main>
        <footer className="kp-end kp-wrap flex items-center justify-between">
          <Brand />{dashboard === '/dashboard' && <a href="/pricing">Pricing</a>}<a href="#top">Back to top <ArrowUp size={15} aria-hidden /></a>
        </footer>
      </div>
    </MotionConfig>
  )
}
