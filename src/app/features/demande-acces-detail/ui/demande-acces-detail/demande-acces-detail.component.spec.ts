import { provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { OrganisationInfo, UserGeneralInfo } from '@shared/models/user-details.model';
import { DemandeAccesDetailFacade } from '../../demande-acces-detail.facade';
import {
  DemandeRattachementView,
  DemandeTraiteeView,
} from '../../demande-acces-detail.model';
import { DemandeAccesDetailComponent } from './demande-acces-detail.component';

const demande = (id: string, collectivite: string): DemandeRattachementView => ({
  id,
  dateDemandeLabel: '22/08/2026',
  collectivite,
  siren: '243100633',
  responsablePrenom: null,
  responsableNom: null,
  responsableEmail: null,
  contexteMission: null,
  selectedRole: 'editor',
  permissionRows: [],
});

const toulouse = demande('priv-1', 'Toulouse Métropole');
const lille = demande('priv-2', 'Métropole de Lille');
const strasbourg = demande('priv-3', 'Eurométropole de Strasbourg');

const traitee = (
  id: string,
  statut: DemandeTraiteeView['statut'],
  collectivite: string,
): DemandeTraiteeView => ({
  id,
  statut,
  dateTraitementLabel: '13/12/2026',
  dateDemandeLabel: '18/11/2026',
  collectivite,
  siren: '243400017',
  responsablePrenom: null,
  responsableNom: null,
  responsableEmail: null,
  contexteMission: null,
  role: null,
  motifRefus: statut === 'refused' ? 'Justificatif manquant' : null,
  permissionRows: [],
});

const generalInfo: UserGeneralInfo = {
  nom: 'Dupont',
  prenom: 'Jean',
  email: 'j.dupont@energy.com',
  createdAtLabel: '10/01/2025',
};

const organisationInfo: OrganisationInfo = {
  nom: 'CAPGEMINI TECHNOLOGY SERVICES',
  siret: '47976684200724',
  isPrivate: true,
};

describe('DemandeAccesDetailComponent', () => {
  let fixture: ComponentFixture<DemandeAccesDetailComponent>;
  const pendingDemandes = signal<DemandeRattachementView[]>([]);
  const acceptedDemandes = signal<DemandeTraiteeView[]>([]);
  const refusedDemandes = signal<DemandeTraiteeView[]>([]);
  const isLoading = signal(false);
  const hasError = signal(false);
  const selectRole = vi.fn().mockName('DemandeAccesDetailFacade.selectRole');
  const acceptDemande = vi.fn().mockName('DemandeAccesDetailFacade.acceptDemande');
  const refuseDemande = vi.fn().mockName('DemandeAccesDetailFacade.refuseDemande');

  const pendingRegion = (): HTMLElement =>
    screen.getByRole('region', { name: /^Demandes en attente/ });
  const cards = (): HTMLElement[] =>
    screen.queryAllByRole('article', { name: 'Demande de rattachement' });

  beforeEach(async () => {
    pendingDemandes.set([toulouse, lille, strasbourg]);
    acceptedDemandes.set([
      traitee('priv-5', 'accepted', 'Montpellier Métropole'),
      traitee('priv-6', 'accepted', 'Saumur Agglomération'),
    ]);
    refusedDemandes.set([traitee('priv-4', 'refused', 'Métropole de Toulouse')]);
    isLoading.set(false);
    hasError.set(false);
    acceptDemande.mockReset();
    refuseDemande.mockReset();

    ({ fixture } = await render(DemandeAccesDetailComponent, {
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: DemandeAccesDetailFacade,
          useValue: {
            isLoading,
            hasError,
            fullName: signal('Jean Dupont'),
            generalInfo: signal(generalInfo),
            organisationInfo: signal(organisationInfo),
            pendingDemandes,
            pendingCount: () => pendingDemandes().length,
            acceptedDemandes,
            acceptedCount: () => acceptedDemandes().length,
            refusedDemandes,
            refusedCount: () => refusedDemandes().length,
            roleOptions: signal([]),
            selectRole,
            acceptDemande,
            refuseDemande,
          },
        },
      ],
    }));
    await fixture.whenStable();
  });

  describe('header', () => {
    it('should title the fiche with the full name and tag the private organisation', () => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Jean Dupont' }),
        'the fiche should be titled with the full name',
      ).toBeInTheDocument();
      expect(
        screen.getAllByText('Organisme privé').length,
        'the private organisation tag should be displayed',
      ).toBeGreaterThan(0);
    });
  });

  describe('information blocks', () => {
    it('should name each region after its heading', () => {
      const [general, organisation, pending] = screen.getAllByRole('region');

      expect(general, 'the general block should be named').toHaveAccessibleName(
        'Informations générales',
      );
      expect(organisation, 'the organisation block should be named').toHaveAccessibleName(
        "Informations de l'organisation",
      );
      expect(pending, 'the pending block should be named').toHaveAccessibleName(
        'Demandes en attente (3)',
      );
    });

    it('should display the general information of the user', () => {
      const region = screen.getByRole('region', { name: 'Informations générales' });

      expect(region, 'the email should be displayed').toHaveTextContent(
        'j.dupont@energy.com',
      );
      expect(region, 'the creation date should be displayed').toHaveTextContent(
        '10/01/2025',
      );
    });

    it('should display the information of the organisation', () => {
      const region = screen.getByRole('region', {
        name: "Informations de l'organisation",
      });

      expect(region, 'the organisation name should be displayed').toHaveTextContent(
        'CAPGEMINI TECHNOLOGY SERVICES',
      );
      expect(region, 'the SIRET should be formatted').toHaveTextContent(
        '479 766 842 00724',
      );
    });
  });

  describe('pending demandes', () => {
    it('should display one card per pending demande and count them in the title', () => {
      expect(
        within(pendingRegion()).getAllByRole('article', {
          name: 'Demande de rattachement',
        }),
        'one card per pending demande',
      ).toHaveLength(3);
      expect(
        screen.getByRole('heading', { name: 'Demandes en attente (3)' }),
        'the title should count the pending demandes',
      ).toBeInTheDocument();
    });

    it('should accept the demande whose Valider button is clicked', async () => {
      const user = userEvent.setup();

      await user.click(
        screen.getByRole('button', {
          name: 'Valider la demande de rattachement à Métropole de Lille',
        }),
      );

      expect(
        acceptDemande,
        'the clicked demande should be accepted',
      ).toHaveBeenCalledWith(lille);
      expect(refuseDemande, 'no demande should be refused').not.toHaveBeenCalled();
    });

    it('should refuse the demande whose Refuser button is clicked', async () => {
      const user = userEvent.setup();

      await user.click(
        screen.getByRole('button', {
          name: 'Refuser la demande de rattachement à Métropole de Lille',
        }),
      );

      expect(refuseDemande, 'the clicked demande should be refused').toHaveBeenCalledWith(
        lille,
      );
      expect(acceptDemande, 'no demande should be accepted').not.toHaveBeenCalled();
    });

    it('should keep the fiche open with an empty state once no demande is pending', async () => {
      pendingDemandes.set([]);
      await fixture.whenStable();

      expect(cards(), 'no card should remain').toHaveLength(0);
      expect(
        screen.getByRole('heading', { name: 'Demandes en attente (0)' }),
        'the counter should drop to zero',
      ).toBeInTheDocument();
      expect(pendingRegion(), 'the empty state should be displayed').toHaveTextContent(
        'Aucune demande en cours',
      );
      expect(
        screen.getByRole('heading', { level: 1, name: 'Jean Dupont' }),
        'the fiche should stay open',
      ).toBeInTheDocument();
    });
  });

  describe('loading and errors', () => {
    it('should show a loader instead of the fiche while it is loading', async () => {
      isLoading.set(true);
      await fixture.whenStable();

      expect(
        screen.getByRole('img', { name: 'loading' }),
        'a loader should be displayed',
      ).toBeInTheDocument();
      expect(cards(), 'no card should be displayed while loading').toHaveLength(0);
    });

    it('should show an error when the fiche cannot be loaded', async () => {
      hasError.set(true);
      await fixture.whenStable();

      expect(
        screen.getByText('Impossible de charger la fiche de ce membre.'),
        'the loading error should be displayed',
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { level: 1 }),
        'the fiche should not be displayed',
      ).toBeNull();
    });
  });

  describe('history of the processed demandes', () => {
    const acceptedToggle = (): HTMLElement =>
      screen.getByRole('button', { name: /l’historique des demandes acceptées/ });
    const refusedToggle = (): HTMLElement =>
      screen.getByRole('button', { name: /l’historique des demandes refusées/ });

    it('should collapse both histories and count their entries', () => {
      expect(
        acceptedToggle(),
        'the accepted history should be collapsed',
      ).toHaveAccessibleName('Afficher l’historique des demandes acceptées (2)');
      expect(
        refusedToggle(),
        'the refused history should be collapsed',
      ).toHaveAccessibleName('Afficher l’historique des demandes refusées (1)');
      expect(
        screen.queryAllByRole('article', { name: /^Demande (acceptée|refusée)/ }),
        'no history entry should be displayed',
      ).toHaveLength(0);
    });

    it('should expand the accepted history only', async () => {
      const user = userEvent.setup();

      await user.click(acceptedToggle());

      expect(
        screen.getAllByRole('article', { name: 'Demande acceptée le 13/12/2026' }),
        'the accepted entries should be listed',
      ).toHaveLength(2);
      expect(
        refusedToggle(),
        'the refused history should stay collapsed',
      ).toHaveAttribute('aria-expanded', 'false');
      expect(
        screen.queryByRole('article', { name: /^Demande refusée/ }),
        'the refused entries should stay hidden',
      ).toBeNull();
    });

    it('should expand the refused history with the refusal motif', async () => {
      const user = userEvent.setup();

      await user.click(refusedToggle());

      expect(
        screen.getByRole('article', { name: 'Demande refusée le 13/12/2026' }),
        'the refused entry should be listed',
      ).toHaveTextContent('Justificatif manquant');
      expect(
        acceptedToggle(),
        'the accepted history should stay collapsed',
      ).toHaveAttribute('aria-expanded', 'false');
    });

    it('should update the counters as soon as a demande is processed', async () => {
      acceptedDemandes.update((demandes) => [
        traitee('priv-1', 'accepted', 'Toulouse Métropole'),
        ...demandes,
      ]);
      refusedDemandes.update((demandes) => [
        traitee('priv-2', 'refused', 'Métropole de Lille'),
        ...demandes,
      ]);
      await fixture.whenStable();

      expect(acceptedToggle()).toHaveAccessibleName(
        'Afficher l’historique des demandes acceptées (3)',
      );
      expect(refusedToggle()).toHaveAccessibleName(
        'Afficher l’historique des demandes refusées (2)',
      );
    });

    it('should tell when there is no accepted or refused demande', async () => {
      const user = userEvent.setup();
      acceptedDemandes.set([]);
      refusedDemandes.set([]);
      await fixture.whenStable();

      await user.click(acceptedToggle());
      await user.click(refusedToggle());

      expect(
        screen.getByText('Aucune demande acceptée'),
        'the accepted history should be empty',
      ).toBeInTheDocument();
      expect(
        screen.getByText('Aucune demande refusée'),
        'the refused history should be empty',
      ).toBeInTheDocument();
    });
  });
});
