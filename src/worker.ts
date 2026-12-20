import { RELEASE } from './release.generated.ts'

interface AssetFetcher {
  fetch(request: Request): Promise<Response>
}

interface Env {
  ASSETS: AssetFetcher
}

const HEALTH_PATHS = new Set(['/api/health', '/api/health/', '/version.json'])

function healthPayload() {
  return {
    ok: true,
    service: RELEASE.service,
    status: 'ok',
    environment: 'production',
    release: RELEASE.sha,
    sha: RELEASE.sha,
    releaseVersion: RELEASE.version,
    version: RELEASE.version,
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (HEALTH_PATHS.has(pathname)) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method Not Allowed', {
          status: 405,
          headers: { allow: 'GET, HEAD', 'cache-control': 'no-store' },
        })
      }
      const headers = new Headers({
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer',
      })
      const body = request.method === 'HEAD' ? null : JSON.stringify(healthPayload())
      return new Response(body, { status: 200, headers })
    }
    return env.ASSETS.fetch(request)
  },
}
