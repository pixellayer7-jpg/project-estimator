import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import CrmSparkBars from './CrmSparkBars'

describe('CrmSparkBars', () => {
  it('renders empty copy and a bar chart', () => {
    const { rerender } = render(
      <CrmSparkBars label="Quotes" series={[]} emptyLabel="None yet" />
    )
    expect(screen.getByText('None yet')).toBeInTheDocument()
    rerender(
      <CrmSparkBars label="Quotes" series={null} emptyLabel="None yet" />
    )
    expect(screen.getByText('None yet')).toBeInTheDocument()
    rerender(
      <CrmSparkBars
        label="Quotes"
        series={[
          { bucket: '2026-12-01', count: 0 },
          { bucket: '2026-12-02', count: 3 },
        ]}
        emptyLabel="None yet"
      />
    )
    expect(screen.getByRole('img', { name: /Quotes:/ })).toBeInTheDocument()
    expect(screen.queryByText('None yet')).not.toBeInTheDocument()
    rerender(
      <CrmSparkBars
        label="Quotes"
        series={[{ bucket: '2026-12-03', count: null }]}
        emptyLabel="None yet"
      />
    )
    expect(screen.getByRole('img', { name: /Quotes:/ })).toBeInTheDocument()
  })
})
