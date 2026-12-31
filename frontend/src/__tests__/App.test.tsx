import { describe, it, expect } from 'vitest'
import html from '../../index.html?raw'

describe('index.html', () => {
  it('names the product and links the favicon', () => {
    expect(html).toContain('<title>Klikku, photo booth</title>')
    expect(html).toContain('href="/favicon.svg"')
  })
})
