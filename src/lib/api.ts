export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: Record<string, string>

  constructor(status: number, code: string, fields: Record<string, string> = {}) {
    super(code)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

/** Sent on `window` when the server no longer accepts the session. */
export const SESSION_EXPIRED = 'konnach:session-expired'

async function send(path: string, method: string, body?: unknown): Promise<Response> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'network')
  }
  if (response.ok) return response

  const data = (await response.json().catch(() => ({}))) as { error?: string; fields?: Record<string, string> }
  const code = data.error ?? 'server_error'
  if (code === 'unauthorized') window.dispatchEvent(new Event(SESSION_EXPIRED))
  throw new ApiError(response.status, code, data.fields)
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  return (await send(path, method, body)).json() as Promise<T>
}

/** Downloads a file the API generates, with the name the server gives it. */
export async function download(path: string) {
  const response = await send(path, 'GET')
  const name = /filename="(.+?)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? 'konnach.csv'
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const toApiError = (error: unknown) => (error instanceof ApiError ? error : new ApiError(0, 'server_error'))
