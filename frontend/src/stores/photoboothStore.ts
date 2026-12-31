import { create } from 'zustand'
import axios from 'axios'
import { api, apiError } from '../lib/api'

export const STEPS = {
  IDLE: 'idle',
  TEMPLATE_SELECT: 'template-select',
  PAYMENT: 'payment',
  CAPTURE: 'capture',
  PHOTO_REVIEW: 'photo-review',
  EMAIL_QR: 'email-qr',
  PROMOTION: 'promotion',
} as const

export interface Template {
  id: string
  name: string
  photo_count: number
  price: number
  preview_url: string | null
  output_width: number
  output_height: number
}

export interface Merchant {
  business_name: string
  logo_url: string | null
  primary_color: string | null
  welcome_message: string
  /** Not returned by the attract endpoint yet; applied as soon as it is. */
  font?: string
}

const FALLBACK_MERCHANT: Merchant = {
  business_name: 'Klikku',
  logo_url: null,
  primary_color: null,
  welcome_message: '',
}

const FLASH_MS = 160

interface PhotoboothStore {
  currentStep: string
  deviceToken: string
  sessionID: string | null
  merchantData: Merchant | null
  selectedTemplate: Template | null
  templates: Template[]
  templatesState: 'loading' | 'ready' | 'signed-out' | 'error'
  capturedPhotos: string[]
  loading: boolean
  error: string | null
  countdown: number
  isFlashing: boolean
  downloadUrl: string

  setStep: (step: string) => void
  selectTemplate: (template: Template) => void
  reset: () => void
  setCountdown: (n: number) => void
  triggerFlash: () => void
  clearCapturedPhotos: () => void
  addCapturedPhoto: (photo: string) => void

  fetchAttractData: (deviceToken: string) => Promise<void>
  fetchTemplates: () => Promise<void>
  createSession: () => Promise<boolean>
  capturePhotos: () => Promise<boolean>
  finalizeSession: () => Promise<boolean>
  sendEmail: (email: string) => Promise<boolean>
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(',')
  const mime = head.match(/:(.*?);/)?.[1] || 'image/jpeg'
  const binary = atob(body)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: mime })
}

export const usePhotoboothStore = create<PhotoboothStore>((set, get) => ({
  currentStep: STEPS.IDLE,
  deviceToken: '',
  sessionID: null,
  merchantData: null,
  selectedTemplate: null,
  templates: [],
  templatesState: 'loading',
  capturedPhotos: [],
  loading: false,
  error: null,
  countdown: 0,
  isFlashing: false,
  downloadUrl: '',

  setStep: (step) => set({ currentStep: step, error: null }),
  selectTemplate: (template) => set({ selectedTemplate: template }),
  setCountdown: (n) => set({ countdown: n }),
  triggerFlash: () => {
    set({ isFlashing: true })
    window.setTimeout(() => set({ isFlashing: false }), FLASH_MS)
  },
  clearCapturedPhotos: () => set({ capturedPhotos: [] }),
  addCapturedPhoto: (photo) => set((s) => ({ capturedPhotos: [...s.capturedPhotos, photo] })),

  // Clears everything that belongs to one customer, photos included. The merchant and device stay.
  reset: () =>
    set({
      currentStep: STEPS.IDLE,
      sessionID: null,
      selectedTemplate: null,
      capturedPhotos: [],
      loading: false,
      error: null,
      downloadUrl: '',
      countdown: 0,
      isFlashing: false,
    }),

  fetchAttractData: async (deviceToken) => {
    set({ deviceToken })
    try {
      const { data } = await api.get(`/device/${deviceToken}/attract`)
      set({ merchantData: data.data })
    } catch {
      set({ merchantData: FALLBACK_MERCHANT })
    }
  },

  fetchTemplates: async () => {
    set({ templatesState: 'loading' })
    try {
      const { data } = await api.get('/templates')
      set({ templates: data.data || [], templatesState: 'ready' })
    } catch (err) {
      const signedOut = axios.isAxiosError(err) && err.response?.status === 401
      set({ templates: [], templatesState: signedOut ? 'signed-out' : 'error' })
    }
  },

  createSession: async () => {
    set({ loading: true, error: null })
    try {
      const { data } = await api.post(`/device/${get().deviceToken}/session`)
      set({ sessionID: data.session_id, loading: false })
      return true
    } catch (err) {
      set({ error: apiError(err, 'The booth could not start a session.'), loading: false })
      return false
    }
  },

  capturePhotos: async () => {
    const { sessionID, capturedPhotos } = get()
    if (!sessionID) return false

    set({ loading: true, error: null })
    try {
      const formData = new FormData()
      capturedPhotos.forEach((photo, i) => formData.append('photos', dataUrlToBlob(photo), `photo_${i}.jpg`))
      await api.post(`/sessions/${sessionID}/capture`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      set({ loading: false })
      return true
    } catch (err) {
      set({ error: apiError(err, 'The photos could not be uploaded.'), loading: false })
      return false
    }
  },

  finalizeSession: async () => {
    const { sessionID } = get()
    if (!sessionID) return false

    set({ loading: true, error: null })
    try {
      const { data } = await api.post(`/sessions/${sessionID}/finalize`)
      set({ downloadUrl: new URL(data.data.download_url, window.location.origin).href, loading: false })
      return true
    } catch (err) {
      set({ error: apiError(err, 'The photo could not be put together.'), loading: false })
      return false
    }
  },

  sendEmail: async (email) => {
    const { sessionID } = get()
    if (!sessionID) return false

    set({ loading: true, error: null })
    try {
      await api.post(`/sessions/${sessionID}/send-email`, { email })
      set({ loading: false })
      return true
    } catch (err) {
      set({ error: apiError(err, 'The email could not be sent.'), loading: false })
      return false
    }
  },
}))
