import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { NumberInput } from './input'

function Probe({ onValue }: { onValue: (v: string) => void }) {
  const [v, setV] = useState('')
  return (
    <NumberInput
      aria-label="Count"
      value={v}
      onChange={(e) => {
        setV(e.target.value)
        onValue(e.target.value)
      }}
    />
  )
}

describe('NumberInput', () => {
  it('is a typing box with no arrows, and only keeps digits', () => {
    const seen: string[] = []
    render(<Probe onValue={(v) => seen.push(v)} />)
    const box = screen.getByLabelText('Count') as HTMLInputElement
    expect(box.type).toBe('text')
    expect(box.inputMode).toBe('numeric')
    fireEvent.change(box, { target: { value: '12ab3' } })
    expect(seen.at(-1)).toBe('123')
    expect(box.value).toBe('123')
  })

  it('accepts a large team size, with no ceiling', () => {
    const seen: string[] = []
    render(<Probe onValue={(v) => seen.push(v)} />)
    fireEvent.change(screen.getByLabelText('Count'), { target: { value: '250' } })
    expect(seen.at(-1)).toBe('250')
  })
})
