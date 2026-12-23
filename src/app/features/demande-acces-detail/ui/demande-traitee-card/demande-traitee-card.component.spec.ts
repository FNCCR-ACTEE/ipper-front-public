import { inputBinding, provideZonelessChangeDetection, signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { toRoleOption } from '@domains/team-management/team-management.utils';
import { DemandeTraiteeView } from '../../demande-acces-detail.model';
import { DemandeTraiteeCardComponent } from './demande-traitee-card.component';

const accepted: DemandeTraiteeView = {
  id: 'priv-5',
  statut: 'accepted',
  dateTraitementLabel: '13/12/2026',
  dateDemandeLabel: '18/11/2026',
  collectivite: 'Montpellier Métropole',
  siren: '243400017',
  responsablePrenom: 'Nolan',
  responsableNom: 'Leroy',
  responsableEmail: 'n.leroy@montpellier.fr',
  contexteMission: 'Je réalise l’inventaire pour la commune.',
  role: toRoleOption('editor'),
  motifRefus: null,
  permissionRows: [
    { moduleLabel: 'Sites et bâtiments', canView: true, canEdit: true, canDelete: false },
  ],
};

const refused: DemandeTraiteeView = {
  ...accepted,
  id: 'priv-4',
  statut: 'refused',
  role: null,
  motifRefus: 'Justificatif manquant',
  permissionRows: [],
};

describe('DemandeTraiteeCardComponent', () => {
  const view = signal<DemandeTraiteeView>(accepted);

  async function renderCard(demande: DemandeTraiteeView): Promise<void> {
    view.set(demande);
    const { fixture } = await render(DemandeTraiteeCardComponent, {
      providers: [provideZonelessChangeDetection()],
      bindings: [inputBinding('demande', view)],
    });
    await fixture.whenStable();
  }

  const field = (label: string): HTMLElement =>
    screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement;

  describe('accepted demande', () => {
    beforeEach(async () => {
      await renderCard(accepted);
    });

    it('should title the entry with the date of acceptance and of the demande', () => {
      const card = screen.getByRole('article', {
        name: 'Demande acceptée le 13/12/2026',
      });

      expect(card, 'the date of the demande should be displayed').toHaveTextContent(
        'Date de la demande : 18/11/2026',
      );
    });

    it('should display the details of the demande', () => {
      expect(field('Collectivité de rattachement')).toHaveTextContent(
        'Montpellier Métropole',
      );
      expect(field('SIREN')).toHaveTextContent('243 400 017');
      expect(field('Prénom du responsable')).toHaveTextContent('Nolan');
      expect(field('Nom du responsable')).toHaveTextContent('Leroy');
      expect(
        screen.getByRole('link', { name: 'n.leroy@montpellier.fr' }),
        'the email should open the mail client',
      ).toHaveAttribute('href', 'mailto:n.leroy@montpellier.fr');
      expect(field('Contexte de la mission')).toHaveTextContent(
        'Je réalise l’inventaire pour la commune.',
      );
    });

    it('should display the role granted on validation', () => {
      expect(field('Rôle'), 'the granted role should be displayed').toHaveTextContent(
        'Editeur',
      );
      expect(
        screen.queryByText('Motif du refus'),
        'no refusal motif expected',
      ).toBeNull();
    });

    it('should toggle the permissions of the granted role', async () => {
      const user = userEvent.setup();
      expect(screen.queryByRole('table'), 'permissions should be hidden').toBeNull();

      await user.click(screen.getByRole('button', { name: 'Afficher les permissions' }));

      expect(
        within(screen.getByRole('table')).getByRole('rowheader', {
          name: 'Sites et bâtiments',
        }),
        'the permissions of the role should be listed',
      ).toBeInTheDocument();
    });
  });

  describe('refused demande', () => {
    beforeEach(async () => {
      await renderCard(refused);
    });

    it('should title the entry with the date of refusal', () => {
      expect(
        screen.getByRole('article', { name: 'Demande refusée le 13/12/2026' }),
      ).toBeInTheDocument();
    });

    it('should display the motif typed by the superadmin and no role', () => {
      expect(
        screen.getByRole('heading', { name: 'Motif du refus' }).nextElementSibling,
        'the refusal motif should be displayed',
      ).toHaveTextContent('Justificatif manquant');
      expect(field('Rôle'), 'no role is granted on a refusal').toHaveTextContent('-');
      expect(
        screen.queryByRole('button', { name: 'Afficher les permissions' }),
        'no permissions on a refusal',
      ).toBeNull();
    });
  });
});
