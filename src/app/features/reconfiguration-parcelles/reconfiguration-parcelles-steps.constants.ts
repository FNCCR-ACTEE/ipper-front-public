import { TunnelStep } from '@shared/components/tunnel-stepper/tunnel-step.model';

export const RECONFIGURATION_PARCELLES_STEPS: readonly TunnelStep[] = [
  {
    label: 'Parcelles',
    tooltip: {
      title: 'Modification des parcelles',
      description: 'Ajoutez ou supprimez des parcelles du site',
    },
  },
  {
    label: 'Identité du site',
    tooltip: {
      title: 'Identité du site',
      description: 'Renseignez le nom, l’adresse principale et l’usage du site',
    },
  },
  {
    label: 'Récapitulatif',
    tooltip: {
      title: 'Résumé des modifications',
      description: 'Vérifiez les modifications avant de valider définitivement',
    },
  },
];
