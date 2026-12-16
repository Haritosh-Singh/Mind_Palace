import { motion } from 'framer-motion'
import {
  ArrowRight, ArrowUpRight, BookOpen, Brain, BrainCircuit, ChartNoAxesColumn,
  DoorOpen, Image, Keyboard, Lightbulb, MapPin, Monitor, Printer, Route,
  TimerReset, type LucideIcon,
} from 'lucide-react'
import { methodOfLoci as method } from '../../data/methodOfLoci'
import { FlatKeyboard } from './Keyboard3D'

const steps = [
  {
    title: 'Pick a key',
    text: 'Choose a key on the same 104-key layout you’ll see in a computer-based exam.',
    visual: <><kbd>Tab</kbd><kbd className="kp-hot">Q</kbd><kbd>W</kbd></>,
  },
  {
    title: 'Store a concept',
    text: 'Give Q the quadratic formula. Add a note or an image that makes the connection stick.',
    visual: <div className="kp-equation"><span>x =</span><span><span>−b ± √(b² − 4ac)</span><span>2a</span></span></div>,
  },
  {
    title: 'Recall it in the exam',
    text: 'When you draw a blank, glance at Q and use that familiar spot to recall the formula.',
    visual: <><kbd className="kp-hot">Q</kbd><ArrowRight size={27} /><Brain size={47} /></>,
  },
]

const icons = { place: MapPin, image: Image, path: Route, thought: Lightbulb }
const features = [
  { icon: Keyboard, title: 'Interactive keyboard', text: 'Explore all 104 keys, from the function row to the number pad.' },
  { icon: DoorOpen, title: 'Key rooms', text: 'Keep a formula, a diagram and your own explanation together on one key.' },
  { icon: TimerReset, title: 'Quizzes and spaced repetition', text: 'Test yourself from memory and revisit concepts when they’re due.' },
  { icon: ChartNoAxesColumn, title: 'Progress heatmap', text: 'Spot the keys you know well and the ones that need another pass.' },
  { icon: Monitor, title: 'Physical keyboard sync', text: 'Press a key on your keyboard to open its matching room in the trainer.' },
  { icon: Printer, title: 'Printable cheat sheet', text: 'Print a compact guide to your key associations for offline revision.' },
]

function reveal(i = 0) {
  return {
    className: 'kp-reveal',
    initial: { opacity: 0, y: 14 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '0px 0px 60px 0px' },
    transition: { duration: 0.42, delay: i * 0.09 },
  }
}

function Card({ icon: Icon, title, text, index }: { icon: LucideIcon; title: string; text: string; index: number }) {
  return (
    <motion.div {...reveal(index)}>
      <article className="kp-card">
        <Icon size={26} aria-hidden />
        <h3>{title}</h3>
        <p>{text}</p>
      </article>
    </motion.div>
  )
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="kp-section" aria-labelledby="steps-title">
      <div className="kp-wrap">
        <motion.h2 id="steps-title" {...reveal()}>How it works</motion.h2>
        <ol className="kp-grid grid md:grid-cols-3 gap-5">
          {steps.map(({ title, text, visual }, index) => (
            <motion.li key={title} {...reveal(index)}>
              <div className="kp-card kp-step">
                <div className="kp-example flex items-center justify-center gap-3" aria-hidden>{visual}</div>
                <h3><span className="font-mono">0{index + 1}</span>{title}</h3>
                <p>{text}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function MethodOfLoci() {
  return (
    <section id="science" className="kp-section" aria-labelledby="science-title">
      <div className="kp-wrap">
        <motion.div {...reveal()}>
          <div className="kp-split grid items-center gap-10 lg:grid-cols-2">
            <div>
              <div className="kp-label flex items-center gap-2"><BrainCircuit size={18} aria-hidden />{method.label}</div>
              <h2 id="science-title">{method.headline}</h2>
              <p>{method.intro}</p>
            </div>
            <figure aria-label={method.path}><FlatKeyboard sequence /></figure>
          </div>
        </motion.div>
        <div className="kp-grid grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {method.cards.map(({ icon, title, text }, i) => (
            <Card key={title} icon={icons[icon]} title={title} text={text} index={i} />
          ))}
        </div>
        <aside className="kp-research">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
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

export function Features() {
  return (
    <section id="features" className="kp-section" aria-labelledby="features-title">
      <div className="kp-wrap">
        <motion.h2 {...reveal()} id="features-title">Features</motion.h2>
        <div className="kp-grid grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => <Card key={feature.title} {...feature} index={i % 3} />)}
        </div>
      </div>
    </section>
  )
}

export function HeatmapPreview() {
  return (
    <section id="heatmap" className="kp-section" aria-labelledby="heatmap-title">
      <div className="kp-wrap">
        <motion.div {...reveal()}>
          <div className="kp-split grid items-center gap-10 lg:grid-cols-[2fr_3fr]">
            <div>
              <div className="kp-label">Progress heatmap</div>
              <h2 id="heatmap-title">See what sticks.</h2>
              <p>In this example, dark keys are still empty, red keys need practice and white keys are familiar. Pick a red key for your next review.</p>
            </div>
            <figure>
              <FlatKeyboard />
              <figcaption className="kp-legend flex items-center justify-center gap-2">
                Empty <span aria-hidden /> Mastered
              </figcaption>
            </figure>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
