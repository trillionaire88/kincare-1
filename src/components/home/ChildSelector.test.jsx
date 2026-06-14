import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ChildSelector from './ChildSelector'

const child = (over = {}) => ({
  id: '1',
  first_name: 'Alex',
  preferred_name: '',
  status: 'active',
  dob: '2015-01-01',
  ...over,
})

describe('ChildSelector', () => {
  it('renders nothing when there are no children', () => {
    const { container } = render(
      <ChildSelector children={[]} selectedChildId={null} onSelectChild={() => {}} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing when children is undefined', () => {
    const { container } = render(
      <ChildSelector selectedChildId={null} onSelectChild={() => {}} />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('prefers preferred_name over first_name', () => {
    render(
      <ChildSelector
        children={[child({ first_name: 'Alexander', preferred_name: 'Alex' })]}
        selectedChildId={null}
        onSelectChild={() => {}}
      />,
    )
    expect(screen.getByText('Alex')).toBeInTheDocument()
    expect(screen.queryByText('Alexander')).not.toBeInTheDocument()
  })

  it('falls back to first_name when no preferred_name', () => {
    render(
      <ChildSelector
        children={[child({ first_name: 'Sam', preferred_name: '' })]}
        selectedChildId={null}
        onSelectChild={() => {}}
      />,
    )
    expect(screen.getByText('Sam')).toBeInTheDocument()
  })

  it('fires onSelectChild with the child id when clicked', () => {
    const onSelectChild = vi.fn()
    render(
      <ChildSelector
        children={[child({ id: '42', first_name: 'Jo' })]}
        selectedChildId={null}
        onSelectChild={onSelectChild}
      />,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(onSelectChild).toHaveBeenCalledWith('42')
  })

  it('renders a button per child', () => {
    render(
      <ChildSelector
        children={[child({ id: '1', first_name: 'A' }), child({ id: '2', first_name: 'B' })]}
        selectedChildId={'1'}
        onSelectChild={() => {}}
      />,
    )
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })
})
