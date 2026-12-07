import { useEffect, useState } from 'react'
import { probeAsset } from '../utils/probe'

/** null = still checking, true/false = result. */
export function useAssetExists(url: string, typePrefix: string): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    probeAsset(url, typePrefix).then((r) => alive && setOk(r))
    return () => {
      alive = false
    }
  }, [url, typePrefix])
  return ok
}
