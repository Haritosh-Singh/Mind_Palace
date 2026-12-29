import { api, syncWorkspace, useAccount, upgrade } from '../services/account'
import { canUseAI, remainingRooms } from '../services/entitlements'
import { saveConfig } from '../store/aiStore'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Settings2, ShieldCheck, Sparkles } from 'lucide-react'
import { AISettings } from '../components/AISettings'
import { Usage } from '../components/Usage'
import { Modal, PageTitle } from '../components/Common'
import { PalacePreview } from '../components/PalacePreview'
import { keyLayout, units } from '../data/keyLayout'
import { createGenerator, GeneratorError, placementOrder, type GeneratedRoom, type StudyInput } from '../lib/ai'
import { providers } from '../lib/ai/config'
import { contentTypes, inputSchema } from '../lib/ai/schema'
import { useAI } from '../store/aiStore'
import { difficulties } from '../types'

const steps = ['Exam', 'Material', 'Preferences', 'Preview']
const initial: StudyInput = {
  exam: '', subject: '', notes: '', weakTopics: '', timeLeft: '2 weeks',
  difficulty: 'Medium', contentType: 'Mixed', language: 'English', count: keyLayout.length,
}

function Plan({ input }: { input: StudyInput }) {
  const count = Math.min(104, Math.max(0, input.count))
  return (
    <aside className="ai-plan">
      <div className="ai-illustration">
        <div className="row">
          <span>Palace layout</span>
          <strong>{count} / 104</strong>
        </div>
        <svg viewBox={`0 0 ${units} 6.55`} aria-hidden="true">
          {placementOrder.map(({ code, x, y, width, height }, i) => (
            <g key={code} className={i < count ? 'lit' : ''}>
              <rect x={x + .08} y={y + .24} width={width - .16} height={height - .16} rx=".17" fill="#27272b" />
              <rect x={x + .08} y={y + .08} width={width - .16} height={height - .16} rx=".17" />
              {i < 26 && <text x={x + .5} y={y + .65} textAnchor="middle">{code.slice(-1)}</text>}
            </g>
          ))}
        </svg>
      </div>
      <div className="stack">
        <h3>{input.subject.trim() || 'Your study plan'}</h3>
        <dl>
          <div><dt>Exam</dt><dd>{input.exam.trim() || '—'}</dd></div>
          <div><dt>Time left</dt><dd>{input.timeLeft.trim() || '—'}</dd></div>
          <div><dt>Content</dt><dd>{input.contentType} · {input.difficulty}</dd></div>
          <div><dt>Language</dt><dd>{input.language.trim() || '—'}</dd></div>
        </dl>
        <p className="small muted">High-priority concepts go on letter keys first. You can review and rearrange every key before saving.</p>
      </div>
    </aside>
  )
}

export default function Generate() {
  const {local,account}=useAccount()
  const [step, setStep] = useState(0)
  const [input, setInput] = useState({...initial, count:account ? Math.max(1,Math.min(104,remainingRooms(account.access))) : 104})
  const [rooms, setRooms] = useState<GeneratedRoom[]>([])
  const [settings, setSettings] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const stepsRef = useRef<HTMLOListElement>(null)
  const controller = useRef<AbortController | null>(null)
  const config = useAI((s) => s.config)

  useEffect(() => () => controller.current?.abort(), [])

  function changeStep(next: number) {
    setError('')
    setStep(next)
    stepsRef.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }

  function cancel() {
    controller.current?.abort()
    controller.current = null
    setProgress('')
  }

  async function generate(code?: string) {
    setError('')
    if (account && !canUseAI(account.access,Date.now())) {
      return upgrade('Free AI generation is available once every seven days.')
    }
    if (account && !code && remainingRooms(account.access)<input.count) {
      return upgrade('Choose fewer keys or upgrade to save the whole palace.')
    }
    if (!config) return setSettings(true)
    if (!local && location.protocol !== 'https:') return setError('Use HTTPS to send an API key.')
    if (controller.current) return
    const job = new AbortController()
    controller.current = job
    try {
      const regenerate = code ? { code,rooms } : undefined
      setProgress('Generating your palace…')
      const result = local
        ? await createGenerator(config).generatePalace(input,{signal:job.signal,regenerate,onProgress:setProgress})
        : (await api<{rooms:GeneratedRoom[]}>('ai/generate','POST',{
            config,input,regenerate,requestId:crypto.randomUUID(),
          },job.signal)).rooms
      if (job.signal.aborted) return
      if (code) {
        setRooms(rooms.map((room) => room.code === code ? result[0] : room))
      } else {
        setRooms(result)
        changeStep(3)
      }
    } catch (err) {
      if (!job.signal.aborted) {
        setError(err instanceof GeneratorError || (!local && err instanceof Error) ? err.message : 'Generation failed. Please try again.')
      }
    } finally {
      if (config.apiKey) saveConfig(null)
      if (!local) {
        void syncWorkspace().catch(()=>setError('Refresh to see your current usage.'))
      }
      if (controller.current === job) {
        controller.current = null
        setProgress('')
      }
    }
  }

  function next(event: FormEvent) {
    event.preventDefault()
    if (step === 0 && (!input.exam.trim() || !input.subject.trim() || !input.timeLeft.trim())) {
      return setError('Enter your exam, subject and time left.')
    }
    if (step < 2) return changeStep(step + 1)
    if (!inputSchema.safeParse(input).success) return setError('Enter a language and choose 1 to 104 keys.')
    void generate()
  }

  const provider = config && providers[config.provider].label
  const destination = config?.provider === 'compatible' ? new URL(config.endpoint).host : provider

  return (
    <div className="ai-generator stack">
      <PageTitle title="AI Palace Generator" sub="Map exam concepts to keys and give each one a memory cue.">
        <button className="button" onClick={() => setSettings(true)}>
          <Settings2 /> {provider || 'Set up provider'}
        </button>
      </PageTitle>
      {account && <Usage />}
      <ol className="ai-steps" aria-label="Generation steps" tabIndex={-1} ref={stepsRef}>
        {steps.map((label, i) => (
          <li key={label} aria-current={i === step ? 'step' : undefined} className={i <= step ? 'reached' : ''}>
            <span>{i < step ? <Check size={16} /> : i + 1}</span>{label}
          </li>
        ))}
      </ol>

      <div className="ai-verify">
        <ShieldCheck size={18} />
        <p><strong>Verify before studying.</strong> AI can make mistakes. Check every concept against your sources.</p>
      </div>
      {step < 3 ? (
        <div className="ai-workspace">
          <form className="card stack ai-form" onSubmit={next}>
            {step === 0 && <>
              <div>
                <h2>What are you studying for?</h2>
                <p className="muted">Set the scope and pace of your revision.</p>
              </div>
              <label>Exam
                <input required maxLength={60} placeholder="e.g. JEE Main" value={input.exam}
                  onChange={(e) => setInput({ ...input, exam: e.target.value })} />
              </label>
              <label>Subject
                <input required maxLength={60} placeholder="e.g. Physics" value={input.subject}
                  onChange={(e) => setInput({ ...input, subject: e.target.value })} />
              </label>
              <label>Time left
                <input required maxLength={60} placeholder="e.g. 10 days" value={input.timeLeft}
                  onChange={(e) => setInput({ ...input, timeLeft: e.target.value })} />
              </label>
            </>}

            {step === 1 && <>
              <div>
                <h2>What should the palace cover?</h2>
                <p className="muted">Both fields are optional. Leave them blank to use the exam and subject alone.</p>
              </div>
              <label>Syllabus or notes
                <textarea rows={7} maxLength={30000} value={input.notes}
                  placeholder="Paste your syllabus, chapter list or revision notes. Leave out private information."
                  onChange={(e) => setInput({ ...input, notes: e.target.value })} />
              </label>
              <small className="ai-counter muted">{input.notes.length.toLocaleString()} / 30,000</small>
              <label>Weak topics
                <textarea maxLength={1000} value={input.weakTopics} placeholder="e.g. Rotational motion, optics"
                  onChange={(e) => setInput({ ...input, weakTopics: e.target.value })} />
              </label>
            </>}

            {step === 2 && <>
              <div>
                <h2>Choose your study preferences</h2>
                <p className="muted">Start small or fill the entire keyboard.</p>
              </div>
              <div className="form-grid">
                <label>Difficulty
                  <select value={input.difficulty} onChange={(e) => setInput({ ...input, difficulty: e.target.value as StudyInput['difficulty'] })}>
                    {difficulties.map((d) => <option key={d}>{d}</option>)}
                  </select>
                </label>
                <label>Content type
                  <select value={input.contentType} onChange={(e) => setInput({ ...input, contentType: e.target.value as StudyInput['contentType'] })}>
                    {contentTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </label>
                <label>Language
                  <input required maxLength={60} value={input.language}
                    onChange={(e) => setInput({ ...input, language: e.target.value })} />
                </label>
                <label>Number of keys
                  <input required type="number" min={1} max={104} value={input.count || ''}
                    onChange={(e) => setInput({ ...input, count: Number(e.target.value) })} />
                </label>
              </div>
              <div className="ai-note">
                <ShieldCheck size={18} />
                {config ? <p>Generation sends your study details and notes to <strong>{destination}</strong> using {config.model}. Up to 26 keys per request. Repairs and regeneration may cost extra.</p>
                  : <p>Choose a provider to generate your palace. Your study details stay here while you set it up.</p>}
              </div>
            </>}
            {error && <p role="alert">{error}</p>}
            <div className="actions row wrap">
              {step > 0 && <button type="button" className="button" onClick={() => changeStep(step - 1)}>
                <ArrowLeft /> Back
              </button>}
              <button className="primary ml-auto" type="submit">
                {step < 2 ? <>Continue <ArrowRight /></> : config ? <><Sparkles /> Generate palace</> : 'Choose provider'}
              </button>
            </div>
          </form>
          <Plan input={input} />
        </div>
      ) : (
        <PalacePreview
          input={input}
          rooms={rooms}
          setRooms={setRooms}
          destination={destination}
          regenerate={generate}
          back={() => { setRooms([]); changeStep(2) }}
          error={error}
        />
      )}

      {settings && <Modal title="AI provider settings" close={() => setSettings(false)}>
        <AISettings close={() => { setSettings(false); setError('') }} />
      </Modal>}
      {progress && <Modal title="Building your palace" close={cancel}>
        <div className="ai-loading" role="status"><LoaderCircle size={23} />{progress}</div>
        <div className="actions"><button className="button" onClick={cancel}>Cancel</button></div>
      </Modal>}
    </div>
  )
}
