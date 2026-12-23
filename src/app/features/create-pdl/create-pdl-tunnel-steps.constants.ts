import {
  TYPE_RATTACHEMENT,
  TypeRattachement,
} from '@domains/pdls/models/pdl-type-rattachement.model';
import { TunnelStep } from '@shared/components/tunnel-stepper/tunnel-step.model';

export const CREATE_PDL_TUNNEL_STEPS: readonly TunnelStep[] = [
  {
    label: 'Type d’énergie',
    tooltip: {
      title: 'Type d’énergie',
      description: 'Choisissez l’énergie du point de livraison',
    },
  },
  {
    label: 'Point de livraison',
    tooltip: {
      title: 'Renseigner votre point de livraison',
      description: 'Saisissez et vérifiez le numéro PRM ou PDL du compteur',
    },
  },
  {
    label: 'Rattachement',
    tooltip: {
      title: 'Rattachement',
      description: 'Sélectionnez le ou les sites auxquels rattacher le PDL',
    },
  },
  {
    label: 'Répartition',
    tooltip: {
      title: 'Répartition de la consommation',
      description: 'Répartissez la consommation entre les sites ou les bâtiments',
    },
  },
];

export const CREATE_PDL_ECLAIRAGE_PUBLIC_TUNNEL_STEPS: readonly TunnelStep[] = [
  CREATE_PDL_TUNNEL_STEPS[0],
  CREATE_PDL_TUNNEL_STEPS[1],
  {
    label: 'Rattachement',
    tooltip: {
      title: 'Armoire d’éclairage public',
      description: 'Nommez l’armoire du compteur et placez-la sur la carte',
    },
  },
];

export function createPdlTunnelSteps(
  typeRattachement: TypeRattachement | null,
): readonly TunnelStep[] {
  return typeRattachement === TYPE_RATTACHEMENT.ARMOIRE_ECLAIRAGE
    ? CREATE_PDL_ECLAIRAGE_PUBLIC_TUNNEL_STEPS
    : CREATE_PDL_TUNNEL_STEPS;
}
