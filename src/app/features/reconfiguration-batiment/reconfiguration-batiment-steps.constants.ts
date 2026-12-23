import { TunnelStep } from '@shared/components/tunnel-stepper/tunnel-step.model';

export const RECONFIGURATION_BATIMENT_STEPS: readonly TunnelStep[] = [
  {
    label: 'Bâtiments et RNB',
    tooltip: {
      title: 'Modifications des bâtiments et RNB',
      description: 'Ajoutez, dissociez ou supprimez des bâtiments et des RNB',
    },
  },
  {
    label: 'Informations des bâtiments',
    tooltip: {
      title: 'Informations des bâtiments',
      description: 'Renseignez et vérifiez les caractéristiques des bâtiments concernés',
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
