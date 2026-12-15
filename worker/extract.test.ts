// @vitest-environment node
import { deflateRawSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { docxText, extractText, pptxText } from './extract.ts'

/** A minimal .zip writer so the reader is tested on real bytes. */
function zip(files: Record<string, string>): Uint8Array {
  const parts: Buffer[] = []
  const central: Buffer[] = []
  let offset = 0
  for (const [name, text] of Object.entries(files)) {
    const data = deflateRawSync(Buffer.from(text))
    const n = Buffer.from(name)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(8, 8)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(Buffer.byteLength(text), 22)
    local.writeUInt16LE(n.length, 26)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0)
    c.writeUInt16LE(8, 10)
    c.writeUInt32LE(data.length, 20)
    c.writeUInt32LE(Buffer.byteLength(text), 24)
    c.writeUInt16LE(n.length, 28)
    c.writeUInt32LE(offset, 42)
    central.push(Buffer.concat([c, n]))
    parts.push(local, n, data)
    offset += 30 + n.length + data.length
  }
  const cd = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(central.length, 10)
  end.writeUInt32LE(cd.length, 12)
  end.writeUInt32LE(offset, 16)
  return new Uint8Array(Buffer.concat([...parts, cd, end]))
}

const slide = (...lines: string[]) => `<p:sld>${lines.map((l) => `<a:p><a:r><a:t>${l}</a:t></a:r></a:p>`).join('')}</p:sld>`

describe('file text extraction', () => {
  it('reads slides in order, one paragraph per line, with entities decoded', async () => {
    const file = zip({
      'ppt/slides/slide10.xml': slide('Last slide'),
      'ppt/slides/slide2.xml': slide('Problem', 'Rock &amp; roll'),
      'ppt/slides/slide1.xml': slide('Title'),
      'ppt/media/image1.png': 'binary',
    })
    expect(await pptxText(file)).toBe('Slide 1:\nTitle\n\nSlide 2:\nProblem\nRock & roll\n\nSlide 3:\nLast slide')
  })

  it('reads a document', async () => {
    const xml = '<w:document><w:p><w:r><w:t>First</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">Second</w:t></w:r></w:p></w:document>'
    expect(await docxText(zip({ 'word/document.xml': xml }))).toBe('First\nSecond')
  })

  it('reads plain text and strips html', async () => {
    expect(await extractText('notes.md', new TextEncoder().encode('# Hello'))).toBe('# Hello')
    expect(await extractText('p.html', new TextEncoder().encode('<style>x{}</style><p>Hi &amp; bye</p>'))).toBe('Hi & bye')
  })

  it('returns null for things it cannot read', async () => {
    expect(await extractText('photo.png', new Uint8Array([1, 2, 3]))).toBeNull()
    expect(await extractText('broken.pptx', new Uint8Array([1, 2, 3]))).toBeNull()
  })
})
