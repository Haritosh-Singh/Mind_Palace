export interface PhysicalKey {
  code: string
  label: string
  name: string
  section: string
  x: number
  y: number
  width: number
  height: number
}

export const levels = ['Mastered', 'Learning', 'Needs practice'] as const
export const difficulties = ['Easy', 'Medium', 'Hard'] as const
export const ratings = ['Forgot', 'Difficult', 'Remembered'] as const
export type Mastery = (typeof levels)[number]
export type Rating = (typeof ratings)[number]

export interface Review {
  result: Rating
  reviewedAt: number
  nextReviewAt: number
  interval: number
  repetitions: number
}

export interface Content {
  title: string
  subject: string
  formula: string
  explanation: string
  shortNote: string
  mnemonic: string
  image: string
  tags: string[]
  difficulty: (typeof difficulties)[number]
  mastery: Mastery
}

export interface Room extends Content {
  id: string
  code: string
  createdAt: number
  updatedAt: number
  history: Review[]
}

export interface PalaceInfo {
  name: string
  subject: string
  description: string
}

export interface Palace extends PalaceInfo {
  id: string
  createdAt: number
  updatedAt: number
  rooms: Record<string, Room>
}

export interface Workspace {
  palaces: Palace[]
  palace: Palace
}
