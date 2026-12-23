import { TunnelStep } from '@shared/components/tunnel-stepper/tunnel-step.model';

export const DELETE_PDL_TUNNEL_STEPS: readonly TunnelStep[] = [
  {
    label: 'Motif de suppression',
    tooltip: {
      title: 'Motif de suppression',
      description: 'Indiquez le motif de suppression',
    },
  },
  {
    label: 'Suppression définitive',
    tooltip: {
      title: 'Récapitulatif',
      description: 'Vérifiez le récapitulatif avant de valider définitivement',
    },
  },
];
