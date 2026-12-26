import { render, screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { formatCount } from '../utils/format'
import { AnimatedNumber } from './AnimatedNumber'

const showChange = () => {
  const { rerender } = render(<AnimatedNumber value={1_000} format={formatCount} />)
  rerender(<AnimatedNumber value={2_000} format={formatCount} />)
}

it('counts from the previous value to the new one', async () => {
  showChange()

  expect(screen.getByText('1,000')).toBeInTheDocument()
  await waitFor(() => expect(screen.getByText('2,000')).toBeInTheDocument(), { timeout: 2_000 })
})

it('changes at once when motion is reduced', () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)

  showChange()

  expect(screen.getByText('2,000')).toBeInTheDocument()
})
