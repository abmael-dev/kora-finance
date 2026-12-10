import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const BLOCKED_PATH_SEGMENTS = [
  '/.git',
  '/.env',
  '/.npmrc',
  '/package.json',
  '/package-lock.json',
]

const BLOCKED_EXTENSIONS = ['.pem', '.key', '.p12', '.pfx', '.crt', '.map']

function securityMiddlewarePlugin(): Plugin {
  const guardMiddleware: Connect.NextHandleFunction = (req, res, next) => {
    const rawUrl = (req as { url?: string }).url ?? '/'
    let decodedPath = rawUrl.split('?')[0].toLowerCase()
    try {
      decodedPath = decodeURIComponent(decodedPath)
    } catch {
      res.statusCode = 400
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end('Bad Request')
      return
    }

    const isTraversal = decodedPath.includes('..') || decodedPath.includes('\\')
    const isBlockedSegment = BLOCKED_PATH_SEGMENTS.some(
      (seg) => decodedPath === seg || decodedPath.startsWith(`${seg}/`) || decodedPath.includes(`${seg}.`)
    )
    const isBlockedExt = BLOCKED_EXTENSIONS.some((ext) => decodedPath.endsWith(ext))

    if (isTraversal || isBlockedSegment || isBlockedExt) {
      res.statusCode = 403
      res.setHeader('Content-Type', 'text/plain; charset=utf-8')
      res.end('Forbidden')
      return
    }

    next()
  }

  return {
    name: 'kora-security-guard',
    configureServer(server) {
      server.middlewares.use(guardMiddleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(guardMiddleware)
    },
  }
}

const COMMON_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(self), geolocation=()',
}

export default defineConfig({
  plugins: [react(), tailwindcss(), securityMiddlewarePlugin()],
  build: {
    sourcemap: false,
  },
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.pem', '*.key', '.git'],
    },
    headers: {
      ...COMMON_SECURITY_HEADERS,
      'Content-Security-Policy':
        "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self';",
    },
  },
  preview: {
    headers: {
      ...COMMON_SECURITY_HEADERS,
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self';",
    },
  },
})
