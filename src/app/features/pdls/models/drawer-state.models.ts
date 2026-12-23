export interface PdlDrawerStoreState {
  isDrawerOpen: boolean;
  isEditDrawerOpen: boolean;
  selectedPdlIdForDrawer: string | number | null;
  editDistribution: boolean;
}
