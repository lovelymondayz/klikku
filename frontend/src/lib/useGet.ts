import { useCallback, useEffect, useState } from 'react'
import { api, apiError } from './api'

/** Loads one API resource. The backend sends null for an empty list, so `data` can be null after loading. */
export function useGet<T>(path: string) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const res = await api.get(path)
      setData(res.data.data ?? null)
      setError(null)
    } catch (err) {
      setError(apiError(err, 'The server did not answer. Try again.'))
    } finally {
      setLoading(false)
    }
  }, [path])

  useEffect(() => {
    reload()
  }, [reload])

  return { data, setData, loading, error, reload }
}
