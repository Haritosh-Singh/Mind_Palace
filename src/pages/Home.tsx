'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Castle, Menu, X } from 'lucide-react'
import { MotionConfig } from 'framer-motion'
import { Keyboard3D } from '../components/landing/Keyboard3D'
import { Features, HeatmapPreview, HowItWorks, MethodOfLoci } from '../components/landing/Sections'
import { study } from '../utils/studyUrl'
import '@fontsource-variable/jetbrains-mono'
import '../components/landing/landing.css'

function Brand() {
  return (
    <a href="#top" className="kp-brand inline-flex items-center gap-2.5" aria-label="KeyPalace home">
      <span><Castle size={23} aria-hidden /></span>KeyPalace
    </a>
  )
}

function Header({ dashboard }: { dashboard: string }) {
  const [open, setOpen] = useState(false)
  return (
    <header className="kp-header" onKeyDown={e => {
      if (open && e.key === 'Escape') {
        setOpen(false)
        document.getElementById('kp-toggle')?.focus()
      }
    }}>
      <div className="kp-wrap flex items-center justify-between">
        <Brand />
        <nav aria-label="Page sections" id="kp-menu" data-open={open} onClick={() => setOpen(false)}>
          <a href="#how-it-works">How it works</a>
          <a href="#science">The science</a>
          <a href="#features">Features</a>
          <a href="#heatmap">Heatmap</a>
        </nav>
        <div className="flex items-center gap-3">
          <a href={dashboard} className="kp-btn kp-open">Open dashboard <ArrowUpRight size={17} aria-hidden /></a>
          <button type="button" aria-controls="kp-menu" aria-label="Toggle navigation" id="kp-toggle" aria-expanded={open} className="md:hidden" onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}

function Start({ href }: { href: string }) {
  return <a className="kp-btn kp-primary" href={href}>Start Building Your Palace <ArrowRight size={18} aria-hidden /></a>
}

export default function Home({ dashboard = '/dashboard' }: { dashboard?: string }) {
  const [paused, setPaused] = useState(false)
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
    <MotionConfig reducedMotion="user">
      <div className="kp font-sans" id="top" data-paused={paused}>
        <Header dashboard={dashboard} />
        <main>
          <section className="kp-hero kp-wrap" aria-labelledby="hero-title">
            <div className="kp-copy">
              <h1 id="hero-title">Turn your<br />keyboard into a<br /><em>memory palace.</em></h1>
              <p>Map formulas and concepts to the 104 keys on your exam keyboard. When you draw a blank, a glance at a key can bring it back.</p>
              <div className="kp-actions flex flex-wrap gap-3">
                <Start href={dashboard} />
                <a className="kp-btn" href="#how-it-works">How it works <ArrowDown size={17} aria-hidden /></a>
              </div>
            </div>
            <Keyboard3D paused={paused} onPause={() => setPaused(!paused)} />
          </section>
          <HowItWorks />
          <MethodOfLoci />
          <Features />
          <HeatmapPreview />
        </main>
        <footer className="kp-section text-center">
          <div className="kp-wrap">
            <h2>Start with one key.</h2>
            <Start href={dashboard} />
            <div className="kp-end flex items-center justify-between"><Brand /><a href="#top">Back to top</a></div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  )
}
