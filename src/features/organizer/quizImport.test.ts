import { describe, expect, it } from 'vitest'
import { parseCsvQuestions, parseQuestions, parseTextQuestions, TEMPLATE_CSV, TEMPLATE_TEXT } from './quizImport'

describe('parseTextQuestions', () => {
  it('reads the template exactly', () => {
    const r = parseTextQuestions(TEMPLATE_TEXT)
    expect(r.problems).toEqual([])
    expect(r.questions).toHaveLength(2)
    expect(r.questions[0]).toEqual({ prompt: 'What does CPU stand for?', options: ['Central Processing Unit', 'Computer Personal Unit', 'Central Program Utility', 'Control Process Unit'], correct_index: 0, marks: 1 })
    expect(r.questions[1].correct_index).toBe(2)
  })

  it('accepts other numbering, option and answer styles', () => {
    const r = parseTextQuestions('Q1) Capital of France?\n(a) Paris\n(b) Rome\nCorrect answer: b\n\nQuestion 2: 2+2?\nA. 3\nB. 4\nAns - 4\nMarks: 3')
    expect(r.problems).toEqual([])
    expect(r.questions.map((q) => q.correct_index)).toEqual([1, 1])
    expect(r.questions[1].marks).toBe(3)
  })

  it('keeps a question number inside the text of an option', () => {
    const r = parseTextQuestions('1. Pick the prime\nA) 2\nB) 4\nC) 9\nAnswer: A')
    expect(r.questions[0].options).toEqual(['2', '4', '9'])
  })

  it('joins wrapped lines in the question and in options', () => {
    const r = parseTextQuestions('1. A very long question\nthat wraps onto a second line?\nA) first option\ncontinued here\nB) second\nAnswer: A')
    expect(r.questions[0].prompt).toBe('A very long question that wraps onto a second line?')
    expect(r.questions[0].options[0]).toBe('first option continued here')
  })

  it('reports exactly which question is broken and why', () => {
    const r = parseTextQuestions('1. Fine?\nA) x\nB) y\nAnswer: A\n\n2. No answer?\nA) x\nB) y\n\n3. Bad answer?\nA) x\nB) y\nAnswer: Z\n\n4. One option?\nA) only\nAnswer: A')
    expect(r.questions).toHaveLength(1)
    expect(r.problems.map((p) => p.question)).toEqual([2, 3, 4])
  })
})

describe('parseCsvQuestions', () => {
  it('reads the template and quoted commas', () => {
    expect(parseCsvQuestions(TEMPLATE_CSV).questions).toHaveLength(2)
    const r = parseCsvQuestions('question,a,b,answer\n"Which, of these?",one,"two, three",B')
    expect(r.questions[0]).toMatchObject({ prompt: 'Which, of these?', options: ['one', 'two, three'], correct_index: 1 })
  })
  it('accepts the answer as the option text', () => {
    expect(parseCsvQuestions('question,a,b,answer\nQ?,red,blue,blue').questions[0].correct_index).toBe(1)
  })
  it('explains a missing header', () => {
    expect(parseCsvQuestions('what,is,this\n1,2,3').problems[0].message).toMatch(/header/)
  })
})

describe('parseQuestions', () => {
  it('picks the right parser', () => {
    expect(parseQuestions(TEMPLATE_CSV).questions).toHaveLength(2)
    expect(parseQuestions(TEMPLATE_TEXT).questions).toHaveLength(2)
  })
})
