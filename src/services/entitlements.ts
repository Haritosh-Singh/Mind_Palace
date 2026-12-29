export const premiumFeatures = {
  quiz: 'Quiz Mode',
  reviews: 'Spaced Repetition',
  walkthrough: 'Walkthrough',
}
export type Access = {
  plan: 'free' | 'premium'
  rooms: number
  limit: number | null
  nextAI: number | null
  generating: boolean
  salesOpen: boolean
  price: number
  standardPrice: number
}
export const isPremium = (access: Access) => access.plan === 'premium'
export const hasFeatureAccess = (access: Access, feature: string) =>
  !Object.hasOwn(premiumFeatures, feature) || isPremium(access)
export const remainingRooms = (access: Access) =>
  access.limit === null ? Infinity : Math.max(0, access.limit - access.rooms)
export const canCreateRoom = (access: Access, count = 1) => count <= remainingRooms(access)
export const canUseAI = (access: Access, now: number) =>
  !access.generating && (!access.nextAI || access.nextAI <= now)
export const rupees = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN')
