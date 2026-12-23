import { computed, inject, signal } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { User, USER_ROLE, UserRole } from '@domains/authentication/authentication.models';
import { formatShortDate, formatTime, Tools } from '@shared/tools/tools';
import { AdminDemandesAjoutApiService } from '@domains/admin/demandes-ajout/demandes-ajout.api';
import { DEMANDE_ACCES_STATUT } from '@domains/admin/demandes-acces/demandes-acces.models';
import {
  DEMANDE_CREATION_OP_STATUT,
  DemandeCreationOpState,
} from '@domains/admin/demandes-ajout/demandes-ajout.models';
import { OpApiService } from '@domains/op/op.api';
import { DemandeAccesPayload, OP, VerifiedOp } from '@domains/op/op.models';
import { ResolveUserOpUseCase } from '@domains/op/use-cases/resolveUserOp.usecase';
import { ContactFacade } from '@features/contact/contact.facade';
import {
  DetectedOrganisme,
  FirstConnectionTunnelState,
  RolePermission,
  UnknownPublicOpDemandeResolution,
  UnknownPublicOpDemandeStatus,
} from './models/first-connection-tunnel.models';
import { firstConnectionTunnelSteps } from './first-connection-tunnel-steps.constants';

const initialState: FirstConnectionTunnelState = {
  step: 1,
  totalSteps: 4,
  isLoading: false,
  op: null,
  error: null,
  selectedRole: null,
  journeyType: null,
  verificationSource: null,
  rawSirenList: [],
  sirenVerified: false,
  verifyingSirenIndexes: [],
  sirenListToInvite: [],
  verifDroitFormValid: false,
  manageDescendants: null,
  hasChildren: false,
  unknownPublicOpDemandeStatus: 'none',
  unknownPublicOpOrganisme: null,
  pendingDemandeCreatedAt: null,
  declarationEnfants: {
    opId: null,
    declarationValidee: false,
    status: null,
  },
};

export const FirstConnectionTunnelStore = signalStore(
  withState(initialState),
  withProps(() => ({
    _authStore: inject(AuthenticationStore),
    _opApiService: inject(OpApiService),
    _demandesAjoutApi: inject(AdminDemandesAjoutApiService),
    _contactFacade: inject(ContactFacade),
    _resolveUserOpUseCase: inject(ResolveUserOpUseCase),
    cguAccepted: signal(false),
  })),
  withComputed((store) => ({
    user: store._authStore.connectedUser,
    isSuccess: store._authStore.firstConnectionSuccess,
    firstConnectionError: store._authStore.firstConnectionError,
    isPrivateOrganisme: computed(() => store.journeyType() === 'private_entity'),
  })),
  withComputed((store) => ({
    canProceed: computed(() => {
      if (store.journeyType() === 'private_entity' && store.step() === 2) {
        return (
          !store.isLoading() &&
          store.sirenVerified() &&
          store.sirenListToInvite().length > 0 &&
          store.sirenListToInvite().every((result) => result.status === 'found')
        );
      }
      if (store.journeyType() === 'known_op' && store.step() === 2) {
        return store.selectedRole() !== null;
      }
      return store.step() < store.totalSteps() && !store.isLoading();
    }),
    canGoBack: computed(() => store.step() > 1),
    isLastStep: computed(() => store.step() === store.totalSteps()),
    isLastActionableStep: computed(() => {
      if (
        store.journeyType() === 'known_op' &&
        !store.hasChildren() &&
        store.step() === 2
      ) {
        return true;
      } else {
        return store.step() === store.totalSteps() - 1;
      }
    }),
    canValidate: computed(() => {
      if (store.isPrivateOrganisme()) {
        return store.verifDroitFormValid() && store.cguAccepted();
      } else if (store.journeyType() === 'known_op' && !store.hasChildren()) {
        return store.selectedRole() !== null && store.cguAccepted();
      } else {
        return (
          store.selectedRole() !== null &&
          store.manageDescendants() !== null &&
          store.cguAccepted()
        );
      }
    }),
    proconnectSiren: computed(() => {
      return Tools.formatSiren(store.user()?.proconnectSiret || '');
    }),
    proconnectSiret: computed(() => {
      return Tools.formatSiret(store.user()?.proconnectSiret ?? '');
    }),
    publicOpExternalMailtoLink: computed(() => {
      const user = store.user();
      const op = store.op();
      return store._contactFacade.createUnknownOpMailtoLink({
        raisonSociale: op?.nom ?? '',
        siren: Tools.getSirenFromSiret(user?.proconnectSiret ?? ''),
        siret: user?.proconnectSiret ?? '',
        prenom: user?.prenom ?? '',
        nom: user?.nom ?? '',
        email: user?.email ?? '',
      });
    }),
    privateEntityMailtoLink: computed(() => {
      const user = store.user();
      const op = store.op();
      return store._contactFacade.createPrivateEntityMailtoLink({
        raisonSociale: op?.nom ?? '',
        siren: Tools.getSirenFromSiret(user?.proconnectSiret ?? ''),
        siret: user?.proconnectSiret ?? '',
        prenom: user?.prenom ?? '',
        nom: user?.nom ?? '',
        email: user?.email ?? '',
      });
    }),
    unknownPrivateEntityMailToLink: computed(() => {
      const user = store.user();
      const op = store.op();
      return store._contactFacade.createUnknownPrivateEntityMailtoLink({
        raisonSociale: op?.nom ?? '',
        siren: Tools.getSirenFromSiret(user?.proconnectSiret ?? ''),
        prenom: user?.prenom ?? '',
        nom: user?.nom ?? '',
        email: user?.email ?? '',
      });
    }),
    demandeSentLabel: computed(() => {
      const createdAt = store.pendingDemandeCreatedAt();
      const time = formatTime(createdAt);
      if (!createdAt || !time) return null;
      const isToday = new Date(createdAt).toDateString() === new Date().toDateString();
      return isToday
        ? `Aujourd'hui à ${time}`
        : `Le ${formatShortDate(createdAt)} à ${time}`;
    }),
    hasStepFlow: computed(
      () =>
        store.journeyType() === 'known_op' ||
        (store.journeyType() === 'private_entity' && store.step() < 4),
    ),
    steps: computed(() =>
      firstConnectionTunnelSteps(store.journeyType(), store.hasChildren()),
    ),
    showDeclarationCta: computed(() => {
      return (
        store.manageDescendants() &&
        store.declarationEnfants().status === null &&
        store.selectedRole() === USER_ROLE.ADMIN
      );
    }),
    permissions: computed<RolePermission[]>(() => {
      const list: RolePermission[] = [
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
      if (store.hasChildren()) {
        list.push({
          label: 'Déclarer / modifier la liste des collectivités adhérentes',
          allowedForMember: false,
        });
      }
      return list;
    }),
    sortedSirenResults: computed(() =>
      store
        .sirenListToInvite()
        .map((result, index) => ({ result, index }))
        .sort(
          (a, b) =>
            Number(a.result.status === 'found') - Number(b.result.status === 'found'),
        ),
    ),
    verifiedSirenCount: computed(
      () => store.sirenListToInvite().filter((r) => r.status === 'found').length,
    ),
    unknownSirenCount: computed(
      () => store.sirenListToInvite().filter((r) => r.status === 'error').length,
    ),
    formattedSirenList: computed(() =>
      store
        .sirenListToInvite()
        .filter((result) => result.status === 'found')
        .map((result) => ({ ...result.op, id: result.op.id || result.siren })),
    ),
  })),
  withComputed((store) => ({
    /** Organisme renvoyé par l'API de suivi de demande, sinon celui résolu au chargement. */
    detectedOrganisme: computed<DetectedOrganisme>(() => {
      const organisme = store.unknownPublicOpOrganisme();
      return organisme
        ? { nom: organisme.nom, siren: Tools.formatSiren(organisme.siren) }
        : { nom: store.op()?.nom ?? '', siren: store.proconnectSiren() };
    }),
  })),
  withMethods((store) => ({
    removeOp: (index: number): void => {
      const opList = store.sirenListToInvite();
      const remaining = opList.filter((op, i) => i !== index);
      patchState(store, {
        sirenListToInvite: remaining,
        rawSirenList: remaining.map((result) => result.siren),
        // Les index en cours de vérification suivent le décalage des lignes.
        verifyingSirenIndexes: store
          .verifyingSirenIndexes()
          .filter((i) => i !== index)
          .map((i) => (i > index ? i - 1 : i)),
      });
    },
  })),
  withMethods((store) => ({
    checkDeclarationEnfant: async (opId: string): Promise<void> => {
      const declarationEnfants = await store._opApiService.checkDeclarationEnfants(opId);
      patchState(store, { declarationEnfants: declarationEnfants });
    },
    loadOp: async (user: User): Promise<void> => {
      const { op, journeyType, source } = await store._resolveUserOpUseCase.execute(user);
      patchState(store, {
        journeyType,
        verificationSource: source,
        hasChildren: op ? op.children.length > 0 : false,
      });

      if (journeyType === 'not_found') {
        patchState(store, {
          error:
            "Le SIREN de votre organisation n'a pas été trouvé. Veuillez contacter le support.",
          isLoading: false,
          op: null,
        });
        return;
      }

      let resolvedJourney = journeyType;
      let resolvedOp = op;
      let demandeStatus: UnknownPublicOpDemandeStatus = 'none';
      if (journeyType === 'public_op_external') {
        try {
          const resolution = await resolveUnknownPublicOpDemande(
            store._demandesAjoutApi,
            store._opApiService,
            user,
            op,
          );
          demandeStatus = resolution.status;
          patchState(store, {
            unknownPublicOpOrganisme: resolution.organisme,
            pendingDemandeCreatedAt: resolution.requestedAt,
          });
          if (resolution.referencedOp) {
            resolvedJourney = 'known_op';
            resolvedOp = resolution.referencedOp;
            demandeStatus = 'none';
          }
        } catch (error) {
          console.error(error);
          patchState(store, {
            op,
            isLoading: false,
            totalSteps: 1,
            error:
              "Le statut de votre demande n'a pas pu être récupéré. Merci de réessayer.",
          });
          return;
        }
      }

      patchState(store, {
        journeyType: resolvedJourney,
        op: resolvedOp,
        hasChildren: resolvedOp ? resolvedOp.children.length > 0 : false,
        isLoading: false,
        unknownPublicOpDemandeStatus: demandeStatus,
        // Le parcours public_op_external n'a pas d'étapes : une seule page d'information.
        totalSteps: resolvedJourney === 'public_op_external' ? 1 : 4,
      });
    },
    verifySirenList: async (value: string[]): Promise<void> => {
      patchState(store, { isLoading: true });
      const sirenList = value.map((siren) => siren.replaceAll(' ', ''));
      try {
        const response = await store._opApiService.verifyOrganizationList(sirenList);
        patchState(store, {
          rawSirenList: sirenList,
          sirenListToInvite: response,
          sirenVerified: true,
          isLoading: false,
        });
      } catch (e) {
        console.error(e);
        patchState(store, {
          isLoading: false,
          error: 'La vérification des SIREN a échoué. Merci de réessayer.',
        });
      }
    },
    editSirenList: (): void => {
      patchState(store, {
        rawSirenList: store.sirenListToInvite().map((result) => result.siren),
        sirenVerified: false,
      });
    },
    /**
     * Renvoie le SIREN (normalisé) déjà listé qui a entraîné le retrait de la ligne
     * corrigée, ou `null` si la ligne n'a pas été retirée.
     */
    correctSiren: async (index: number, siren: string): Promise<string | null> => {
      if (store.verifyingSirenIndexes().includes(index)) {
        return null;
      }
      // La ligne est suivie par référence : un removeOp pendant l'appel décale les index.
      const target = store.sirenListToInvite()[index];
      if (!target) {
        return null;
      }
      if (
        target.status === 'error' &&
        isSirenElsewhere(store.sirenListToInvite(), target, siren)
      ) {
        store.removeOp(index);
        return Tools.normalizeSiren(siren);
      }
      let tracked = target;
      patchState(store, {
        verifyingSirenIndexes: [...store.verifyingSirenIndexes(), index],
      });
      try {
        const [result] = await store._opApiService.verifyOrganizationList([siren]);
        if (result?.status !== 'found' || target.status !== 'error') {
          return null;
        }
        const list = store.sirenListToInvite();
        if (!list.includes(target)) {
          return null;
        }
        if (isSirenElsewhere(list, target, result.siren)) {
          store.removeOp(list.indexOf(target));
          return Tools.normalizeSiren(result.siren);
        }
        const updated = list.map((item) => (item === target ? result : item));
        tracked = result;
        patchState(store, {
          sirenListToInvite: updated,
          rawSirenList: updated.map((item) => item.siren),
        });
        return null;
      } catch (e) {
        console.error(e);
        return null;
      } finally {
        const current = store.sirenListToInvite().indexOf(tracked);
        patchState(store, {
          verifyingSirenIndexes: store
            .verifyingSirenIndexes()
            .filter((i) => i !== current),
        });
      }
    },
    nextStep(): void {
      if (store.step() < store.totalSteps()) {
        if (
          store.journeyType() === 'known_op' &&
          !store.hasChildren() &&
          store.step() === 2
        ) {
          patchState(store, { step: 4 });
        } else {
          patchState(store, { step: store.step() + 1 });
        }
      }
    },
    previousStep(): void {
      if (store.step() > 1) {
        patchState(store, { step: store.step() - 1 });
      }
    },
    goToStep: (step: number): void => {
      patchState(store, { step: step });
    },
    setSelectedRole(role: UserRole): void {
      patchState(store, { selectedRole: role });
    },
    setManageDescendants: (manage: boolean): void => {
      patchState(store, { manageDescendants: manage });
    },
    storeVerifDroitValidity: (isValid: boolean): void => {
      patchState(store, { verifDroitFormValid: isValid });
    },
    markUnknownPublicOpDemandePending(): void {
      patchState(store, { unknownPublicOpDemandeStatus: 'pending' });
    },
    requestUnknownPublicOp: async (): Promise<void> => {
      const user = store.user();
      const siren = Tools.getSirenFromSiret(user?.proconnectSiret ?? '');
      const nom = store.op()?.nom ?? '';
      if (!user || siren.length === 0) {
        throw new Error("Le SIREN de l'organisme est introuvable.");
      }
      const demande = await store._demandesAjoutApi.createDemandeCreationOp({
        siren,
        nom,
        source: store.verificationSource() ?? 'external_api',
        requestedById: user.id,
        requestedByEmail: user.email,
        requestedByPrenom: user.prenom,
        requestedByNom: user.nom,
      });
      patchState(store, { pendingDemandeCreatedAt: demande.requestedAt });
    },
    postVerification: (droitsValues: DemandeAccesPayload[]): Promise<void> =>
      store._opApiService.demandeAcces(droitsValues, store.cguAccepted()),
    async loadPendingDemandeDate(): Promise<void> {
      try {
        const demandes = await store._opApiService.getMyDemandesAcces();
        const latest = demandes
          .filter((d) => d.status === DEMANDE_ACCES_STATUT.PENDING)
          .map((d) => d.createdAt)
          .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];
        patchState(store, { pendingDemandeCreatedAt: latest ?? null });
      } catch (e) {
        console.error(e);
        patchState(store, { pendingDemandeCreatedAt: null });
      }
    },
  })),
  withHooks((store) => ({
    onInit(): void {
      const user = store.user();
      if (user !== null) {
        store.loadOp(user);
      }
    },
  })),
);

/** Indique si `siren` figure déjà sur une ligne autre que `target`. */
function isSirenElsewhere(
  list: VerifiedOp[],
  target: VerifiedOp,
  siren: string,
): boolean {
  const normalized = Tools.normalizeSiren(siren);
  return list.some(
    (item) => item !== target && Tools.normalizeSiren(item.siren) === normalized,
  );
}

async function resolveUnknownPublicOpDemande(
  api: AdminDemandesAjoutApiService,
  opApi: OpApiService,
  user: User,
  fallbackOp: OP | null,
): Promise<UnknownPublicOpDemandeResolution> {
  const demande = await api.getDemandeCreationOpState();
  const organisme = demande ? { nom: demande.nom, siren: demande.siren } : null;
  const status = creationDemandeOutcome(demande);
  if (status !== 'accepted') {
    return {
      status,
      referencedOp: null,
      organisme,
      requestedAt: status === 'none' ? null : (demande?.requestedAt ?? null),
    };
  }

  const siren = Tools.normalizeSiren(
    demande?.siren ?? Tools.getSirenFromSiret(user.proconnectSiret),
  );
  let referencedOp = fallbackOp;
  try {
    referencedOp = await opApi.getOp(siren);
  } catch (error) {
    console.error(error);
  }
  return { status: 'none', referencedOp, organisme: null, requestedAt: null };
}

function creationDemandeOutcome(
  demande: DemandeCreationOpState | null,
): UnknownPublicOpDemandeStatus | 'accepted' {
  switch (demande?.state) {
    case DEMANDE_CREATION_OP_STATUT.PENDING:
      return 'pending';
    case DEMANDE_CREATION_OP_STATUT.REFUSED:
      return 'refused';
    case DEMANDE_CREATION_OP_STATUT.ACCEPTED:
      return 'accepted';
    default:
      return 'none';
  }
}
