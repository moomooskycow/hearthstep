import { RELEASE } from './release.generated.ts'

interface AssetFetcher {
  fetch(request: Request): Promise<Response>
}

interface Env {
  ASSETS: AssetFetcher
}

const HEALTH_PATHS = new Set(['/api/health', '/api/health/', '/version.json'])
const DISCOVERY_LINKS = {
  openapi: '/openapi.json',
  llms: '/llms.txt',
} as const

export function healthPayload() {
  return {
    ok: true as const,
    service: RELEASE.service,
    status: 'ok' as const,
    environment: 'production' as const,
    release: RELEASE.sha,
    sha: RELEASE.sha,
    releaseVersion: RELEASE.version,
    version: RELEASE.version,
    links: DISCOVERY_LINKS,
  }
}

export function openApiSpec() {
  const semver = RELEASE.version.replace(/^v/, '')
  const securityHeaders = {
    'Cache-Control': {
      description: 'Caching policy for the response.',
      schema: { type: 'string' },
    },
    'X-Content-Type-Options': {
      description: 'Prevents MIME-type sniffing.',
      schema: { type: 'string', const: 'nosniff' },
    },
    'Referrer-Policy': {
      description: 'Controls referrer leakage.',
      schema: { type: 'string', const: 'no-referrer' },
    },
  }

  const head = (operationId: string, tag: string) => ({
    operationId,
    summary: 'Get response headers without a body',
    tags: [tag],
    security: [],
    responses: {
      '200': { $ref: '#/components/responses/HeadersOnly' },
      '405': { $ref: '#/components/responses/MethodNotAllowed' },
    },
  })

  return {
    openapi: '3.1.0',
    info: {
      title: 'Hearthstep API',
      version: semver,
      summary: 'Health, release metadata, and agent discovery endpoints for Hearthstep.',
      description:
        'Hearthstep is a deterministic, browser-based Christmas rooftop platformer by Misty Step. Gameplay, ghost replays, and local progress run entirely client-side with no accounts or backend database; this OpenAPI document covers its public Worker endpoints.',
      contact: {
        name: 'Misty Step',
        email: 'hello@mistystep.io',
        url: 'https://hearthstep.mistystep.io',
      },
      license: {
        name: 'MIT',
        identifier: 'MIT',
      },
    },
    servers: [
      {
        url: 'https://hearthstep.mistystep.io',
        description: 'Production',
      },
    ],
    security: [],
    tags: [
      {
        name: 'Health',
        description: 'Service health and deployed release metadata.',
      },
      {
        name: 'Discovery',
        description: 'Machine-readable API schema and agent instructions.',
      },
    ],
    paths: {
      '/api/health': {
        head: head('headHealth', 'Health'),
        get: {
          operationId: 'getHealth',
          summary: 'Get service health and release metadata',
          description:
            'GET and HEAD are also available at /api/health/. GET returns HTTP 200 JSON with service status, deployed commit SHA and release version, and links to /openapi.json and /llms.txt.',
          tags: ['Health'],
          security: [],
          responses: {
            '200': {
              description: 'Service is healthy.',
              headers: securityHeaders,
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HealthResponse' },
                },
              },
            },
            '405': {
              $ref: '#/components/responses/MethodNotAllowed',
            },
          },
        },
      },
      '/version.json': {
        head: head('headVersion', 'Health'),
        get: {
          operationId: 'getVersion',
          summary: 'Get release version metadata',
          description: 'Alias of /api/health returning the same JSON health and release payload.',
          tags: ['Health'],
          security: [],
          responses: {
            '200': {
              description: 'Current release metadata.',
              headers: securityHeaders,
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HealthResponse' },
                },
              },
            },
            '405': {
              $ref: '#/components/responses/MethodNotAllowed',
            },
          },
        },
      },
      '/openapi.json': {
        head: head('headOpenApiSpec', 'Discovery'),
        get: {
          operationId: 'getOpenApiSpec',
          summary: 'Get OpenAPI 3.1.0 specification',
          description: 'Returns the machine-readable OpenAPI 3.1.0 document for Hearthstep.',
          tags: ['Discovery'],
          security: [],
          responses: {
            '200': {
              description: 'OpenAPI 3.1.0 JSON document.',
              headers: securityHeaders,
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/OpenApiDocument' },
                },
              },
            },
            '405': {
              $ref: '#/components/responses/MethodNotAllowed',
            },
          },
        },
      },
      '/llms.txt': {
        head: head('headLlmsTxt', 'Discovery'),
        get: {
          operationId: 'getLlmsTxt',
          summary: 'Get plain-text agent discovery guide',
          description: 'Returns a concise plain-text guide for agents describing Hearthstep routes, endpoints, and shareable challenge URL parameters.',
          tags: ['Discovery'],
          security: [],
          responses: {
            '200': {
              description: 'Plain-text agent guide.',
              headers: securityHeaders,
              content: {
                'text/plain': {
                  schema: {
                    type: 'string',
                    description: 'Concise plain-text guide in llms.txt format.',
                  },
                },
              },
            },
            '405': {
              $ref: '#/components/responses/MethodNotAllowed',
            },
          },
        },
      },
    },
    components: {
      schemas: {
        DiscoveryLinks: {
          type: 'object',
          description: 'Relative paths to machine-readable discovery documents.',
          additionalProperties: false,
          required: ['openapi', 'llms'],
          properties: {
            openapi: {
              type: 'string',
              const: '/openapi.json',
              description: 'Path to the OpenAPI 3.1.0 specification.',
            },
            llms: {
              type: 'string',
              const: '/llms.txt',
              description: 'Path to the plain-text agent guide.',
            },
          },
        },
        HealthResponse: {
          type: 'object',
          description: 'Health check and deployed release metadata.',
          additionalProperties: false,
          required: [
            'ok',
            'service',
            'status',
            'environment',
            'release',
            'sha',
            'releaseVersion',
            'version',
            'links',
          ],
          properties: {
            ok: {
              type: 'boolean',
              const: true,
              description: 'Always true when the service responds healthy.',
            },
            service: {
              type: 'string',
              const: 'hearthstep',
              description: 'Canonical Misty Step service name.',
            },
            status: {
              type: 'string',
              const: 'ok',
              description: 'Human-readable service status.',
            },
            environment: {
              type: 'string',
              const: 'production',
              description: 'Deployment environment name.',
            },
            release: {
              type: 'string',
              minLength: 1,
              description: 'Deployed Git commit SHA (or release tag in static fallbacks).',
            },
            sha: {
              type: 'string',
              minLength: 1,
              description: 'Deployed Git commit SHA (or release tag in static fallbacks).',
            },
            releaseVersion: {
              type: 'string',
              pattern: '^v\\d+\\.\\d+\\.\\d+$',
              description: 'Semantic release version tag.',
            },
            version: {
              type: 'string',
              pattern: '^v\\d+\\.\\d+\\.\\d+$',
              description: 'Alias of releaseVersion.',
            },
            links: {
              $ref: '#/components/schemas/DiscoveryLinks',
            },
          },
        },
        OpenApiDocument: {
          type: 'object',
          description: 'OpenAPI 3.1.0 specification document.',
          required: ['openapi', 'info', 'paths'],
          properties: {
            openapi: {
              type: 'string',
              const: '3.1.0',
              description: 'OpenAPI specification version.',
            },
            info: {
              type: 'object',
              description: 'API metadata object.',
            },
            paths: {
              type: 'object',
              description: 'Endpoint path definitions.',
            },
          },
        },
      },
      responses: {
        HeadersOnly: {
          description: 'Same headers as GET, without a response body.',
          headers: securityHeaders,
        },
        MethodNotAllowed: {
          description: 'Only GET and HEAD methods are supported on this endpoint.',
          headers: {
            Allow: {
              description: 'Allowed HTTP methods.',
              schema: { type: 'string', const: 'GET, HEAD' },
            },
            ...securityHeaders,
          },
          content: {
            'text/plain': {
              schema: {
                type: 'string',
                const: 'Method Not Allowed',
                description: 'Plain-text method error message.',
              },
            },
          },
        },
      },
    },
  }
}

export function llmsTxt() {
  return `# Hearthstep

> A Christmas rooftop platformer by Misty Step (https://hearthstep.mistystep.io). Gameplay, 120-tick deterministic simulation, ghost replays, scarves, and Village progress run entirely client-side in the browser with no accounts, cookies, or backend database.

## HTTP & Discovery Endpoints

All endpoints below are public, read-only (GET / HEAD), require no authentication, and return 405 Method Not Allowed with Allow: GET, HEAD for other methods.

- GET /api/health — JSON health check (ok: true), service release/SHA metadata, and discovery links to /openapi.json and /llms.txt.
- GET /api/health/ — Same health and release metadata with a trailing slash.
- GET /version.json — Alias of /api/health returning the same JSON release payload.
- GET /openapi.json — OpenAPI 3.1.0 specification describing all public endpoints, schemas, and headers.
- GET /llms.txt — This plain-text agent discovery guide.

### Quick Check

\`\`\`bash
curl -sS https://hearthstep.mistystep.io/api/health
curl -sS https://hearthstep.mistystep.io/openapi.json
curl -sS https://hearthstep.mistystep.io/llms.txt
\`\`\`

## Web Routes

- GET / — Playable game (Play, Daily Run, Cozy, Scarves, Village, and How to play).
- GET /privacy — Standalone Privacy Policy.
- GET /terms — Standalone Terms of Service.

## Shareable Challenge & Practice URLs

Hearthstep encodes deterministic routes and compact ghost replays directly in query parameters on /:

- /?practice=wyrm — Launches the Frost Wyrm gold-dash timing drill without modifying saved records.
- /?route=<seed>&beat=<score>&v=<1|2|3|4>&ghost=<token> — Opens a shareable challenge route (route is a 6-character alphanumeric seed for Play or YYYY-MM-DD for Daily Run; beat is an optional target score; v selects the course rule version; ghost is an optional compact input replay token).
`
}

function methodNotAllowed() {
  return new Response('Method Not Allowed', {
    status: 405,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      allow: 'GET, HEAD',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
    },
  })
}

function serveReadOnly(request: Request, contentType: string, cacheControl: string, body: string) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return methodNotAllowed()
  }
  const headers = new Headers({
    'content-type': contentType,
    'cache-control': cacheControl,
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
  })
  return new Response(request.method === 'HEAD' ? null : body, { status: 200, headers })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url)
    if (HEALTH_PATHS.has(pathname)) {
      return serveReadOnly(
        request,
        'application/json; charset=utf-8',
        'no-store',
        JSON.stringify(healthPayload()),
      )
    }
    if (pathname === '/openapi.json') {
      return serveReadOnly(
        request,
        'application/json; charset=utf-8',
        'public, max-age=300',
        JSON.stringify(openApiSpec(), null, 2) + '\n',
      )
    }
    if (pathname === '/llms.txt') {
      return serveReadOnly(
        request,
        'text/plain; charset=utf-8',
        'public, max-age=300',
        llmsTxt(),
      )
    }
    return env.ASSETS.fetch(request)
  },
}
