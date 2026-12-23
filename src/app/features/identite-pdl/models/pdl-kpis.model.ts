export type PdlKpiCardId = 'consumption' | 'last-reading';

export interface PdlKpiEquivalenceViewModel {
  value: number;
  unit: string;
  tooltip: string;
}

export interface PdlKpiCardViewModel {
  id: PdlKpiCardId;
  title: string;
  value: number;
  displayValue?: string;
  unit: string;
  footer?: string;
  equivalence?: PdlKpiEquivalenceViewModel;
}

export interface PdlKpisViewModel {
  cards: PdlKpiCardViewModel[];
  isLoading: boolean;
  currentYear: number;
  hasError: boolean;
  /** Le référentiel de conversion a échoué pour une énergie qui aurait une équivalence. */
  equivalenceUnavailable: boolean;
}
