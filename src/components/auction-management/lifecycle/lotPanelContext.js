import { createContext } from 'react';

/**
 * When true, the lot panels (payment, delivery, gate pass, RCM) render only their
 * form and skip the per-lot card header. The lot workspace already shows the lot name.
 */
export const LotPanelBareContext = createContext(false);
