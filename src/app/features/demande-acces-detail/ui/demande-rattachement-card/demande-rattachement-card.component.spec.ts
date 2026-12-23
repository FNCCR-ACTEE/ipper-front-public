import {
  inputBinding,
  outputBinding,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core';
import { ComponentFixture } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { UserRole } from '@domains/authentication/authentication.models';
import { toRoleOption } from '@domains/team-management/team-management.utils';
import { DemandeRattachementView } from '../../demande-acces-detail.model';
import { DemandeRattachementCardComponent } from './demande-rattachement-card.component';

const demande: DemandeRattachementView = {
  id: 'priv-1',
  dateDemandeLabel: '22/08/2026',
  collectivite: 'Toulouse Métropole',
  siren: '243100633',
  responsablePrenom: 'Sandrine',
  responsableNom: 'Bouma',
  responsableEmail: 's.bouma@toulouse.fr',
  contexteMission: 'Je réalise l’inventaire pour la commune.',
  selectedRole: 'editor',
  permissionRows: [
    { moduleLabel: 'Sites et bâtiments', canView: true, canEdit: true, canDelete: false },
  ],
};

describe('DemandeRattachementCardComponent', () => {
  let fixture: ComponentFixture<DemandeRattachementCardComponent>;
  const view = signal<DemandeRattachementView>(demande);
  const onRoleChange = vi.fn().mockName('onRoleChange');
  const onValidate = vi.fn().mockName('onValidate');
  const onRefuse = vi.fn().mockName('onRefuse');

  const roleSelect = (): HTMLElement =>
    screen.getByRole('button', { name: 'Rôle du membre' });

  async function renderCard(): Promise<void> {
    ({ fixture } = await render(DemandeRattachementCardComponent, {
      providers: [provideZonelessChangeDetection()],
      bindings: [
        inputBinding('demande', view),
        inputBinding('roleOptions', () => [
          toRoleOption('editor'),
          toRoleOption('reader'),
        ]),
        outputBinding<UserRole>('roleChange', onRoleChange),
        outputBinding('validate', onValidate),
        outputBinding('refuse', onRefuse),
      ],
    }));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    view.set(demande);
    onRoleChange.mockReset();
    onValidate.mockReset();
    onRefuse.mockReset();
    await renderCard();
  });

  describe('details', () => {
    it('should name the card after its heading and display the date of the demande', () => {
      const card = screen.getByRole('article', { name: 'Demande de rattachement' });

      expect(
        within(card).getByRole('heading', { name: 'Demande de rattachement' }),
        'the card should be titled',
      ).toBeInTheDocument();
      expect(card, 'the date of the demande should be displayed').toHaveTextContent(
        'Date de la demande : 22/08/2026',
      );
    });

    it('should describe each read-only detail with a term and its value', () => {
      const terms = screen.getAllByRole('term').map((term) => term.textContent?.trim());
      const definitions = screen
        .getAllByRole('definition')
        .map((definition) => definition.textContent?.trim());

      expect(terms, 'each detail should be labelled by a term').toEqual([
        'Collectivité de rattachement',
        'SIREN',
        'Prénom du responsable',
        'Nom du responsable',
        'Email pro du responsable',
        'Contexte de la mission',
      ]);
      expect(definitions, 'each term should be followed by its value').toEqual([
        'Toulouse Métropole',
        '243 100 633',
        'Sandrine',
        'Bouma',
        's.bouma@toulouse.fr',
        'Je réalise l’inventaire pour la commune.',
      ]);
    });

    it('should link the professional email of the responsable', () => {
      const link = screen.getByRole('link', { name: 's.bouma@toulouse.fr' });

      expect(link, 'the email should open the mail client').toHaveAttribute(
        'href',
        'mailto:s.bouma@toulouse.fr',
      );
    });

    it('should show a dash instead of the missing responsable', async () => {
      view.set({
        ...demande,
        responsablePrenom: null,
        responsableNom: null,
        responsableEmail: null,
      });
      await fixture.whenStable();

      const definitions = screen
        .getAllByRole('definition')
        .map((definition) => definition.textContent?.trim());

      expect(
        definitions.slice(2, 5),
        'missing values should be replaced by a dash',
      ).toEqual(['-', '-', '-']);
      expect(screen.queryByRole('link'), 'no email link should be offered').toBeNull();
    });
  });

  describe('role', () => {
    it('should label the role select and display the selected role', () => {
      expect(roleSelect(), 'the selected role should be displayed').toHaveTextContent(
        'Editeur',
      );
    });

    it('should emit the role chosen in the select', async () => {
      const user = userEvent.setup();

      await user.click(roleSelect());
      await user.click(screen.getByRole('option', { name: 'Lecteur' }));

      expect(onRoleChange, 'the chosen role should be emitted').toHaveBeenCalledWith(
        'reader',
      );
    });
  });

  describe('decision', () => {
    it('should emit validate when the Valider button is clicked', async () => {
      const user = userEvent.setup();

      await user.click(
        screen.getByRole('button', {
          name: 'Valider la demande de rattachement à Toulouse Métropole',
        }),
      );

      expect(onValidate, 'validate should be emitted once').toHaveBeenCalledTimes(1);
      expect(onRefuse, 'refuse should not be emitted').not.toHaveBeenCalled();
    });

    it('should emit refuse when the Refuser button is clicked', async () => {
      const user = userEvent.setup();

      await user.click(
        screen.getByRole('button', {
          name: 'Refuser la demande de rattachement à Toulouse Métropole',
        }),
      );

      expect(onRefuse, 'refuse should be emitted once').toHaveBeenCalledTimes(1);
      expect(onValidate, 'validate should not be emitted').not.toHaveBeenCalled();
    });
  });

  describe('permissions', () => {
    it('should toggle the permissions of the selected role in place', async () => {
      const user = userEvent.setup();
      expect(screen.queryByRole('table'), 'permissions should be hidden').toBeNull();

      await user.click(screen.getByRole('button', { name: 'Afficher les permissions' }));

      const table = screen.getByRole('table');
      expect(
        within(table).getByRole('rowheader', { name: 'Sites et bâtiments' }),
        'the permissions of the role should be listed',
      ).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Cacher les permissions' }));

      expect(
        screen.queryByRole('table'),
        'permissions should be hidden again',
      ).toBeNull();
    });
  });
});
