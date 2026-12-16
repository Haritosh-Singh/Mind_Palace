import path from 'node:path'
export default {
  output: 'export',
  devIndicators: false,
  turbopack: { root: path.resolve(import.meta.dirname, '..') },
}
