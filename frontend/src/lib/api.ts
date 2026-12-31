import axios from 'axios'

export const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLogin = String(error.config?.url || '').startsWith('/auth/')
    // A customer at the booth must not land on the staff login; the kiosk shows its own message.
    const isKiosk = window.location.pathname.startsWith('/photobooth/')
    if (error.response?.status === 401 && !isLogin && !isKiosk) {
      // Clear auth and redirect to login
      localStorage.removeItem('klikku_token')
      localStorage.removeItem('klikku_refresh')
      localStorage.removeItem('klikku_role')
      localStorage.removeItem('klikku_merchant')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

/** The backend answers errors as { success: false, error: string }. */
export function apiError(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    const message = err.response?.data?.error
    if (typeof message === 'string' && message) return message
    if (!err.response) return 'No connection to the server. Check the network and try again.'
  }
  return fallback
}
