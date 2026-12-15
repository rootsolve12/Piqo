// Pulls readable text out of the files a team attached, using only built-in APIs (no libraries).
// Handles plain text, slides (.pptx) and documents (.docx). Anything else returns null.

const MAX_TEXT = 20000

const entity = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&')

type ZipEntry = { name: string; method: number; size: number; offset: number }

function listZip(b: Uint8Array): ZipEntry[] {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  let eocd = -1
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      eocd = i
      break
    }
  }
  if (eocd < 0) return []
  const count = v.getUint16(eocd + 10, true)
  let p = v.getUint32(eocd + 16, true)
  const out: ZipEntry[] = []
  for (let n = 0; n < count && p + 46 <= b.length && v.getUint32(p, true) === 0x02014b50; n++) {
    const nameLen = v.getUint16(p + 28, true)
    const extra = v.getUint16(p + 30, true)
    const comment = v.getUint16(p + 32, true)
    out.push({
      name: new TextDecoder().decode(b.subarray(p + 46, p + 46 + nameLen)),
      method: v.getUint16(p + 10, true),
      size: v.getUint32(p + 20, true),
      offset: v.getUint32(p + 42, true),
    })
    p += 46 + nameLen + extra + comment
  }
  return out
}

async function readEntry(b: Uint8Array, e: ZipEntry): Promise<string> {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  const start = e.offset + 30 + v.getUint16(e.offset + 26, true) + v.getUint16(e.offset + 28, true)
  const raw = b.subarray(start, start + e.size)
  if (e.method === 0) return new TextDecoder().decode(raw)
  if (e.method !== 8) return ''
  const stream = new Blob([new Uint8Array(raw)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
  return new TextDecoder().decode(await new Response(stream).arrayBuffer())
}

const textRuns = (xml: string, tag: string) => [...xml.matchAll(new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'g'))].map((m) => entity(m[1]))

export async function pptxText(b: Uint8Array): Promise<string> {
  const slides = listZip(b)
    .filter((e) => /^ppt\/slides\/slide\d+\.xml$/.test(e.name))
    .sort((x, y) => Number(x.name.match(/\d+/)![0]) - Number(y.name.match(/\d+/)![0]))
  const parts: string[] = []
  for (const [i, s] of slides.entries()) {
    const xml = await readEntry(b, s)
    // One paragraph per line keeps bullet points apart.
    const lines = xml.split('</a:p>').map((p) => textRuns(p, 'a:t').join('')).filter(Boolean)
    parts.push(`Slide ${i + 1}:\n${lines.join('\n')}`)
  }
  return parts.join('\n\n')
}

export async function docxText(b: Uint8Array): Promise<string> {
  const doc = listZip(b).find((e) => e.name === 'word/document.xml')
  if (!doc) return ''
  const xml = await readEntry(b, doc)
  return xml.split('</w:p>').map((p) => textRuns(p, 'w:t').join('')).filter(Boolean).join('\n')
}

const PLAIN = new Set(['txt', 'md', 'csv', 'tsv', 'json', 'html', 'htm', 'js', 'ts', 'py', 'java', 'c', 'cpp', 'css', 'xml', 'yml', 'yaml'])

/** Readable text for a file, or null when it cannot be read as text (images, video, scans, PDFs here). */
export async function extractText(name: string, bytes: Uint8Array): Promise<string | null> {
  const ext = name.toLowerCase().split('.').pop() ?? ''
  try {
    let text: string | null = null
    if (ext === 'pptx') text = await pptxText(bytes)
    else if (ext === 'docx') text = await docxText(bytes)
    else if (PLAIN.has(ext)) {
      text = new TextDecoder().decode(bytes)
      if (ext === 'html' || ext === 'htm') text = entity(text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ')
    }
    if (text === null) return null
    text = text.trim()
    return text ? text.slice(0, MAX_TEXT) : null
  } catch {
    return null
  }
}
