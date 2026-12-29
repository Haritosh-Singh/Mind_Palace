import type { PhysicalKey } from '../types.ts'

// Measurements in standard key units. Each cluster has its own origin.
export const keys: PhysicalKey[] = []
let section = 'Function row'
function place(code: string, label: string, x: number, y: number, width = 1, height = 1, name = label) {
  keys.push({ code, label, name, section, x, y, width, height })
}

type Entry = string | [string, string, number?, string?]
function row(group: string, y: number, entries: Entry[], x = 0) {
  section = group
  for (const item of entries) {
    const [code, label, width = 1, name] = typeof item === 'string' ? ([item, item] as const) : item
    place(code, label, x, y, width, 1, name)
    x += width
  }
}

function letters(text: string): Entry[] {
  return [...text].map((c) => ['Key' + c, c])
}

place('Escape', 'Esc', 0, 0)
for (let i = 0; i < 12; i++) {
  place('F' + (i + 1), 'F' + (i + 1), 2 + i + Math.floor(i / 4) * 0.5, 0)
}
const nav = 15.38
const pad = nav + 3.38
export const units = pad + 4
row(
  section,
  0,
  [
    ['PrintScreen', 'PrtSc', 1, 'Print Screen'],
    ['ScrollLock', 'Scroll\nLock', 1, 'Scroll Lock'],
    'Pause',
  ],
  nav,
)

const top = 1.35
row('Number row', top, [
  ['Backquote', '`'],
  ...[...'1234567890'].map<Entry>((n) => ['Digit' + n, n]),
  ['Minus', '-'],
  ['Equal', '='],
  ['Backspace', 'Backspace', 2],
])
row('QWERTY row', top + 1, [
  ['Tab', 'Tab', 1.5],
  ...letters('QWERTYUIOP'),
  ['BracketLeft', '['],
  ['BracketRight', ']'],
  ['Backslash', '\\', 1.5],
])
row('Home row', top + 2, [
  ['CapsLock', 'Caps Lock', 1.75],
  ...letters('ASDFGHJKL'),
  ['Semicolon', ';'],
  ['Quote', "'"],
  ['Enter', 'Enter', 2.25],
])
row('Bottom row', top + 3, [
  ['ShiftLeft', 'Shift', 2.25, 'Left Shift'],
  ...letters('ZXCVBNM'),
  ['Comma', ','],
  ['Period', '.'],
  ['Slash', '/'],
  ['ShiftRight', 'Shift', 2.75, 'Right Shift'],
])
row('Modifier row', top + 4, [
  ['ControlLeft', 'Ctrl', 1.25, 'Left Ctrl'],
  ['MetaLeft', 'Win', 1.25, 'Left Windows'],
  ['AltLeft', 'Alt', 1.25, 'Left Alt'],
  ['Space', 'Space', 6.25],
  ['AltRight', 'Alt', 1.25, 'Right Alt'],
  ['MetaRight', 'Win', 1.25, 'Right Windows'],
  ['ContextMenu', 'Menu', 1.25, 'Context menu'],
  ['ControlRight', 'Ctrl', 1.25, 'Right Ctrl'],
])
row('Navigation', top, [['Insert', 'Ins'], 'Home', ['PageUp', 'PgUp', 1, 'Page Up']], nav)
row(section, top + 1, [['Delete', 'Del'], 'End', ['PageDown', 'PgDn', 1, 'Page Down']], nav)
row('Arrow keys', top + 3, [['ArrowUp', '↑', 1, 'Up arrow']], nav + 1)
row(
  section,
  top + 4,
  [
    ['ArrowLeft', '←', 1, 'Left arrow'],
    ['ArrowDown', '↓', 1, 'Down arrow'],
    ['ArrowRight', '→', 1, 'Right arrow'],
  ],
  nav,
)
row(
  'Numeric keypad',
  top,
  [
    ['NumLock', 'Num\nLock', 1, 'Num Lock'],
    ['NumpadDivide', '/', 1, 'Numpad ÷'],
    ['NumpadMultiply', '*', 1, 'Numpad ×'],
    ['NumpadSubtract', '−', 1, 'Numpad −'],
  ],
  pad,
)
for (let r = 0; r < 3; r++) {
  for (let i = 0; i < 3; i++) {
    const digit = String(7 - 3 * r + i)
    place('Numpad' + digit, digit, pad + i, top + r + 1, 1, 1, 'Numpad ' + digit)
  }
  if (r === 0) place('NumpadAdd', '+', pad + 3, top + 1, 1, 2, 'Numpad +')
  if (r === 2) place('NumpadEnter', 'Enter', pad + 3, top + 3, 1, 2, 'Numpad Enter')
}
place('Numpad0', '0', pad, top + 4, 2, 1, 'Numpad 0')
place('NumpadDecimal', '.', pad + 2, top + 4, 1, 1, 'Numpad decimal')

export const keyLayout = keys.map((key) => ({ ...key, id: key.code, row: Math.floor(key.y) }))
export const keyByCode = new Map(keys.map((k) => [k.code, k]))
export function keyName(code: string) {
  return keyByCode.get(code)?.name ?? code
}

export function placement(k: PhysicalKey) {
  return {
    gridColumn: `${Math.round(k.x * 8) + 1} / span ${k.width * 8}`,
    gridRow: `${k.y ? Math.floor(k.y) + 2 : 1} / span ${k.height}`,
  }
}

const shortLabels: Record<string, string> = {
  ScrollLock: 'ScrLk',
  NumLock: 'Num',
  CapsLock: 'Caps',
  NumpadEnter: 'Ent',
}

export function keyLabel(key: PhysicalKey) {
  return shortLabels[key.code] ?? key.label
}
