/**
 * Tests for LotWorkspaceModal:
 *  - lists the lots and opens the lot that needs work first
 *  - opens the current step's form, keeps locked steps closed with a reason
 *  - switching lots shows that lot's steps
 *  - opens a requested step, and shows Go to Yard for a ready lot
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { vi } from 'vitest';

vi.mock('../services/api', () => ({
  auctionsApi: { getLifecycle: vi.fn(), updateLotOutcome: vi.fn() },
}));
vi.mock('../ui/NormalModal', () => ({
  default: ({ open, title, children, actions }) =>
    open ? (
      <div>
        <h1>{title}</h1>
        {children}
        {actions}
      </div>
    ) : null,
}));
vi.mock('../components/auction-management/lifecycle/LotOutcomeFields', () => ({
  default: () => <div>outcome-fields</div>,
}));
vi.mock('../components/auction-management/lifecycle/LotPaymentPanel', () => ({
  default: () => <div>payment-panel</div>,
}));
vi.mock('../components/auction-management/lifecycle/LotDeliveryPanel', () => ({
  default: () => <div>delivery-panel</div>,
}));
vi.mock('../components/auction-management/lifecycle/LotGatePassPanel', () => ({
  default: () => <div>gate-pass-panel</div>,
}));
vi.mock('../components/auction-management/lifecycle/LotRcmPanel', () => ({
  default: () => <div>rcm-panel</div>,
}));
vi.mock('../components/authorization-letters/AuthorizationLetterStatus', () => ({
  default: () => <div>auth-letter-status</div>,
}));

import { auctionsApi } from '../services/api';
import LotWorkspaceModal from '../components/auction-management/lifecycle/LotWorkspaceModal';

const step = (key, label, action, state, extra = {}) => ({
  key,
  label,
  action,
  state,
  optional: key === 'RCM',
  ...extra,
});

const unpaidLot = {
  _id: 'lot-1',
  lotNumber: '1',
  lotName: 'Trucks',
  outcomeStatus: 'DEAL_DONE',
  editable: false,
  payment: { paymentStatus: 'NOT_PAID' },
  nextStep: { key: 'PAYMENT', label: 'Record payment', action: 'UPDATE_PAYMENT' },
  readyForYard: false,
  yardBlockedReason: 'Lot must be fully paid before parking in yard',
  journey: [
    step('LOT_STATUS', 'Update lot status', 'UPDATE_LOT_STATUS', 'DONE'),
    step('PAYMENT', 'Record payment', 'UPDATE_PAYMENT', 'CURRENT'),
    step('DELIVERY', 'Delivery details', 'UPDATE_DELIVERY', 'LOCKED', {
      lockedReason: 'Needs full payment',
    }),
    step('GATE_PASS', 'Gate pass', 'ADD_GATE_PASS', 'LOCKED', {
      lockedReason: 'Needs full payment',
    }),
    step('RCM', 'RCM detail', 'ADD_RCM', 'PENDING'),
  ],
};

const readyLot = {
  _id: 'lot-2',
  lotNumber: '2',
  lotName: 'Cars',
  outcomeStatus: 'DEAL_DONE',
  editable: false,
  payment: { paymentStatus: 'PAID' },
  nextStep: { key: 'READY_FOR_YARD', label: 'Ready to park in yard', action: null },
  readyForYard: true,
  journey: [
    step('LOT_STATUS', 'Update lot status', 'UPDATE_LOT_STATUS', 'DONE'),
    step('PAYMENT', 'Record payment', 'UPDATE_PAYMENT', 'DONE'),
    step('DELIVERY', 'Delivery details', 'UPDATE_DELIVERY', 'DONE'),
    step('GATE_PASS', 'Gate pass', 'ADD_GATE_PASS', 'DONE'),
    step('RCM', 'RCM detail', 'ADD_RCM', 'PENDING'),
  ],
};

const renderModal = (props = {}) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LotWorkspaceModal open onClose={() => {}} auctionId="a1" {...props} />
    </QueryClientProvider>,
  );
};

describe('LotWorkspaceModal', () => {
  beforeEach(() => {
    auctionsApi.getLifecycle.mockResolvedValue({
      data: { auction: { auctionNumber: 'A-100' }, lots: [unpaidLot, readyLot] },
    });
  });

  it('opens the lot that needs work and shows its current step form', async () => {
    renderModal();
    expect(await screen.findByText('payment-panel')).toBeInTheDocument();
    expect(screen.getByText('Auction A-100 — lot steps')).toBeInTheDocument();
    expect(screen.getByText('Next: Record payment')).toBeInTheDocument();
    expect(screen.queryByText('delivery-panel')).toBeNull();
  });

  it('keeps locked steps closed and shows why', async () => {
    renderModal();
    await screen.findByText('payment-panel');
    expect(screen.getAllByText('Needs full payment')).toHaveLength(2);
    fireEvent.click(screen.getByText(/3\. Delivery details/));
    expect(screen.queryByText('delivery-panel')).toBeNull();
  });

  it('switches to another lot and offers Go to Yard when it is ready', async () => {
    const onGoToYard = vi.fn();
    renderModal({ onGoToYard });
    await screen.findByText('payment-panel');
    fireEvent.click(screen.getByText('Lot 2 — Cars'));
    await waitFor(() => expect(screen.queryByText('payment-panel')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: 'Go to Yard' }));
    expect(onGoToYard).toHaveBeenCalled();
  });

  it('opens the requested step for the requested lot', async () => {
    renderModal({ initialLotId: 'lot-1', initialAction: 'ADD_RCM' });
    expect(await screen.findByText('rcm-panel')).toBeInTheDocument();
    expect(screen.queryByText('payment-panel')).toBeNull();
  });
});
