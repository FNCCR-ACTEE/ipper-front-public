import { computed, Signal, signal, WritableSignal } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { User, UserRole } from '@domains/authentication/authentication.models';
import { OP, OrganizationVerificationResponse, TypeOP } from '@domains/op/op.models';
import { TunnelStep } from '@shared/components/tunnel-stepper/tunnel-step.model';
import {
  DetectedOrganisme,
  FirstConnectionTunnelState,
  JourneyType,
  MailtoType,
  RolePermission,
} from './first-connection-tunnel.models';
import { firstConnectionTunnelSteps } from '../first-connection-tunnel-steps.constants';

// --- User ---

export const MOCK_PENDING_USER: User = {
  id: 'fc-user-001',
  email: 'jean.dupont@modernisation.gouv.fr',
  isActive: false,
  isPending: true,
  created_at: '2026-02-20T10:00:00Z',
  proconnectSiret: '11000201100044',
  prenom: 'Jean',
  nom: 'Dupont',
  roles: [],
};

// --- OP ---

export const MOCK_KNOWN_OP: OP = {
  id: '110002011',
  nom: 'COMMUNE DE PARIS',
  typeOp: TypeOP.COMMUNE,
  children: [],
};

export const MOCK_PUBLIC_OP_EXTERNAL: OP = {
  id: '110002011',
  nom: 'MINISTERE DE LA DEFENSE',
  typeOp: TypeOP.AUTRE,
  children: [],
};

export const MOCK_PRIVATE_ENTITY_OP: OP = {
  id: '479766842',
  nom: 'SOCIETE GENERALE SA',
  typeOp: TypeOP.AUTRE,
  children: [],
};

// --- API Responses ---

export const MOCK_VERIFICATION_KNOWN_OP: OrganizationVerificationResponse = {
  status: 'known_op',
  opName: 'COMMUNE DE PARIS',
  type: 'public',
  source: 'database',
  siren: '110002011',
};

export const MOCK_VERIFICATION_PUBLIC_OP_EXTERNAL: OrganizationVerificationResponse = {
  status: 'public_op_external',
  opName: 'MINISTERE DE LA DEFENSE',
  type: 'public',
  source: 'external_api',
  siren: '110002011',
};

export const MOCK_VERIFICATION_PRIVATE_ENTITY: OrganizationVerificationResponse = {
  status: 'private_entity',
  opName: 'SOCIETE GENERALE SA',
  type: 'private',
  source: 'external_api',
  siren: '479766842',
};

export const MOCK_VERIFICATION_NOT_FOUND: OrganizationVerificationResponse = {
  status: 'not_found',
  opName: '',
  type: null,
  source: 'external_api',
  siren: '000000000',
};

// --- Role permissions ---

export const MOCK_ROLE_PERMISSIONS: RolePermission[] = [
  {
    label: 'Consulter et compléter les données, selon vos droits',
    allowedForMember: true,
  },
  {
    label: 'Gérer les accès des membres',
    allowedForMember: false,
  },
  {
    label: 'Autoriser la récupération automatique des consommations Enedis',
    allowedForMember: false,
  },
];

// --- Tunnel States ---

function buildTunnelState(
  journeyType: JourneyType,
  op: OP | null,
  overrides?: Partial<FirstConnectionTunnelState>,
): FirstConnectionTunnelState {
  return {
    step: 1,
    totalSteps: 3,
    isLoading: false,
    op,
    error: null,
    selectedRole: null,
    journeyType,
    verificationSource: 'database',
    sirenListToInvite: [],
    sirenVerified: false,
    verifyingSirenIndexes: [],
    rawSirenList: [],
    verifDroitFormValid: false,
    manageDescendants: null,
    declarationEnfants: {
      opId: null,
      declarationValidee: false,
      status: null,
    },
    hasChildren: false,
    unknownPublicOpDemandeStatus: 'none',
    unknownPublicOpOrganisme: null,
    pendingDemandeCreatedAt: null,
    ...overrides,
  };
}

export const MOCK_STATE_KNOWN_OP: FirstConnectionTunnelState = buildTunnelState(
  'known_op',
  MOCK_KNOWN_OP,
);

export const MOCK_STATE_PUBLIC_OP_EXTERNAL: FirstConnectionTunnelState = buildTunnelState(
  'public_op_external',
  MOCK_PUBLIC_OP_EXTERNAL,
  { verificationSource: 'external_api', totalSteps: 1 },
);

export const MOCK_STATE_PRIVATE_ENTITY: FirstConnectionTunnelState = buildTunnelState(
  'private_entity',
  MOCK_PRIVATE_ENTITY_OP,
  { verificationSource: 'external_api', totalSteps: 1 },
);

export const MOCK_STATE_NOT_FOUND: FirstConnectionTunnelState = buildTunnelState(
  'not_found',
  null,
  {
    verificationSource: 'external_api',
    error:
      "Le SIREN de votre organisation n'a pas été trouvé. Veuillez contacter le support.",
  },
);

// --- Mock Facade for Tests ---

export interface MockTunnelFacade {
  step: WritableSignal<number>;
  user: WritableSignal<User | null>;
  op: WritableSignal<OP | null>;
  journeyType: WritableSignal<JourneyType | null>;
  hasStepFlow: WritableSignal<boolean>;
  steps: WritableSignal<readonly TunnelStep[]>;
  isStepperShown: WritableSignal<boolean>;
  isLastStep: WritableSignal<boolean>;
  isLastActionableStep: WritableSignal<boolean>;
  canProceed: WritableSignal<boolean>;
  canGoBack: WritableSignal<boolean>;
  canValidate: WritableSignal<boolean>;
  selectedRole: WritableSignal<UserRole | null>;
  cguAccepted: WritableSignal<boolean>;
  isSuccess: WritableSignal<boolean>;
  isLoading: WritableSignal<boolean>;
  isSendingInvitations: WritableSignal<boolean>;
  isSubmitting: WritableSignal<boolean>;
  proconnectSiren: WritableSignal<string>;
  proconnectSiret: WritableSignal<string>;
  isPrivateOrganisme: WritableSignal<boolean>;
  organismList: WritableSignal<OP[]>;
  sirenSearchVisibility: WritableSignal<boolean>;
  error: WritableSignal<string | null>;
  firstConnectionError: WritableSignal<string | null>;
  manageDescendants: WritableSignal<boolean | null>;
  showDeclarationCta: WritableSignal<boolean>;
  hasChildren: WritableSignal<boolean>;
  permissions: WritableSignal<RolePermission[]>;
  unknownOpRequestPending: WritableSignal<boolean>;
  unknownPublicOpDemandeStatus: WritableSignal<'none' | 'pending' | 'refused'>;
  detectedOrganisme: Signal<DetectedOrganisme>;
  cguForm?: FieldTree<boolean>;
  goToNext(): void;
  goToPrevious(): void;
  goToStep(step: number): void;
  activateAndAttachRole(): void;
  logout(): void;
  sendUnknownPublicOpRequest(): Promise<void>;
  demandeSentLabel: WritableSignal<string | null>;
  selectRole(role: UserRole): void;
  openOpSelection(): void;
  configureFavorites(): void;
  sendInvitations(emails: string[]): Promise<string[]>;
  contactSupport(mailtoType: MailtoType): void;
  verifySiren(value: string): void;
  showSearch(): void;
  removeOp(index: number): void;
  setManageDescendants(manage: boolean): void;
  goToConfiguration(): void;
}

export function buildMockFacade(overrides?: {
  journeyType?: JourneyType;
  op?: OP | null;
}): MockTunnelFacade {
  const journey = overrides?.journeyType ?? 'known_op';
  const op = signal<OP | null>(overrides?.op ?? MOCK_KNOWN_OP);
  const proconnectSiren = signal('110 002 011');

  return {
    step: signal(1),
    user: signal<User | null>(MOCK_PENDING_USER),
    op,
    journeyType: signal<JourneyType | null>(journey),
    hasStepFlow: signal(journey === 'known_op'),
    steps: signal(firstConnectionTunnelSteps(journey, false)),
    isStepperShown: signal(journey === 'known_op'),
    isLastStep: signal(false),
    isLastActionableStep: signal(false),
    canProceed: signal(true),
    canGoBack: signal(false),
    canValidate: signal(false),
    selectedRole: signal<UserRole | null>(null),
    cguAccepted: signal(false),
    isSuccess: signal(false),
    isLoading: signal(false),
    isSendingInvitations: signal(false),
    isSubmitting: signal(false),
    proconnectSiren,
    proconnectSiret: signal('110 002 011 000 44'),
    isPrivateOrganisme: signal(false),
    organismList: signal<OP[]>([]),
    sirenSearchVisibility: signal(false),
    error: signal<string | null>(null),
    firstConnectionError: signal<string | null>(null),
    manageDescendants: signal<boolean | null>(null),
    showDeclarationCta: signal(false),
    hasChildren: signal(false),
    permissions: signal<RolePermission[]>(MOCK_ROLE_PERMISSIONS),
    unknownOpRequestPending: signal(false),
    unknownPublicOpDemandeStatus: signal('none'),
    demandeSentLabel: signal<string | null>(null),
    detectedOrganisme: computed(() => ({
      nom: op()?.nom ?? '',
      siren: proconnectSiren(),
    })),
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    goToNext() {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    goToPrevious() {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    goToStep(_step: number) {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    activateAndAttachRole() {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    logout() {},
    sendUnknownPublicOpRequest() {
      return Promise.resolve();
    },
    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    selectRole(_role: UserRole) {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    openOpSelection() {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    configureFavorites() {},
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    sendInvitations(_emails: string[]) {
      return Promise.resolve([]);
    },
    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    contactSupport(_mailtoType: MailtoType) {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    verifySiren(_value: string) {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    showSearch() {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    removeOp(_index: number) {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    setManageDescendants(_manage: boolean) {},
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    goToConfiguration() {},
  };
}
