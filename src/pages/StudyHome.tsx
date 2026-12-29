import { PalaceHeader, PracticeModes } from '../../dashboard/components/palace'
import { StudyLink } from '../components/Layout'
import { KeyboardCard } from '../components/Keyboard/KeyboardCard'
import type { Workspace } from '../types'
import { dueAt } from '../utils/review'

export function Home({ workspace, now }: { workspace: Workspace; now: number }) {
  const due = Object.values(workspace.palace.rooms).filter((room) => dueAt(room) <= now).length
  return (
    <>
      <PalaceHeader {...workspace} due={due} Link={StudyLink} />
      <KeyboardCard palace={workspace.palace} />
      <PracticeModes due={due} Link={StudyLink} />
    </>
  )
}
