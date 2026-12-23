export type DeleteSiteReason = 'error' | 'demolition' | 'sell';

export type PdlDeletionChoice = 'dissociate' | 'delete';

export interface PdlDeletionPlan {
  toDissociate: string[];
  toDelete: string[];
}
