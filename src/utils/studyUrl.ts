export function study(path: string) {
  const page = path.replace(/^\//, '')
  return '/study/index.html' + (page ? `?page=${encodeURIComponent(page)}` : '')
}
