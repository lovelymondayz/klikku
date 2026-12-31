import { useEffect } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePhotoboothStore, STEPS, Template } from '../../../stores/photoboothStore'
import PhotoStrip from '../../../components/PhotoStrip'
import { plural, rupiah } from '../../../lib/format'
import KioskShell from './KioskShell'

const price = (t: Template) => (t.price > 0 ? rupiah(t.price) : 'Free')

export default function TemplateSelection() {
  const { setStep, selectTemplate, selectedTemplate, templates, templatesState, fetchTemplates } = usePhotoboothStore()

  useEffect(() => {
    fetchTemplates()
  }, [fetchTemplates])

  return (
    <KioskShell
      step={0}
      title="Pick a layout"
      onBack={() => setStep(STEPS.IDLE)}
      footer={
        <button
          onClick={() => setStep(STEPS.PAYMENT)}
          disabled={!selectedTemplate}
          className="btn-primary btn-kiosk w-full sm:w-auto"
        >
          {selectedTemplate ? `Continue, ${price(selectedTemplate)}` : 'Pick a layout first'}
        </button>
      }
    >
      {templatesState === 'loading' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status" aria-label="Loading layouts">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl bg-border lg:h-80" />
          ))}
        </div>
      )}

      {templatesState === 'signed-out' && (
        <div className="card max-w-xl">
          <h2 className="text-xl font-semibold">This booth is not signed in</h2>
          <p className="mt-2 text-text-muted">
            Layouts load after a member of staff signs in on this device. Ask at the counter.
          </p>
          <Link to="/login" className="btn-outline mt-6">
            Staff sign-in
          </Link>
        </div>
      )}

      {templatesState === 'error' && (
        <div className="card max-w-xl" role="alert">
          <h2 className="text-xl font-semibold">The layouts did not load</h2>
          <p className="mt-2 text-text-muted">The booth could not reach the server.</p>
          <button onClick={fetchTemplates} className="btn-outline mt-6">
            Try again
          </button>
        </div>
      )}

      {templatesState === 'ready' && templates.length === 0 && (
        <div className="card max-w-xl">
          <h2 className="text-xl font-semibold">No layouts yet</h2>
          <p className="mt-2 text-text-muted">Staff can add one under Templates in the dashboard.</p>
        </div>
      )}

      {templatesState === 'ready' && templates.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {templates.map((template) => {
            const selected = selectedTemplate?.id === template.id
            return (
              <button
                key={template.id}
                onClick={() => selectTemplate(template)}
                aria-pressed={selected}
                className={`relative flex items-center gap-5 rounded-xl border-2 bg-surface p-4 text-left shadow-sm transition-colors duration-fast lg:flex-col lg:gap-4 lg:p-6 lg:text-center ${
                  selected ? 'border-primary-ink bg-primary-subtle' : 'border-border hover:border-border-strong'
                }`}
              >
                <span className="flex w-20 shrink-0 items-center justify-center lg:h-64 lg:w-full" aria-hidden="true">
                  <PhotoStrip
                    frames={Array.from({ length: template.photo_count }, (_, i) => i + 1)}
                    className={
                      template.photo_count > 4
                        ? 'w-20 text-xs lg:w-40 lg:text-sm'
                        : template.photo_count === 1
                          ? 'w-20 text-sm lg:w-40'
                          : 'w-12 text-xs lg:w-20 lg:text-sm'
                    }
                    direction={template.photo_count > 4 ? 'grid' : 'column'}
                  />
                </span>
                <span className="min-w-0">
                  <span className="block break-words text-xl font-semibold">{template.name}</span>
                  <span className="mt-1 block text-text-muted">{plural(template.photo_count, 'photo')}</span>
                  <span className="mt-1 block font-semibold">{price(template)}</span>
                </span>
                {selected && (
                  <span className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary">
                    <Check size={20} strokeWidth={1.5} aria-hidden="true" />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </KioskShell>
  )
}
