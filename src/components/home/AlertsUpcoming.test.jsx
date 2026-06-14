import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import AlertsUpcoming from './AlertsUpcoming'

// Freeze "now" so date-window logic is deterministic.
const NOW = new Date('2026-06-14T12:00:00')

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

const empty = { courtDates: [], appointments: [], medications: [], contactVisits: [] }

describe('AlertsUpcoming', () => {
  it('shows the empty state when nothing is upcoming', () => {
    render(<AlertsUpcoming {...empty} />)
    expect(screen.getByText(/No upcoming alerts/)).toBeInTheDocument()
  })

  it('tolerates undefined collections', () => {
    render(<AlertsUpcoming />)
    expect(screen.getByText(/No upcoming alerts/)).toBeInTheDocument()
  })

  it('includes a court date within the 30-day window', () => {
    render(
      <AlertsUpcoming
        {...empty}
        courtDates={[{ court_name: 'Childrens Court', hearing_date: '2026-06-20' }]}
      />,
    )
    expect(screen.getByText('Court: Childrens Court')).toBeInTheDocument()
  })

  it('excludes a court date in the past', () => {
    render(
      <AlertsUpcoming
        {...empty}
        courtDates={[{ court_name: 'Old Court', hearing_date: '2026-06-10' }]}
      />,
    )
    expect(screen.queryByText(/Old Court/)).not.toBeInTheDocument()
    expect(screen.getByText(/No upcoming alerts/)).toBeInTheDocument()
  })

  it('excludes an appointment outside the 14-day window', () => {
    render(
      <AlertsUpcoming
        {...empty}
        appointments={[{ provider_name: 'Far Clinic', appointment_date: '2026-07-10' }]}
      />,
    )
    expect(screen.queryByText('Far Clinic')).not.toBeInTheDocument()
  })

  it('includes an appointment inside the 14-day window', () => {
    render(
      <AlertsUpcoming
        {...empty}
        appointments={[{ provider_name: 'Near Clinic', appointment_date: '2026-06-18' }]}
      />,
    )
    expect(screen.getByText('Near Clinic')).toBeInTheDocument()
  })

  it('flags active low-stock medication and ignores well-stocked ones', () => {
    render(
      <AlertsUpcoming
        {...empty}
        medications={[
          { name: 'Amoxicillin', is_active: true, stock_count: 2 },
          { name: 'Vitamin D', is_active: true, stock_count: 30 },
        ]}
      />,
    )
    expect(screen.getByText(/Amoxicillin — low stock/)).toBeInTheDocument()
    expect(screen.queryByText(/Vitamin D/)).not.toBeInTheDocument()
  })

  it('ignores low stock on inactive medications', () => {
    render(
      <AlertsUpcoming
        {...empty}
        medications={[{ name: 'Old Med', is_active: false, stock_count: 1 }]}
      />,
    )
    expect(screen.queryByText(/Old Med/)).not.toBeInTheDocument()
  })

  it('sorts upcoming items by soonest first', () => {
    const { container } = render(
      <AlertsUpcoming
        {...empty}
        courtDates={[{ court_name: 'Later Court', hearing_date: '2026-07-08' }]}
        contactVisits={[{ visit_date: '2026-06-16' }]}
      />,
    )
    const text = container.textContent
    expect(text.indexOf('Contact Visit')).toBeLessThan(text.indexOf('Later Court'))
  })
})
