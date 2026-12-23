import { signal } from '@angular/core';
import { FieldTree, form } from '@angular/forms/signals';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import {
  EDIT_TABLE_COLUMNS,
  SiteTableEditRow,
} from '@features/site-table/edit/site-table-edit.model';
import { SiteHeaderFacade } from '@features/site-header/site-header.facade';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import {
  RowFormField,
  RowFormModel,
} from '@features/site-table/edit/site-table-edit-form.model';
import { siteTableEditRowTestSchema } from '@features/site-table/edit/site-table-edit.mock';
import { toRowFormModel } from '@features/site-table/edit/site-table-edit-form.utils';
import { SiteTableFacade } from '@features/site-table/site-table.facade';
import {
  installVirtualScrollViewport,
  uninstallVirtualScrollViewport,
} from '@testing/virtual-scroll';
import { NO_PERMISSION_MESSAGE } from '@shared/constants/permission-messages.constants';
import {
  NOT_LOCATED_VERIFY_TOOLTIP,
  SitesEditTableComponent,
  VERIFIER_SITE_LABEL,
} from './sites-edit-table.component';

const buildRow = (
  id: string,
  overrides: Partial<SiteTableEditRow> = {},
): SiteTableEditRow => ({
  op: 'op-1',
  id,
  nom: id,
  commune: 'Allonnes',
  adresse: '45 avenue des Champs',
  adresseManquante: false,
  notLocated: false,
  usage: 'MAIRIE',
  niveauHpe: NiveauHpe.NonRenseigne,
  surface: 400,
  consommation: null,
  isExpanded: true,
  isSubRow: false,
  verified: 'verified',
  estChauffeRefroidi: null,
  surfaceChauffee: null,
  sirenProprietaire: null,
  raisonSocialeProprietaire: null,
  sirenOccupant: null,
  raisonSocialeOccupant: null,
  anneeConstruction: null,
  adresseSelection: null,
  adresseImportLabel: null,
  adresseCourante: null,
  ...overrides,
});

const SITE_ROW = buildRow('site-1', { nom: 'Tennis Pierre Dupont' });
const BATIMENT_ROW = buildRow('bat-1', {
  nom: 'Bâtiment Tennis',
  isSubRow: true,
  isExpanded: false,
  siteId: 'site-1',
  estChauffeRefroidi: true,
  surfaceChauffee: 280,
  sirenProprietaire: '219400801',
  raisonSocialeProprietaire: 'Commune de Vincennes',
  sirenOccupant: '219400802',
  anneeConstruction: 1984,
});

describe('SitesEditTableComponent', () => {
  let fixture: ComponentFixture<SitesEditTableComponent>;
  let editFacade: {
    columns: typeof EDIT_TABLE_COLUMNS;
    canWrite: ReturnType<typeof signal<boolean>>;
    canDelete: ReturnType<typeof signal<boolean>>;
    isSiteSelected: (siteId: string) => boolean;
    toggleSiteSelection: ReturnType<typeof vi.fn>;
    verifierSite: ReturnType<typeof vi.fn>;
    editRows: ReturnType<typeof signal<SiteTableEditRow[]>>;
    isBatimentsLoading: ReturnType<typeof signal<boolean>>;
    sortValue: ReturnType<
      typeof signal<{ active: string | null; direction: 'asc' | 'desc' }>
    >;
    sortTogglesActive: ReturnType<typeof signal<boolean>>;
    setSorting: ReturnType<typeof vi.fn>;
    rowField: (rowId: string, field: RowFormField) => FieldTree<unknown> | undefined;
    cellInfo: () => undefined;
    releaseRow: ReturnType<typeof vi.fn>;
    isCellErrorModalOpen: ReturnType<typeof signal<boolean>>;
    focusRequest: ReturnType<typeof signal<null>>;
    adresseRowId: ReturnType<typeof signal<string | null>>;
    adresseOptions: ReturnType<typeof signal<never[]>>;
    adresseSuggestionsEmpty: ReturnType<typeof signal<boolean>>;
    activateAdresseRow: ReturnType<typeof vi.fn>;
    saveCell: ReturnType<typeof vi.fn>;
    onCellFocusOut: ReturnType<typeof vi.fn>;
    revertCell: ReturnType<typeof vi.fn>;
    consumeFocusRequest: ReturnType<typeof vi.fn>;
  };

  const forms: { rows?: FieldTree<RowFormModel>[] } = {};
  const selectedSiteIds = signal(new Set<string>());

  afterEach(() => {
    uninstallVirtualScrollViewport();
  });

  beforeEach(async () => {
    installVirtualScrollViewport();
    const rowIndexes: Record<string, number> = { [SITE_ROW.id]: 0, [BATIMENT_ROW.id]: 1 };
    selectedSiteIds.set(new Set());
    editFacade = {
      columns: EDIT_TABLE_COLUMNS,
      canWrite: signal(true),
      canDelete: signal(true),
      isSiteSelected: (siteId) => selectedSiteIds().has(siteId),
      toggleSiteSelection: vi.fn(),
      verifierSite: vi.fn().mockResolvedValue(undefined),
      editRows: signal([SITE_ROW, BATIMENT_ROW]),
      isBatimentsLoading: signal(false),
      sortValue: signal({ active: null, direction: 'asc' }),
      sortTogglesActive: signal(true),
      setSorting: vi.fn(),
      rowField: (rowId, field) =>
        rowId in rowIndexes
          ? (forms.rows?.[rowIndexes[rowId]][field] as FieldTree<unknown>)
          : undefined,
      cellInfo: () => undefined,
      releaseRow: vi.fn(),
      isCellErrorModalOpen: signal(false),
      focusRequest: signal(null),
      adresseRowId: signal<string | null>(null),
      adresseOptions: signal([]),
      adresseSuggestionsEmpty: signal(false),
      activateAdresseRow: vi.fn(),
      saveCell: vi.fn(),
      onCellFocusOut: vi.fn(),
      revertCell: vi.fn(),
      consumeFocusRequest: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [SitesEditTableComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: SiteTableEditFacade, useValue: editFacade },
        // Statut du mode Édition (bandeau + état de sauvegarde) affiché au-dessus du tableau
        { provide: SiteHeaderFacade, useValue: { showEditBanner: signal(false) } },
        {
          provide: SiteTableFacade,
          useValue: {
            getVerifiedTooltip: () => 'Site vérifié',
            hpeTooltipForSitesTable: () => '',
            hpeTooltipTitleForSitesTable: () => '',
          },
        },
      ],
    }).compileComponents();

    forms.rows = TestBed.runInInjectionContext(() =>
      [toRowFormModel(SITE_ROW), toRowFormModel(BATIMENT_ROW)].map((row) =>
        form(signal(row), siteTableEditRowTestSchema),
      ),
    );
    fixture = TestBed.createComponent(SitesEditTableComponent);
    await fixture.whenStable();
  });

  const element = (): HTMLElement => fixture.nativeElement;
  const headers = (): HTMLTableCellElement[] =>
    Array.from(element().querySelectorAll('thead th'));
  const headerLabels = (): string[] =>
    headers().map((th) =>
      th
        .querySelector('.sites-edit-table__header-label')!
        .textContent!.replace(/\s+/g, ' ')
        .trim(),
    );
  const sortButton = (label: string): HTMLButtonElement | null =>
    element().querySelector(`button[aria-label="Trier par ${label}"]`);
  const bodyRows = (): HTMLTableRowElement[] =>
    Array.from(element().querySelectorAll('tbody tr'));
  const cells = (row: HTMLTableRowElement): string[] =>
    Array.from(row.querySelectorAll('td')).map((td) => td.textContent!.trim());

  it('should render the edition columns in the mockup order, without expand column', () => {
    expect(headers().every((th) => th.getAttribute('scope') === 'col')).toBe(true);
    expect(headerLabels()).toEqual([
      'Sélection des sites à supprimer',
      'Statut de vérification',
      'Nom de site',
      'Commune',
      'Adresse',
      'Usage',
      'Surface',
      'Chauffé/refroidi',
      'Surface chauffée',
      'Niveau HPE',
      'SIREN propriétaire',
      'Raison sociale du propriétaire',
      'SIREN occupant',
      "Raison sociale de l'occupant",
      'Année de construction',
    ]);
    expect(element().querySelector('.expand-cell')).toBeNull();
  });

  it('should only offer sorting on the columns that carry a site value', () => {
    const sortable = Array.from(
      element().querySelectorAll<HTMLButtonElement>('thead button.sort-icon'),
    ).map((button) => button.getAttribute('aria-label'));

    expect(sortable).toEqual([
      'Trier par Nom de site',
      'Trier par Commune',
      'Trier par Adresse',
      'Trier par Usage',
      'Trier par Surface',
      'Trier par Niveau HPE',
    ]);
  });

  it('should sort with the lecture sort keys', () => {
    sortButton('Nom de site')!.click();

    expect(editFacade.setSorting).toHaveBeenCalledExactlyOnceWith({
      active: 'Sites',
      direction: 'asc',
    });
  });

  it('should expose the active sort with aria-sort', async () => {
    editFacade.sortValue.set({ active: 'Commune', direction: 'desc' });
    await fixture.whenStable();

    const sorted = headers().filter((th) => th.hasAttribute('aria-sort'));
    expect(sorted).toHaveLength(1);
    expect(sorted[0].getAttribute('aria-sort')).toBe('descending');
    expect(sorted[0].textContent).toContain('Commune');
  });

  it('should disable the sort buttons when an advanced sort is applied', async () => {
    editFacade.sortTogglesActive.set(false);
    await fixture.whenStable();

    expect(sortButton('Commune')!.disabled).toBe(true);
  });

  it('should show the column tooltip when hovering its header, as the design system does', () => {
    vi.useFakeTimers();
    const commune = headers().find((th) => th.textContent!.includes('Commune'))!;

    commune.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(300);

    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain(
      'Liée au champ "Adresse"',
    );
    vi.useRealTimers();
  });

  it('should not attach a tooltip to the headers without one', () => {
    vi.useFakeTimers();
    const usage = headers().find((th) => th.textContent!.includes('Usage'))!;

    usage.dispatchEvent(new MouseEvent('mouseenter'));
    vi.advanceTimersByTime(300);

    expect(usage.hasAttribute('aria-describedby')).toBe(false);
    vi.useRealTimers();
  });

  it('should edit the name of a site and of a batiment in a named textbox', () => {
    const siteInput = element().querySelector<HTMLInputElement>(
      'input[aria-label="Nom du site"]',
    );
    const batimentInput = element().querySelector<HTMLInputElement>(
      'input[aria-label="Nom du bâtiment"]',
    );

    expect(siteInput?.value).toBe('Tennis Pierre Dupont');
    expect(batimentInput?.value).toBe('Bâtiment Tennis');
  });

  it('should edit the usage of a site and of a batiment, and the heating and the HPE level of a batiment, in selects', () => {
    const selects = Array.from(
      element().querySelectorAll<HTMLButtonElement>('button.actee-inline-select'),
    ).map((button) =>
      button
        .getAttribute('aria-labelledby')!
        .split(' ')
        .map((id) => element().querySelector(`#${id}`)!.textContent!.trim())
        .join(' '),
    );

    expect(selects).toEqual([
      'Usage du site -',
      'Usage du bâtiment -',
      'Chauffé/refroidi Oui',
      'Niveau HPE du bâtiment À renseigner',
    ]);
  });

  it('should keep the HPE level of a site read-only', () => {
    const [siteRow, batimentRow] = bodyRows();

    expect(siteRow.querySelector('ipper-hpe-cell')).not.toBeNull();
    expect(siteRow.querySelector('ipper-hpe-cell button')).toBeNull();
    expect(
      batimentRow.querySelector('button.actee-inline-select ipper-hpe-cell'),
    ).not.toBeNull();
  });

  it('should mark the name of a batiment, not of a site, with the sub-row icon', () => {
    const [siteRow, batimentRow] = bodyRows();

    expect(siteRow.querySelector('.ipper-i-corner-right-down')).toBeNull();
    expect(batimentRow.querySelector('.ipper-i-corner-right-down')).not.toBeNull();
  });

  it('should leave the batiment columns empty on a site row', () => {
    const siteCells = cells(bodyRows()[0]);

    expect(siteCells.slice(7, 9)).toEqual(['', '']);
    expect(siteCells.slice(10)).toEqual(['', '', '', '', '']);
  });

  it('should display the batiment values on a sub-row', () => {
    const batimentCells = cells(bodyRows()[1]);

    expect(batimentCells[7]).toContain('Oui');
    expect(batimentCells[11]).toBe('Commune de Vincennes');
    expect(batimentCells[13]).toBe('-');
  });

  const textbox = (label: string): HTMLInputElement | null =>
    element().querySelector<HTMLInputElement>(`input[aria-label="${label}"]`);

  it('should edit the SIRENs of a batiment in text inputs', () => {
    expect(textbox('SIREN du propriétaire')?.value).toBe('219400801');
    expect(textbox("SIREN de l'occupant")?.value).toBe('219400802');
  });

  it('should edit the surfaces and the construction year of a batiment in number inputs', () => {
    expect(textbox('Surface du bâtiment (m²)')?.value).toBe('400');
    expect(textbox('Surface chauffée (m²)')?.value).toBe('280');
    expect(textbox('Année de construction')?.value).toBe('1984');
    expect(within(bodyRows()[0]).getAllByRole('textbox')).toHaveLength(1);
  });

  it('should show the heated surface as not applicable when the batiment is not heated', async () => {
    forms.rows![1].estChauffeRefroidi().value.set(false);
    await fixture.whenStable();

    const heatedSurface = bodyRows()[1].querySelectorAll('td')[8];
    expect(textbox('Surface chauffée (m²)')).toBeNull();
    expect(heatedSurface.querySelector('[aria-hidden="true"]')?.textContent).toBe('—');
    expect(heatedSurface.querySelector('.sr-only')?.textContent).toBe('Non applicable');
    expect(heatedSurface.querySelector('ipper-readonly-cell')).not.toBeNull();
  });

  it('should mark the table busy while the batiments load', async () => {
    const table = element().querySelector('actee-data-table')!;
    expect(table.getAttribute('aria-busy')).toBe('false');

    editFacade.isBatimentsLoading.set(true);
    await fixture.whenStable();

    expect(table.getAttribute('aria-busy')).toBe('true');
  });

  describe('action « Vérifier ce site »', () => {
    const PENDING_SITE_ROW = buildRow('site-2', { nom: 'Gymnase', verified: 'pending' });

    const verifyButton = (row: HTMLTableRowElement): HTMLButtonElement | null =>
      row.querySelector('td.valid-site button');

    const hoverTooltip = (element: HTMLElement): string | undefined => {
      vi.useFakeTimers();
      element.dispatchEvent(new MouseEvent('mouseenter'));
      vi.advanceTimersByTime(300);
      const text = document.querySelector('[role="tooltip"]')?.textContent?.trim();
      vi.useRealTimers();
      return text;
    };

    const showRows = async (...rows: SiteTableEditRow[]): Promise<void> => {
      editFacade.editRows.set(rows);
      await fixture.whenStable();
    };

    const verifyMenuItems = async (
      row: HTMLTableRowElement,
    ): Promise<HTMLButtonElement[]> => {
      verifyButton(row)!.click();
      await fixture.whenStable();
      return Array.from(
        document.querySelectorAll<HTMLButtonElement>('.actee-popover [role="menuitem"]'),
      );
    };

    it('should offer the action on a site not yet verified', async () => {
      await showRows(PENDING_SITE_ROW);

      const button = verifyButton(bodyRows()[0]);
      expect(button?.disabled).toBe(false);
      expect(button?.getAttribute('aria-label')).toBe('Vérification du site Gymnase');
    });

    it('should offer the action on a site with missing data', async () => {
      await showRows(buildRow('site-3', { verified: 'missing' }));

      expect(verifyButton(bodyRows()[0])).not.toBeNull();
    });

    it('should not offer the action on a verified site nor on a batiment', () => {
      expect(verifyButton(bodyRows()[0])).toBeNull();
      expect(
        bodyRows()[0].querySelector('td.valid-site actee-icon-status'),
      ).not.toBeNull();
      expect(bodyRows()[1].querySelector('td.valid-site')!.children).toHaveLength(0);
    });

    it('should verify the site from the row menu', async () => {
      await showRows(PENDING_SITE_ROW);

      const items = await verifyMenuItems(bodyRows()[0]);
      expect(items.map((item) => item.textContent?.trim())).toEqual([
        VERIFIER_SITE_LABEL,
      ]);

      items[0].click();
      await fixture.whenStable();

      expect(editFacade.verifierSite).toHaveBeenCalledWith('site-2');
      expect(document.querySelector('.actee-popover')).toBeNull();
    });

    it('should expose the menu state on the button', async () => {
      await showRows(PENDING_SITE_ROW);
      const button = verifyButton(bodyRows()[0])!;
      expect(button.getAttribute('aria-expanded')).toBe('false');

      await verifyMenuItems(bodyRows()[0]);

      expect(button.getAttribute('aria-expanded')).toBe('true');
    });

    it('should close the menu on Escape', async () => {
      await showRows(PENDING_SITE_ROW);
      const [item] = await verifyMenuItems(bodyRows()[0]);

      item.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await fixture.whenStable();

      expect(document.querySelector('.actee-popover')).toBeNull();
      expect(editFacade.verifierSite).not.toHaveBeenCalled();
    });

    it('should disable the action on a site that is not located', async () => {
      await showRows(buildRow('site-4', { verified: 'pending', notLocated: true }));

      const button = verifyButton(bodyRows()[0])!;
      expect(button.disabled).toBe(true);
      expect(hoverTooltip(button)).toBe(NOT_LOCATED_VERIFY_TOOLTIP);
    });

    it('should disable the action without the write permission', async () => {
      editFacade.canWrite.set(false);
      await showRows(PENDING_SITE_ROW);

      const button = verifyButton(bodyRows()[0])!;
      expect(button.disabled).toBe(true);
      expect(hoverTooltip(button)).toBe(NO_PERMISSION_MESSAGE);
    });
  });

  describe('site selection for deletion', () => {
    const SITE_CHECKBOX_NAME =
      'Sélectionner le site Tennis Pierre Dupont pour suppression';
    const table = (): HTMLElement =>
      screen.getByRole('table', { name: 'Tableau des sites en mode Édition' });
    const siteCheckbox = (): HTMLElement =>
      within(table()).getByRole('checkbox', { name: SITE_CHECKBOX_NAME });
    const isHighlighted = (row: HTMLElement): boolean =>
      within(row).getAllByRole('cell')[0].classList.contains('selection-cell--selected');

    it('should name the selection column for assistive technologies', () => {
      expect(
        within(table()).getByRole('columnheader', {
          name: 'Sélection des sites à supprimer',
        }),
      ).toBeInTheDocument();
    });

    it('should offer a checkbox on site rows only', () => {
      expect(within(table()).getAllByRole('checkbox')).toEqual([siteCheckbox()]);
    });

    it('should toggle the site selection through the facade', async () => {
      await userEvent.click(siteCheckbox());

      expect(editFacade.toggleSiteSelection).toHaveBeenCalledWith('site-1');
    });

    it('should check a selected site and highlight it with its batiments', async () => {
      selectedSiteIds.set(new Set(['site-1']));
      await fixture.whenStable();

      expect(siteCheckbox()).toBeChecked();
      const [, siteRow, batimentRow] = within(table()).getAllByRole('row');
      expect(isHighlighted(siteRow)).toBe(true);
      expect(isHighlighted(batimentRow)).toBe(true);
    });

    it('should disable the selection without the delete permission', async () => {
      editFacade.canDelete.set(false);
      await fixture.whenStable();

      expect(siteCheckbox()).toBeDisabled();
    });
  });
});
