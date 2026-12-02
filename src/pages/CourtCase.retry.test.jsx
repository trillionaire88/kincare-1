import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/api/client', () => ({
  api: {
    entities: {
      Child: { list: vi.fn() },
      CourtDate: { filter: vi.fn(), create: vi.fn() },
      ContactVisit: { filter: vi.fn(), create: vi.fn() },
      CaseworkerNote: { filter: vi.fn(), create: vi.fn() },
    },
  },
}));

import { api } from '@/api/client';
import CourtCase from './CourtCase';

const CHILD = { id: 'child-1', first_name: 'Ada', last_name: 'Nguyen', status: 'active' };

describe('CourtCase — "Try again" after a failed load', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.entities.Child.list.mockImplementation(() => Promise.resolve([{ ...CHILD }]));
    api.entities.ContactVisit.filter.mockResolvedValue([]);
    api.entities.CaseworkerNote.filter.mockResolvedValue([]);
  });

  it('re-fetches the court records, not just the children list', async () => {
    api.entities.CourtDate.filter
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValue([
        {
          id: 'cd-1',
          court_name: 'Childrens Court of Victoria',
          matter_type: 'care_and_protection',
          hearing_date: '2027-01-20',
          hearing_time: '10:00',
        },
      ]);

    const user = userEvent.setup();
    render(<CourtCase />);

    await screen.findByText(/Couldn't load these records/i);
    expect(api.entities.CourtDate.filter).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Try again/i }));

    await waitFor(() => {
      expect(api.entities.CourtDate.filter).toHaveBeenCalledTimes(2);
    });

    // A carer must never be told "No court dates recorded" when the fetch failed.
    expect(await screen.findByText('Childrens Court of Victoria')).toBeInTheDocument();
    expect(screen.queryByText(/No court dates recorded/i)).not.toBeInTheDocument();
  });
});
