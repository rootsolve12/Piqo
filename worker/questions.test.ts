import { describe, expect, it } from 'vitest'
import { chunkText, normalizeQuestions } from './questions.ts'

describe('normalizeQuestions', () => {
  it('keeps good questions and drops broken ones', () => {
    const out = {
      response: JSON.stringify({
        questions: [
          { prompt: 'What does CPU stand for?', options: ['Central Processing Unit', 'Computer Personal Unit'], answer: 0, from_file: true },
          { prompt: 'No options', options: ['only one'], answer: 0 },
          { prompt: 'Bad answer', options: ['a', 'b'], answer: 5 },
          { prompt: 'what does cpu stand for?', options: ['x', 'y'], answer: 1 },
          { prompt: 'Same options', options: ['a', 'A'], answer: 0 },
        ],
      }),
    }
    const q = normalizeQuestions(out)
    expect(q).toHaveLength(1)
    expect(q[0]).toMatchObject({ answer: 0, fromFile: true })
  })
  it('copes with text around the JSON and with garbage', () => {
    expect(normalizeQuestions({ response: 'Here you go: {"questions":[{"prompt":"Q","options":["a","b"],"answer":1}]} done' })).toHaveLength(1)
    expect(normalizeQuestions({ response: 'nothing useful' })).toEqual([])
    expect(normalizeQuestions(null)).toEqual([])
  })
})

describe('chunkText', () => {
  it('cuts at line breaks and limits the number of pieces', () => {
    const text = Array.from({ length: 400 }, (_, i) => `Line ${i} `.padEnd(60, 'x')).join('\n')
    const chunks = chunkText(text, 5000, 3)
    expect(chunks.length).toBe(3)
    expect(chunks.every((c) => c.length <= 5100)).toBe(true)
  })
})
