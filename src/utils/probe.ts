/**
 * Helpers to detect optional user-provided assets (video, screenshots, preview audio).
 * The Vite dev server answers unknown paths with index.html (SPA fallback), so we
 * always verify the content-type instead of trusting the HTTP status.
 */
export async function probeAsset(url: string, typePrefix: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD', cache: 'no-cache' })
    if (!res.ok) return false
    const type = res.headers.get('content-type') ?? ''
    return type.startsWith(typePrefix)
  } catch {
    return false
  }
}

export async function fetchJsonIfExists<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-cache' })
    if (!res.ok) return null
    const type = res.headers.get('content-type') ?? ''
    if (type.includes('text/html')) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
