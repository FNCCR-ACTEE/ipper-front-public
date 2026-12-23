import { TunnelStep } from '@shared/components/tunnel-stepper/tunnel-step.model';
import { JourneyType } from './models/first-connection-tunnel.models';

const IDENTITE_STEP: TunnelStep = {
  label: 'Votre identité',
  tooltip: {
    title: 'Votre identité',
    description: 'Vérifiez votre identité et votre collectivité de rattachement',
  },
};

const ROLE_STEP: TunnelStep = {
  label: 'Votre rôle',
  tooltip: {
    title: 'Votre rôle sur IPPER',
    description: 'Choisissez vos droits d’accès',
  },
};

const COLLECTIVITES_ADHERENTES_STEP: TunnelStep = {
  label: 'Collectivités adhérentes',
  tooltip: {
    title: 'Gestion des collectivités adhérentes',
    description: 'Indiquez si vous gérez le patrimoine de collectivités adhérentes',
  },
};

const COLLECTIVITES_MANDANTES_STEP: TunnelStep = {
  label: 'Vos collectivités',
  tooltip: {
    title: 'Vos collectivités',
    description:
      'Indiquez et vérifiez les collectivités pour lesquelles vous êtes mandataire',
  },
};

const VERIFICATION_DROITS_STEP: TunnelStep = {
  label: 'Droit d’accès',
  tooltip: {
    title: 'Vérification de votre droit d’accès',
    description: 'Confirmez votre relation contractuelle avec chaque collectivité',
  },
};

const KNOWN_OP_TUNNEL_STEPS: readonly TunnelStep[] = [
  IDENTITE_STEP,
  ROLE_STEP,
  COLLECTIVITES_ADHERENTES_STEP,
];

const KNOWN_OP_WITHOUT_CHILDREN_TUNNEL_STEPS: readonly TunnelStep[] = [
  IDENTITE_STEP,
  ROLE_STEP,
];

const PRIVATE_ENTITY_TUNNEL_STEPS: readonly TunnelStep[] = [
  IDENTITE_STEP,
  COLLECTIVITES_MANDANTES_STEP,
  VERIFICATION_DROITS_STEP,
];

export function firstConnectionTunnelSteps(
  journeyType: JourneyType | null,
  hasChildren: boolean,
): readonly TunnelStep[] {
  switch (journeyType) {
    case 'known_op':
      return hasChildren ? KNOWN_OP_TUNNEL_STEPS : KNOWN_OP_WITHOUT_CHILDREN_TUNNEL_STEPS;
    case 'private_entity':
      return PRIVATE_ENTITY_TUNNEL_STEPS;
    default:
      return [];
  }
}
