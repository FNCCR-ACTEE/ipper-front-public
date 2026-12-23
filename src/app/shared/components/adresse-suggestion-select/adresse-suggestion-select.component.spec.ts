import { Component, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { FormField, form } from '@angular/forms/signals';
import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { AdresseSuggestionOption } from '@domains/adresses/adresses.models';
import { AdresseSelection } from '@features/identite-site/models/identite-site-form.model';
import { ModalService } from '@shared/components/modal/modal.service';
import {
  AdresseFieldAppearance,
  AdresseSuggestionSelectComponent,
} from './adresse-suggestion-select.component';

const SUGGESTION: AdresseSuggestionOption = {
  value: 'ban-1',
  label: '8, Rue des Suggestions 69001 Lyon',
  rue: '8, Rue des Suggestions',
  commune: '69001 Lyon',
  distanceLabel: '120 m',
  type: 'proximite_parcelle',
};

const IMPORT_ADRESSE = '1 chemin import 06300 Nice';

@Component({
  imports: [FormField, AdresseSuggestionSelectComponent],
  template: `
    <ipper-adresse-suggestion-select
      [formField]="adresseForm.adresse"
      [options]="options()"
      [suggestionsEmpty]="empty()"
      [importAdresse]="imported()"
      [appearance]="appearance()"
    />
  `,
})
class HostComponent {
  readonly model = signal<{ adresse: AdresseSelection | null }>({ adresse: null });
  readonly adresseForm = form(this.model);
  readonly options = signal<AdresseSuggestionOption[]>([SUGGESTION]);
  readonly empty = signal(false);
  readonly imported = signal<string | null>(null);
  readonly appearance = signal<AdresseFieldAppearance>({ label: 'complete' });
}

describe('AdresseSuggestionSelectComponent import', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(async () => {
    user = userEvent.setup();

    await TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [ModalService, { provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  afterEach(() => {
    document.querySelector('.cdk-overlay-container')?.remove();
  });

  async function openList(): Promise<void> {
    await user.click(screen.getByRole('button', { expanded: false }));
    await fixture.whenStable();
  }

  it('propose l’adresse d’import avec le tag uniquement sans suggestion BAN', async () => {
    host.imported.set(IMPORT_ADRESSE);
    host.options.set([]);
    host.empty.set(true);
    await fixture.whenStable();
    await openList();

    const importOption = screen.getByRole('option', { name: /Import non reconnu/ });

    expect(screen.getAllByRole('option')).toEqual([importOption]);
    expect(importOption).toHaveAccessibleName(new RegExp(IMPORT_ADRESSE));
    expect(importOption).not.toHaveAccessibleName(/120 m/);
  });

  it('masque l’adresse d’import quand des suggestions BAN existent', async () => {
    host.imported.set(IMPORT_ADRESSE);
    await fixture.whenStable();
    await openList();

    expect(screen.queryByRole('option', { name: /Import non reconnu/ })).toBeNull();
    expect(
      screen.getByRole('option', { name: /Rue des Suggestions/ }),
    ).toHaveAccessibleName(/120 m/);
  });

  it('ne propose rien de plus sans adresse d’import', async () => {
    await openList();

    expect(screen.queryByRole('option', { name: /Import non reconnu/ })).toBeNull();
    expect(screen.getAllByRole('option')).toHaveLength(1);
  });

  it('reprend l’adresse d’import comme saisie manuelle', async () => {
    host.imported.set(IMPORT_ADRESSE);
    host.options.set([]);
    host.empty.set(true);
    host.model.set({ adresse: { source: 'suggeree', valeur: 'ban-1' } });
    await fixture.whenStable();
    await openList();

    await user.click(screen.getByRole('option', { name: /Import non reconnu/ }));
    await fixture.whenStable();

    expect(host.adresseForm.adresse().value()).toEqual({
      source: 'manuelle',
      valeur: IMPORT_ADRESSE,
    });
  });

  it('masque l’adresse d’import du champ quand une suggestion est choisie', async () => {
    host.imported.set(IMPORT_ADRESSE);
    host.model.set({ adresse: { source: 'suggeree', valeur: SUGGESTION.value } });
    await fixture.whenStable();

    const field = screen.getByRole('button', { name: /Rue des Suggestions/ });

    expect(field).toHaveAccessibleName(new RegExp(SUGGESTION.label));
    expect(field).not.toHaveAccessibleName(new RegExp(IMPORT_ADRESSE));
  });

  it('laisse la liste dépasser la largeur du champ', async () => {
    host.appearance.set({
      label: 'complete',
      listMinWidth: 'calc(var(--size-384) + var(--size-48))',
    });
    await fixture.whenStable();
    await openList();

    const pane = screen.getByRole('listbox').closest<HTMLElement>('.cdk-overlay-pane');

    expect(pane?.style.minWidth).toBe('calc(var(--size-384) + var(--size-48))');
  });

  it('affiche la rue seule, ou le repli du tableau, dans le champ fermé', async () => {
    host.appearance.set({ label: 'rue', fallback: '2, Rue B' });
    host.imported.set(IMPORT_ADRESSE);
    await fixture.whenStable();

    expect(screen.getByRole('button', { name: '2, Rue B' })).toBeTruthy();

    host.model.set({ adresse: { source: 'suggeree', valeur: SUGGESTION.value } });
    await fixture.whenStable();

    const field = screen.getByRole('button', { name: SUGGESTION.rue });
    expect(field).not.toHaveAccessibleName(new RegExp(SUGGESTION.commune));
  });

  it('garde l’adresse affichée quand les suggestions disparaissent', async () => {
    host.model.set({ adresse: { source: 'suggeree', valeur: SUGGESTION.value } });
    await fixture.whenStable();

    host.options.set([]);
    await fixture.whenStable();

    expect(
      screen.getByRole('button', { name: /Rue des Suggestions/ }),
    ).toHaveAccessibleName(new RegExp(SUGGESTION.label));
  });
});
