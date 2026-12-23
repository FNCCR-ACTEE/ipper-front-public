import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { ActeeDataTableDataConfiguration } from '@shared/components/data-table/data-table.model';
import { within } from '@testing-library/angular';
import {
  VERIFICATION_FIXTURE,
  VERIFICATION_VERIFIEE_FIXTURE,
} from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import { VerificationsPerimetreFacade } from '../../verifications-perimetre.facade';
import {
  VERIFICATION_COLUMNS,
  VerificationPerimetreRow,
} from '../../verifications-perimetre.model';
import { verificationToRow } from '../../verifications-perimetre.utils';
import { VerificationsPerimetreTableComponent } from './verifications-perimetre-table.component';

const aVerifierRow = verificationToRow(VERIFICATION_FIXTURE);
const verifieeRow = verificationToRow(VERIFICATION_VERIFIEE_FIXTURE);

describe('VerificationsPerimetreTableComponent', () => {
  let fixture: ComponentFixture<VerificationsPerimetreTableComponent>;
  const dataTable = signal<ActeeDataTableDataConfiguration<VerificationPerimetreRow>[]>(
    [],
  );
  const emptyTableMessage = signal('Aucune demande ne correspond à ce filtre.');
  const pageIndex = signal(0);
  const openDetail = vi.fn().mockName('VerificationsPerimetreFacade.openDetail');
  const setPage = vi.fn().mockName('VerificationsPerimetreFacade.setPage');

  const element = (): HTMLElement => fixture.nativeElement;
  const headers = (): string[] =>
    within(element())
      .getAllByRole('columnheader')
      .map((th) => th.textContent?.trim() ?? '');
  const rows = (): HTMLElement[] => within(element()).getAllByRole('row').slice(1);
  const cell = (
    row: HTMLElement,
    column: keyof typeof VERIFICATION_COLUMNS,
  ): HTMLElement =>
    within(row).getAllByRole('cell')[Object.keys(VERIFICATION_COLUMNS).indexOf(column)];
  const actionButtons = (row: HTMLElement): HTMLButtonElement[] =>
    within(row).getAllByRole<HTMLButtonElement>('button');

  beforeEach(async () => {
    dataTable.set([
      { id: aVerifierRow.id, data: aVerifierRow },
      { id: verifieeRow.id, data: verifieeRow },
    ]);
    emptyTableMessage.set('Aucune demande ne correspond à ce filtre.');
    pageIndex.set(0);
    openDetail.mockClear();
    setPage.mockClear();

    TestBed.configureTestingModule({
      imports: [VerificationsPerimetreTableComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: VerificationsPerimetreFacade,
          useValue: {
            dataTable,
            isLoading: signal(false),
            emptyTableMessage,
            total: signal(25),
            pageIndex,
            pageSize: signal(10),
            openDetail,
            setPage,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(VerificationsPerimetreTableComponent);
    await fixture.whenStable();
  });

  it('should label the table for assistive technologies', () => {
    expect(
      within(element()).getByLabelText('Demandes de vérification de périmètre').tagName,
    ).toBe('ACTEE-DATA-TABLE');
  });

  it('should display the same columns as the demandes d’ajout, without the verifier', () => {
    expect(headers()).toEqual([
      'Date de confirmation',
      'OP parent',
      'Statut',
      'Déclarant',
      'Source',
      'OP enfants',
      'Action',
    ]);
    expect(fixture.nativeElement.textContent).not.toContain('csm@ipper.fr');
  });

  it('should display the OP, the declarant, the source and the status of each request', () => {
    const [aVerifier, verifiee] = rows();

    expect(cell(aVerifier, 'op').textContent).toContain('CA Saumur Val de Loire');
    expect(cell(aVerifier, 'op').textContent).toContain('200 000 172');
    expect(cell(aVerifier, 'date').textContent).toContain('26/10/2026');
    expect(cell(aVerifier, 'declarant').textContent).toContain('Dupont Jeanne');
    expect(cell(aVerifier, 'source').textContent?.trim()).toBe('Import membre');
    expect(cell(aVerifier, 'statut').textContent).toContain('À vérifier');
    expect(cell(verifiee, 'statut').textContent).toContain('Vérifié');
  });

  it('should offer "Vérifier" on a request to verify and "Détails" otherwise', () => {
    const [aVerifier, verifiee] = rows();

    expect(actionButtons(aVerifier).map((button) => button.textContent?.trim())).toEqual([
      'Vérifier',
    ]);
    expect(actionButtons(verifiee).map((button) => button.textContent?.trim())).toEqual([
      'Détails',
    ]);
  });

  it('should open the detail of a request from both actions', () => {
    const [aVerifier, verifiee] = rows();

    actionButtons(aVerifier)[0].click();
    expect(openDetail).toHaveBeenLastCalledWith('verif-1');

    actionButtons(verifiee)[0].click();
    expect(openDetail).toHaveBeenLastCalledWith('verif-2');
  });

  it('should request the page chosen in the paginator', () => {
    fixture.componentInstance['onPageChange'](2);
    fixture.componentInstance['onPageChange'](0);

    expect(setPage).toHaveBeenCalledTimes(1);
    expect(setPage).toHaveBeenCalledWith(2);
  });

  it('should display the empty table message of the facade', async () => {
    dataTable.set([]);
    emptyTableMessage.set('Impossible de charger les demandes de vérification.');
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain(
      'Impossible de charger les demandes de vérification.',
    );
  });
});
