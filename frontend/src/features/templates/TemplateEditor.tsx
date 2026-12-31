import React, { useState, useRef, useEffect } from 'react'
import { api, apiError } from '../../lib/api'
import { Trash2, Type } from 'lucide-react'
import { toast } from '../../lib/toast'
import { plural } from '../../lib/format'
import { PageHeader } from '../../components/Page'

const NUDGE = 10

interface PhotoSlot {
  id: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
}

interface TextOverlay {
  id: string
  text: string
  x: number
  y: number
  fontSize: number
  color: string
}

interface TemplateEditorProps {
  templateId?: string
  onSave: () => void
}

export default function TemplateEditor({ templateId, onSave }: TemplateEditorProps) {
  const canvasRef = useRef<HTMLDivElement>(null)
  const [template, setTemplate] = useState({
    name: '',
    photo_count: 4,
    output_width: 1200,
    output_height: 1800,
    background_color: '#ffffff',
    overlay_url: '',
  })
  const [photoSlots, setPhotoSlots] = useState<PhotoSlot[]>([])
  const [textOverlays, setTextOverlays] = useState<TextOverlay[]>([])
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [selectedText, setSelectedText] = useState<string | null>(null)
  const [dragging, setDragging] = useState<{ id: string; type: 'slot' | 'text'; offsetX: number; offsetY: number } | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (templateId) {
      api.get(`/templates/${templateId}`).then((res) => {
        const data = res.data.data
        setTemplate(data)
        if (data.layout_config?.photoSlots) {
          setPhotoSlots(data.layout_config.photoSlots)
        } else {
          initDefaultSlots(data.photo_count)
        }
        if (data.layout_config?.textOverlays) {
          setTextOverlays(data.layout_config.textOverlays)
        }
      })
    } else {
      // Initialize with default slots based on photo_count
      initDefaultSlots(template.photo_count)
    }
  }, [templateId])

  const initDefaultSlots = (count: number) => {
    const slots: PhotoSlot[] = []
    const cols = count <= 2 ? 1 : 2
    const rows = Math.ceil(count / cols)
    const slotWidth = 400 / cols
    const slotHeight = 400 / rows

    for (let i = 0; i < count; i++) {
      const col = i % cols
      const row = Math.floor(i / cols)
      slots.push({
        id: `slot_${i}`,
        x: 50 + col * slotWidth,
        y: 50 + row * slotHeight,
        width: slotWidth - 20,
        height: slotHeight - 20,
        rotation: 0,
      })
    }
    setPhotoSlots(slots)
  }

  const handleMouseDown = (e: React.MouseEvent, id: string, type: 'slot' | 'text') => {
    e.stopPropagation()
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return

    if (type === 'slot') {
      const slot = photoSlots.find(s => s.id === id)
      if (slot) {
        setDragging({ id, type, offsetX: e.clientX - rect.left - slot.x, offsetY: e.clientY - rect.top - slot.y })
        setSelectedSlot(id)
        setSelectedText(null)
      }
    } else {
      const text = textOverlays.find(t => t.id === id)
      if (text) {
        setDragging({ id, type, offsetX: e.clientX - rect.left - text.x, offsetY: e.clientY - rect.top - text.y })
        setSelectedText(id)
        setSelectedSlot(null)
      }
    }
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return
    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return

    const x = e.clientX - rect.left - dragging.offsetX
    const y = e.clientY - rect.top - dragging.offsetY

    if (dragging.type === 'slot') {
      setPhotoSlots(prev => prev.map(s => s.id === dragging.id ? { ...s, x, y } : s))
    } else {
      setTextOverlays(prev => prev.map(t => t.id === dragging.id ? { ...t, x, y } : t))
    }
  }

  const handleMouseUp = () => {
    setDragging(null)
  }

  const addTextOverlay = () => {
    const newText: TextOverlay = {
      id: `text_${Date.now()}`,
      text: 'Your text',
      x: 100,
      y: 100,
      fontSize: 24,
      color: '#1e293b',
    }
    setTextOverlays(prev => [...prev, newText])
  }

  const updateText = (id: string, updates: Partial<TextOverlay>) => {
    setTextOverlays(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t))
  }

  const deleteText = (id: string) => {
    setTextOverlays(prev => prev.filter(t => t.id !== id))
    setSelectedText(null)
  }

  const deleteSlot = (id: string) => {
    setPhotoSlots(prev => prev.filter(s => s.id !== id))
    setSelectedSlot(null)
  }

  const handleSave = async () => {
    setSaving(true)
    const layoutConfig = {
      photoSlots,
      textOverlays,
      backgroundColor: template.background_color,
    }

    const payload = {
      ...template,
      layout_config: layoutConfig,
    }

    try {
      if (templateId) {
        await api.put(`/templates/${templateId}`, payload)
      } else {
        await api.post('/templates', payload)
      }
      toast.success('Template saved')
      onSave()
    } catch (err) {
      toast.error(apiError(err, 'The template was not saved. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  const nudge = (e: React.KeyboardEvent, id: string, type: 'slot' | 'text') => {
    const step = { ArrowLeft: [-NUDGE, 0], ArrowRight: [NUDGE, 0], ArrowUp: [0, -NUDGE], ArrowDown: [0, NUDGE] }[e.key]
    if (!step) return
    e.preventDefault()
    const move = <T extends { id: string; x: number; y: number }>(item: T): T =>
      item.id === id ? { ...item, x: item.x + step[0], y: item.y + step[1] } : item
    if (type === 'slot') setPhotoSlots((prev) => prev.map(move))
    else setTextOverlays((prev) => prev.map(move))
  }

  const text = textOverlays.find((t) => t.id === selectedText)

  return (
    <div>
      <PageHeader title="Edit template" description="Drag a frame or text, or select it and use the arrow keys." />
      {/* PUT /templates/:id only stores these two fields. */}
      <p className="mb-6 rounded-lg border border-warning-strong bg-warning-subtle p-4">
        Saving keeps the name and the number of photos. Positions, text and background are not stored yet.
      </p>

      <div className="flex flex-col gap-6 xl:flex-row">
        <div className="min-w-0 flex-1 overflow-auto rounded-xl border border-border bg-surface-alt p-4 md:p-8">
          <div
            ref={canvasRef}
            className="relative mx-auto touch-none bg-surface shadow-md"
            style={{ width: 500, height: 750, backgroundColor: template.background_color }}
            onPointerMove={handleMouseMove}
            onPointerUp={handleMouseUp}
            onPointerLeave={handleMouseUp}
          >
            {photoSlots.map((slot, i) => (
              <div
                key={slot.id}
                tabIndex={0}
                role="button"
                aria-label={`Photo frame ${i + 1}`}
                aria-pressed={selectedSlot === slot.id}
                className={`absolute flex cursor-move items-center justify-center border-2 text-2xl font-semibold ${
                  selectedSlot === slot.id ? 'border-primary-ink bg-primary-subtle text-primary-ink' : 'border-border-strong bg-surface-alt text-text'
                }`}
                style={{ left: slot.x, top: slot.y, width: slot.width, height: slot.height, transform: `rotate(${slot.rotation}deg)` }}
                onPointerDown={(e) => handleMouseDown(e, slot.id, 'slot')}
                onFocus={() => {
                  setSelectedSlot(slot.id)
                  setSelectedText(null)
                }}
                onKeyDown={(e) => nudge(e, slot.id, 'slot')}
              >
                {i + 1}
              </div>
            ))}

            {textOverlays.map((t) => (
              <div
                key={t.id}
                tabIndex={0}
                role="button"
                aria-label={`Text: ${t.text}`}
                aria-pressed={selectedText === t.id}
                className={`absolute cursor-move ${selectedText === t.id ? 'outline outline-2 outline-primary-ink' : ''}`}
                style={{ left: t.x, top: t.y, fontSize: t.fontSize, color: t.color }}
                onPointerDown={(e) => handleMouseDown(e, t.id, 'text')}
                onFocus={() => {
                  setSelectedText(t.id)
                  setSelectedSlot(null)
                }}
                onKeyDown={(e) => nudge(e, t.id, 'text')}
              >
                {t.text}
              </div>
            ))}
          </div>
        </div>

        <div className="card space-y-5 self-start xl:w-80">
          <div>
            <label htmlFor="e-name" className="label">Name</label>
            <input id="e-name" className="input" value={template.name} onChange={(e) => setTemplate({ ...template, name: e.target.value })} />
          </div>
          <div>
            <label htmlFor="e-count" className="label">Photos</label>
            <select
              id="e-count"
              className="input"
              value={template.photo_count}
              onChange={(e) => {
                const count = parseInt(e.target.value)
                setTemplate({ ...template, photo_count: count })
                initDefaultSlots(count)
              }}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{plural(n, 'photo')}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="e-bg" className="label">Background</label>
            <input id="e-bg" type="color" className="color-input" value={template.background_color || '#ffffff'} onChange={(e) => setTemplate({ ...template, background_color: e.target.value })} />
          </div>

          {selectedSlot && (
            <button onClick={() => deleteSlot(selectedSlot)} className="btn-danger w-full">
              <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" /> Remove selected frame
            </button>
          )}

          <button onClick={addTextOverlay} className="btn-outline w-full">
            <Type size={20} strokeWidth={1.5} aria-hidden="true" /> Add text
          </button>

          {text && (
            <fieldset className="space-y-3 border-t border-border pt-4">
              <legend className="sr-only">Selected text</legend>
              <div>
                <label htmlFor="e-text" className="label">Text</label>
                <input id="e-text" className="input" value={text.text} onChange={(e) => updateText(text.id, { text: e.target.value })} />
              </div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label htmlFor="e-size" className="label">Size</label>
                  <input id="e-size" type="number" min={8} className="input" value={text.fontSize} onChange={(e) => updateText(text.id, { fontSize: parseInt(e.target.value) || 8 })} />
                </div>
                <div>
                  <label htmlFor="e-color" className="label">Colour</label>
                  <input id="e-color" type="color" className="color-input" value={text.color} onChange={(e) => updateText(text.id, { color: e.target.value })} />
                </div>
              </div>
              <button onClick={() => deleteText(text.id)} className="btn-danger w-full">
                <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" /> Remove text
              </button>
            </fieldset>
          )}

          <div className="space-y-3 border-t border-border pt-5">
            <button onClick={handleSave} disabled={saving || !template.name} className="btn-primary w-full">
              {saving ? 'Saving' : 'Save template'}
            </button>
            <button onClick={onSave} className="btn-outline w-full">Cancel</button>
          </div>
        </div>
      </div>
    </div>
  )
}
