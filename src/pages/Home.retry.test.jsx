import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// No network in tests: every entity call is a spy we drive from the test.
vi.mock('@/api/client', () => ({
  api: {
    entities: {
      Child: { list: vi.fn() },
      Medication: { filter: vi.fn() },
      HealthAppointment: { filter: vi.fn() },
      CourtDate: { filter: vi.fn() },
      ContactVisit: { filter: vi.fn() },
    },
  },
}));

// Not under test here, and they drag in the router / entitlements providers.
vi.mock('../components/AddChildDialog', () => ({ default: () => null }));
vi.mock('../components/home/DailyCareLogForm', () => ({ default: () => null }));

import { api } from '@/api/client';
import Home from './Home';

const CHILD = {
  id: 'child-1',
  first_name: 'Ada',
  last_name: 'Nguyen',
  dob: '2016-04-01',
  placement_start_date: '2026-01-01',
  placement_type: 'long_term',
  status: 'active',
};

describe('Home — "Try again" after a failed load', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Fresh array each call, exactly as a real fetch would return.
    api.entities.Child.list.mockImplementation(() => Promise.resolve([{ ...CHILD }]));
    api.entities.HealthAppointment.filter.mockResolvedValue([]);
    api.entities.CourtDate.filter.mockResolvedValue([]);
    api.entities.ContactVisit.filter.mockResolvedValue([]);
  });

  it('re-fetches the child records, not just the children list', async () => {
    // The children list loads fine; the child's records fail on the first go.
    api.entities.Medication.filter
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValue([{ id: 'med-1', name: 'Melatonin', is_active: true }]);

    const user = userEvent.setup();
    render(<Home />);

    await screen.findByText(/Couldn't load these records/i);
    expect(api.entities.Medication.filter).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Try again/i }));

    // The whole point of "Try again": the fetch that actually failed must run
    // again. Re-loading only the children list would leave the medication /
    // appointment / court-date lists empty and silently wrong.
    await waitFor(() => {
      expect(api.entities.Medication.filter).toHaveBeenCalledTimes(2);
    });

    // ...and the recovered screen shows the real record, not an empty state.
    expect(await screen.findByText('1 active')).toBeInTheDocument();
    expect(screen.queryByText(/Couldn't load these records/i)).not.toBeInTheDocument();
  });

  it('shows the failure again — never an empty screen — if the retry also fails', async () => {
    api.entities.Medication.filter.mockRejectedValue(new Error('still down'));

    const user = userEvent.setup();
    render(<Home />);

    await screen.findByText(/Couldn't load these records/i);
    await user.click(screen.getByRole('button', { name: /Try again/i }));

    await waitFor(() => {
      expect(api.entities.Medication.filter).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText(/Couldn't load these records/i)).toBeInTheDocument();
  });
});
