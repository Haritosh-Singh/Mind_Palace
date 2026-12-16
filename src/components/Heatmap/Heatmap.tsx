import type { Workspace } from '../../types'
import { KeyboardCard } from '../Keyboard/KeyboardCard'
import { PalacePicker } from '../Common'

export function Heatmap({ workspace }: { workspace: Workspace }) {
  return (
    <section className="stack">
      <div className="row wrap">
        <h2>Keyboard mastery heatmap</h2>
        <PalacePicker workspace={workspace} />
      </div>
      <KeyboardCard palace={workspace.palace} title={workspace.palace.name} sync={false} />
    </section>
  )
}
