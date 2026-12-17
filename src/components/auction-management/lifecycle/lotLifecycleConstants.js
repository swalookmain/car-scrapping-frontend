export const LOT_OUTCOME_OPTIONS = ['PENDING', 'DEAL_DONE', 'STA', 'REJECTED', 'LEFT'];

export const LIFECYCLE_ACTIONS = {
  UPDATE_LOT_STATUS: 'UPDATE_LOT_STATUS',
  UPDATE_PAYMENT: 'UPDATE_PAYMENT',
  UPDATE_DELIVERY: 'UPDATE_DELIVERY',
  ADD_GATE_PASS: 'ADD_GATE_PASS',
  ADD_RCM: 'ADD_RCM',
};

export const ACTION_LABELS = {
  [LIFECYCLE_ACTIONS.UPDATE_LOT_STATUS]: 'Update Lot Status',
  [LIFECYCLE_ACTIONS.UPDATE_PAYMENT]: 'Update Payment',
  [LIFECYCLE_ACTIONS.UPDATE_DELIVERY]: 'Update Delivery',
  [LIFECYCLE_ACTIONS.ADD_GATE_PASS]: 'Add Gate Pass',
  [LIFECYCLE_ACTIONS.ADD_RCM]: 'Add RCM Detail',
};

export const OUTCOME_COLORS = {
  PENDING: { bg: '#f5f5f5', color: '#616161' },
  DEAL_DONE: { bg: '#e8f5e9', color: '#2e7d32' },
  STA: { bg: '#fff3e0', color: '#e65100' },
  REJECTED: { bg: '#ffebee', color: '#c62828' },
  LEFT: { bg: '#eceff1', color: '#455a64' },
};

export const PAYMENT_STATUS_COLORS = {
  NOT_PAID: { bg: '#ffebee', color: '#c62828' },
  PARTIALLY_PAID: { bg: '#fff3e0', color: '#e65100' },
  PAID: { bg: '#e8f5e9', color: '#2e7d32' },
};

export const defaultPaymentDueDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
};

export const hasAction = (actions, key) => Array.isArray(actions) && actions.includes(key);

/** One plain-language line per step, shown above its form in the lot workspace */
export const STEP_HELP = {
  [LIFECYCLE_ACTIONS.UPDATE_LOT_STATUS]:
    'Tell us what happened to this lot in the auction. Choose Deal Done if you won it.',
  [LIFECYCLE_ACTIONS.UPDATE_PAYMENT]:
    'Add each payment you make for this lot. Keep going until "Left to pay" reaches 0.',
  [LIFECYCLE_ACTIONS.UPDATE_DELIVERY]:
    'Add the delivery order number and the last date you can lift the vehicles.',
  [LIFECYCLE_ACTIONS.ADD_GATE_PASS]:
    'Upload the gate pass. Vehicles can enter your yard only after this.',
  [LIFECYCLE_ACTIONS.ADD_RCM]:
    'Optional. Add the RCM challan only if it applies to this purchase.',
};

/** Visual style per journey step state (see backend lot-journey.util.ts) */
export const JOURNEY_STATE_STYLES = {
  DONE: { bg: '#e8f5e9', color: '#2e7d32', label: 'Done' },
  CURRENT: { bg: '#e3f2fd', color: '#1565c0', label: 'Next' },
  PENDING: { bg: '#fffde7', color: '#8d6e00', label: 'Available' },
  LOCKED: { bg: '#f5f5f5', color: '#757575', label: 'Locked' },
  NOT_APPLICABLE: { bg: '#eceff1', color: '#78909c', label: 'Not needed' },
};

/** Maps a backend nextStep key to the FlowTrail stage it belongs to */
export const NEXT_STEP_TO_TRAIL_STAGE = {
  LOT_STATUS: 'AUCTION',
  PAYMENT: 'PAYMENT',
  DELIVERY: 'DELIVERY',
  GATE_PASS: 'GATE_PASS',
  READY_FOR_YARD: 'YARD',
};

/** Colour for the "Next step" chip shown in the auction table */
export const NEXT_STEP_COLORS = {
  LOT_STATUS: { bg: '#f5f5f5', color: '#424242' },
  PAYMENT: { bg: '#fff3e0', color: '#e65100' },
  DELIVERY: { bg: '#e3f2fd', color: '#1565c0' },
  GATE_PASS: { bg: '#ede7f6', color: '#4527a0' },
  READY_FOR_YARD: { bg: '#e8f5e9', color: '#2e7d32' },
  ADD_LOTS: { bg: '#f5f5f5', color: '#424242' },
  CLOSED: { bg: '#eceff1', color: '#78909c' },
  CANCELLED: { bg: '#ffebee', color: '#c62828' },
};
