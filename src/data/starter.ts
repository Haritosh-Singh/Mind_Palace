import { newId } from '../utils/id'
import subjects from './sampleSubjects.json'
import type { Content, Palace, Mastery } from '../types'
import { keyByCode } from './keyLayout'

export function blankRoom(subject: string): Content {
  return {
    subject,
    title: '',
    formula: '',
    explanation: '',
    mnemonic: '',
    shortNote: '',
    tags: [],
    image: '',
    difficulty: 'Medium',
    mastery: 'Learning',
  }
}

type Lesson = [string, string, string, string, Content['difficulty'], string]
const maths: Lesson[] = [
  [
    'KeyQ',
    'Quadratic formula',
    'x = (−b ± √(b² − 4ac)) / (2a)',
    'Find the roots of ax² + bx + c = 0, where a ≠ 0.',
    'Medium',
    'Q for quadratic. Start with negative b.',
  ],
  [
    'KeyE',
    'Euler’s identity',
    'e^(iπ) + 1 = 0',
    'Set θ = π in e^(iθ) = cos θ + i sin θ.',
    'Hard',
    'E connects Euler to the exponential.',
  ],
  [
    'KeyP',
    'Probability of a union',
    'P(A ∪ B) = P(A) + P(B) − P(A ∩ B)',
    'The intersection is counted twice in the sum.',
    'Medium',
    'Picture two overlapping circles on P.',
  ],
  [
    'KeyA',
    'Area of a circle',
    'A = πr²',
    'Use the radius, half the diameter.',
    'Easy',
    'A round area surrounds A.',
  ],
  [
    'KeyS',
    'Sine addition',
    'sin(x + y) = sin x cos y + cos x sin y',
    'Sine keeps the sign between the angles.',
    'Hard',
    'Sine starts the sum and ends it.',
  ],
  [
    'KeyD',
    'Derivative power rule',
    'd(xⁿ)/dx = nxⁿ⁻¹',
    'For positive integer n, bring the exponent down and subtract one.',
    'Medium',
    'D for down. Drop the power in front.',
  ],
  [
    'KeyL',
    'Logarithm product rule',
    'logₐ(xy) = logₐ x + logₐ y',
    'For x, y, a > 0 and a ≠ 1.',
    'Easy',
    'Logs turn products into sums.',
  ],
  [
    'KeyC',
    'Combinations',
    'ⁿCᵣ = n! / (r! (n − r)!)',
    'Choose r items from n distinct items without regard to order.',
    'Medium',
    'C for choose.',
  ],
  [
    'KeyB',
    'Binomial theorem',
    '(x + y)ⁿ = Σ (ⁿCᵣ) xⁿ⁻ʳ yʳ',
    'Sum over r from 0 to n, for nonnegative integer n.',
    'Hard',
    'Balance the powers so they always add to n.',
  ],
  [
    'KeyM',
    'Midpoint formula',
    'M = ((x₁ + x₂)/2, (y₁ + y₂)/2)',
    'Average each pair of coordinates separately.',
    'Easy',
    'M for middle and mean.',
  ],
  [
    'KeyT',
    'Tangent ratio',
    'tan θ = sin θ / cos θ',
    'Defined when cos θ ≠ 0.',
    'Easy',
    'Tangent puts sine on top.',
  ],
  [
    'KeyI',
    'Integral of a power',
    '∫ xⁿ dx = xⁿ⁺¹ / (n + 1) + C',
    'For x > 0 and n ≠ −1. Remember the constant of integration.',
    'Hard',
    'Increase the exponent, then divide by it.',
  ],
  [
    'Digit2',
    'Square of a sum',
    '(a + b)² = a² + 2ab + b²',
    'The cross term occurs twice.',
    'Easy',
    'Two copies of ab.',
  ],
  [
    'Digit3',
    'Difference of cubes',
    'a³ − b³ = (a − b)(a² + ab + b²)',
    'The quadratic factor has all positive signs.',
    'Medium',
    'Think of a cube on the 3 key.',
  ],
  [
    'Digit7',
    'Geometric progression',
    'Sₙ = a(1 − rⁿ) / (1 − r)',
    'The first term is a and the common ratio r ≠ 1.',
    'Hard',
    'Imagine seven steps growing by a fixed ratio.',
  ],
  [
    'Numpad1',
    'Pythagorean identity',
    'sin² θ + cos² θ = 1',
    'Apply the Pythagorean theorem to the unit circle.',
    'Easy',
    'The unit circle has radius one.',
  ],
  [
    'NumpadAdd',
    'Arithmetic series',
    'Sₙ = n(a₁ + aₙ) / 2',
    'Multiply the number of terms by the average of the first and last.',
    'Medium',
    'Plus pairs the ends.',
  ],
  [
    'Numpad0',
    'Zeroth power',
    'a⁰ = 1, for a ≠ 0',
    'Divide a nonzero number by itself.',
    'Easy',
    'Zero steps of multiplication leave one.',
  ],
]
const physics: Lesson[] = [
  [
    'KeyF',
    'Newton’s second law',
    'ΣF = ma',
    'The net force equals mass times acceleration for constant mass.',
    'Easy',
    'F for force.',
  ],
  [
    'KeyV',
    'Ohm’s law',
    'V = IR',
    'Potential difference across an ohmic conductor at constant temperature.',
    'Easy',
    'V for voltage.',
  ],
  [
    'KeyK',
    'Kinetic energy',
    'K = ½mv²',
    'Classical translational kinetic energy.',
    'Medium',
    'K for kinetic.',
  ],
]

function conceptRecord([code, title, concept, shortNote, difficulty, mnemonic]: Lesson) {
  const status: Mastery =
    difficulty === 'Hard' ? 'Needs practice' : difficulty === 'Easy' ? 'Mastered' : 'Learning'
  return {
    code,
    label: keyByCode.get(code)!.label,
    title,
    concept,
    mnemonic,
    status,
    shortNote,
    difficulty,
  }
}

export const mathematics = maths.map(conceptRecord)

export function starterPalaces(): Palace[] {
  const now = Date.now()
  return subjects.map((subject) => {
    const palace: Palace = {
      id: newId(),
      subject,
      name: subject,
      description: '',
      rooms: {},
      createdAt: now,
      updatedAt: now,
    }
    const lessons =
      subject === 'Mathematics'
        ? mathematics
        : subject === 'Physics'
          ? physics.map(conceptRecord)
          : []
    for (const { code, title, concept, shortNote, difficulty, mnemonic, status } of lessons) {
      palace.rooms[code] = {
        ...blankRoom(subject),
        code,
        title,
        formula: concept,
        shortNote,
        difficulty,
        mnemonic,
        mastery: subject === 'Mathematics' ? status : 'Learning',
        id: newId(),
        createdAt: now,
        updatedAt: now,
        history: [],
      }
    }
    return palace
  })
}
