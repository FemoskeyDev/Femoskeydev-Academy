import { next, rewrite } from '@vercel/functions'

/** The Academy has its own address on this same project. Its homepage is a separate HTML file (written by seoPages in
 *  vite.config.ts) so search engines and link previews see the Academy's title and picture, not the studio's.
 *  vercel.json rewrites can't do this: an existing file, here index.html, always wins over them. */
export const config = { matcher: '/', runtime: 'nodejs' }

export default function middleware(request: Request) {
  const { hostname } = new URL(request.url)
  return hostname.startsWith('academy.') ? rewrite(new URL('/academy-home/index.html', request.url)) : next()
}
