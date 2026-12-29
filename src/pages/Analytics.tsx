import { Heatmap } from '../components/Heatmap/Heatmap'
import { PageTitle } from '../components/Common'
import { levels, type Workspace } from '../types'
import { accuracy, startOfDay, streak } from '../utils/review'
import '../styles/analytics.css'

interface Bar {
  name: string
  amount: number
  display?: string
  color?: string
}

function Bars({
  title,
  values,
  max,
  vertical,
}: {
  title: string
  values: Bar[]
  max?: number
  vertical?: boolean
}) {
  const scale = max ?? Math.max(1, ...values.map((v) => v.amount))
  return (
    <section className="card stack">
      <h2>{title}</h2>
      <div className={'bars' + (vertical ? ' vertical' : '')}>
        {values.map(({ name, amount, display, color }) => (
          <div className={'bar ' + (color ?? '')} key={name}>
            <span>{name}</span>
            <div>
              <i style={{ [vertical ? 'height' : 'width']: (amount * 100) / scale + '%' }} />
            </div>
            <b>{display ?? amount}</b>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Analytics({ workspace, now }: { workspace: Workspace; now: number }) {
  const rooms = workspace.palaces.flatMap((p) => Object.values(p.rooms))
  const reviews = rooms.flatMap((r) => r.history)
  const stats = {
    'Total palaces': workspace.palaces.length,
    'Filled keys': rooms.length,
    'Reviewed keys': rooms.filter((r) => r.history.length).length,
    'Mastered keys': rooms.filter((r) => r.mastery === 'Mastered').length,
    'Needs practice': rooms.filter((r) => r.mastery === 'Needs practice').length,
    'Recall accuracy': accuracy(reviews),
    'Day streak': streak(reviews, now),
    'Reviews today': reviews.filter((r) => r.reviewedAt >= startOfDay(now)).length,
  }
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = startOfDay(now, index - 6)
    const entries = reviews.filter((r) => r.reviewedAt >= day && r.reviewedAt < startOfDay(day, 1))
    const name = new Date(day).toLocaleDateString('en', { weekday: 'short' })
    return { name, entries }
  })
  const mastery = levels.map((name, i) => ({
    name,
    amount: rooms.filter((r) => r.mastery === name).length,
    color: ['green', 'yellow', 'red'][i],
  }))
  const frequency = ['Never', 'Once', '2–4 times', '5+ times'].map((name, i) => ({
    name,
    amount: rooms.filter(({ history: { length } }) => (length < 2 ? length : length < 5 ? 2 : 3) === i)
      .length,
  }))
  return (
    <>
      <PageTitle
        title="Progress & analytics"
        sub="Across all palaces. Accuracy is the share of reviews rated “Remembered”."
      />
      <div className="metrics">
        {Object.entries(stats).map(([name, value]) => (
          <div className="card stat" key={name}>
            {name}
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="charts">
        <Bars
          title="Daily reviews · last 7 days"
          vertical
          values={days.map(({ name, entries }) => ({ name, amount: entries.length }))}
        />
        <Bars
          title="Recall accuracy · last 7 days"
          vertical
          max={100}
          values={days.map(({ name, entries }) => ({
            name,
            amount: parseInt(accuracy(entries)) || 0,
            display: accuracy(entries),
            color: 'green',
          }))}
        />
        <Bars title="Mastery distribution" values={mastery} max={rooms.length || 1} />
        <Bars title="Review frequency by key" values={frequency} max={rooms.length || 1} />
      </div>
      {!reviews.length && (
        <p className="muted">After your first review, daily activity and accuracy will appear here.</p>
      )}
      <Heatmap workspace={workspace} />
    </>
  )
}
