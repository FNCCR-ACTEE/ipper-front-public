import { TunnelStep } from '@shared/components/tunnel-stepper/tunnel-step.model';

const REASON_STEP: TunnelStep = {
  label: 'Motif de suppression',
  tooltip: {
    title: 'Motif de suppression',
    description: 'Indiquez le motif de suppression',
  },
};
const LINKED_PDLS_STEP: TunnelStep = {
  label: 'PDL rattachés',
  tooltip: {
    title: 'Gestion des PDL rattachés avant suppression',
    description: 'Choisissez le devenir des PDL rattachés',
  },
};
const FINAL_DELETION_STEP: TunnelStep = {
  label: 'Suppression définitive',
  tooltip: {
    title: 'Récapitulatif',
    description: 'Vérifiez le récapitulatif avant de valider définitivement',
  },
};

export const DELETE_SITE_TUNNEL_STEPS_WITH_PDLS: readonly TunnelStep[] = [
  REASON_STEP,
  LINKED_PDLS_STEP,
  FINAL_DELETION_STEP,
];

export const DELETE_SITE_TUNNEL_STEPS_WITHOUT_PDLS: readonly TunnelStep[] = [
  REASON_STEP,
  FINAL_DELETION_STEP,
];
