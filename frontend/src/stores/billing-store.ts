import { create } from 'zustand';
import { type PlanLimitDetailsDto } from '@/shared';

export interface BillingStoreState {
  upgradeModalOpen: boolean;
  limitMessage: string | null;
  limitDetails: PlanLimitDetailsDto | null;
  openUpgradePrompt: (message?: string | null, details?: PlanLimitDetailsDto | null) => void;
  closeUpgradePrompt: () => void;
}

export const useBillingStore = create<BillingStoreState>()((set) => ({
  upgradeModalOpen: false,
  limitMessage: null,
  limitDetails: null,
  openUpgradePrompt: (message = null, details = null) => {
    set({
      upgradeModalOpen: true,
      limitMessage: message,
      limitDetails: details,
    });
  },
  closeUpgradePrompt: () => {
    set({
      upgradeModalOpen: false,
      limitMessage: null,
      limitDetails: null,
    });
  },
}));
