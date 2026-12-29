import { NextRequest, NextResponse } from 'next/server'
import { identity } from './server/auth'
import { studyPaths } from '../src/utils/studyUrl'

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const entry = ['/login', '/signup', '/forgot-password'].includes(pathname)
  const response =
    pathname === '/study' || pathname === '/generate' || Object.values(studyPaths).includes(pathname)
      ? NextResponse.rewrite(new URL('/study/index.html', request.url))
      : NextResponse.next()
  const user = await identity(request, (cookies) => {
    for (const cookie of cookies) response.cookies.set(cookie.name, cookie.value, cookie.options)
  })
  if (!user && !entry) return NextResponse.redirect(new URL('/login', request.url))
  if (user && entry) return NextResponse.redirect(new URL('/dashboard', request.url))
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}

export const config = {
  matcher: [
    '/dashboard',
    '/study',
    '/study/index.html',
    '/login',
    '/signup',
    '/forgot-password',
    '/my-palaces',
    '/generate',
    '/ai-palace',
    '/keyboard-trainer',
    '/quiz',
    '/walkthrough',
    '/spaced-repetition',
    '/recall',
    '/progress',
    '/settings',
    '/billing',
  ],
}
