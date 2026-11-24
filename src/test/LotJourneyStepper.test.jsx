/**
 * Tests for LotJourneyStepper:
 *  - locked steps stay visible with their reason
 *  - only the current/available steps offer an action
 *  - "Go to Yard" appears only when the lot is ready for the yard
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import LotJourneyStepper from '../components/auction-management/lifecycle/LotJourneyStepper';

const journey = [
  { key: 'LOT_STATUS', label: 'Update lot status', action: 'UPDATE_LOT_STATUS', state: 'DONE' },
  { key: 'PAYMENT', label: 'Record payment', action: 'UPDATE_PAYMENT', state: 'CURRENT' },
  {
    key: 'DELIVERY',
    label: 'Delivery details',
    action: 'UPDATE_DELIVERY',
    state: 'LOCKED',
    lockedReason: 'Needs full payment',
  },
  {
    key: 'GATE_PASS',
    label: 'Gate pass',
    action: 'ADD_GATE_PASS',
    state: 'LOCKED',
    lockedReason: 'Needs full payment',
  },
];

describe('LotJourneyStepper', () => {
  it('shows locked steps with the reason and no action button', () => {
    render(<LotJourneyStepper journey={journey} onAction={() => {}} />);
    expect(screen.getByText(/Delivery details/)).toBeInTheDocument();
    expect(screen.getAllByText('Needs full payment')).toHaveLength(2);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('calls onAction with the action key of the current step', () => {
    const onAction = vi.fn();
    render(<LotJourneyStepper journey={journey} onAction={onAction} />);
    fireEvent.click(screen.getByRole('button', { name: /Next: Record payment/ }));
    expect(onAction).toHaveBeenCalledWith('UPDATE_PAYMENT');
  });

  it('shows the yard reason while the lot is not ready', () => {
    render(
      <LotJourneyStepper
        journey={journey}
        readyForYard={false}
        yardBlockedReason="Lot must be fully paid before parking in yard"
        onGoToYard={() => {}}
      />,
    );
    expect(
      screen.getByText('Lot must be fully paid before parking in yard'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Go to Yard' })).toBeNull();
  });

  it('offers Go to Yard when the lot is ready', () => {
    const onGoToYard = vi.fn();
    render(<LotJourneyStepper journey={journey} readyForYard onGoToYard={onGoToYard} />);
    fireEvent.click(screen.getByRole('button', { name: 'Go to Yard' }));
    expect(onGoToYard).toHaveBeenCalled();
  });
});
