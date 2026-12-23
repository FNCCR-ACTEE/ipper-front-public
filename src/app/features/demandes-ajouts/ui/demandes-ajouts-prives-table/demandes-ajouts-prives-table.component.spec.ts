import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import type { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { DemandesAjoutsPrivesFacade } from '../../demandes-ajouts-prives.facade';
import { DemandeAjoutOpRow, DemandeAjoutOpStatut } from '../../demandes-ajouts.model';
import { DemandesAjoutsPrivesTableComponent } from './demandes-ajouts-prives-table.component';

const pendingRow: DemandeAjoutOpRow = {
  id: 'priv-1',
  userId: 'user-10',
  requestedAt: '2026-08-22T00:00:00.000Z',
  nom: 'Dupont',
  prenom: 'Jean',
  fullName: 'Dupont, Jean',
  statut: DemandeAjoutOpStatut.EN_ATTENTE,
  role: null,
  roleLabel: '-',
  collectivite: 'Toulouse Métropole',
  siren: '243100518',
  email: 'j.dupont@energy.com',
};

const acceptedRow: DemandeAjoutOpRow = {
  ...pendingRow,
  id: 'priv-5',
  userId: 'user-13',
  nom: 'Garcia',
  prenom: 'Lucie',
  fullName: 'Garcia, Lucie',
  statut: DemandeAjoutOpStatut.VALIDEE,
  role: 'reader',
  roleLabel: 'Lecteur',
};

describe('DemandesAjoutsPrivesTableComponent', () => {
  let fixture: ComponentFixture<DemandesAjoutsPrivesTableComponent>;
  const dataTable = signal<ActeeDataTableDataConfiguration<DemandeAjoutOpRow>[]>([]);
  const setSimpleSorting = vi
    .fn()
    .mockName('DemandesAjoutsPrivesFacade.setSimpleSorting');
  const openDetail = vi.fn().mockName('DemandesAjoutsPrivesFacade.openDetail');

  const rows = (): HTMLTableRowElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));

  beforeEach(async () => {
    dataTable.set([
      { id: pendingRow.id, data: pendingRow },
      { id: acceptedRow.id, data: acceptedRow },
    ]);

    TestBed.configureTestingModule({
      imports: [DemandesAjoutsPrivesTableComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: DemandesAjoutsPrivesFacade,
          useValue: {
            dataTable,
            isLoading: signal(false),
            sortValue: signal({ active: null, direction: 'asc' }),
            sortTogglesActive: signal(true),
            setSimpleSorting,
            openDetail,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(DemandesAjoutsPrivesTableComponent);
    await fixture.whenStable();
  });

  it('should label the table for assistive technologies', () => {
    const table: HTMLElement = fixture.nativeElement.querySelector('actee-data-table');

    expect(table.getAttribute('aria-label')).toBe(
      "Demandes de rattachement d'organismes privés",
    );
  });

  it('should display the role label and the status badge', () => {
    const [pending, accepted] = rows();

    expect(pending.querySelector('.role-cell')?.textContent?.trim()).toBe('-');
    expect(accepted.querySelector('.role-cell')?.textContent?.trim()).toBe('Lecteur');
    expect(pending.querySelector('.statut-cell')?.textContent).toContain('En attente');
    expect(accepted.querySelector('.statut-cell')?.textContent).toContain('Validée');
  });

  it('should show an enabled "Vérifier" action on pending requests', () => {
    const button = rows()[0].querySelector<HTMLButtonElement>('.action-cell button');

    expect(button?.textContent?.trim()).toBe('Vérifier');
    expect(button?.disabled).toBe(false);
    expect(button?.getAttribute('aria-label')).toBe(
      'Vérifier la demande de Dupont, Jean',
    );
  });

  it('should open the fiche of the requesting user on "Vérifier"', () => {
    rows()[0].querySelector<HTMLButtonElement>('.action-cell button')?.click();

    expect(openDetail).toHaveBeenCalledWith('user-10');
  });

  it('should show a disabled "Détails" action on processed requests', () => {
    const button = rows()[1].querySelector<HTMLButtonElement>('.action-cell button');

    expect(button?.textContent?.trim()).toBe('Détails');
    expect(button?.disabled).toBe(true);
  });
});
