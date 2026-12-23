import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { testProviders } from '@testing/ds-test-helpers';
import { installJsdomLayout, uninstallJsdomLayout } from '@testing/jsdom-layout';
import {
  installVirtualScrollViewport,
  scrollVirtualViewportTo,
  uninstallVirtualScrollViewport,
  virtualScrollToCalls,
} from '@testing/virtual-scroll';
import { ActeePaginatorComponent } from '@shared/components/paginator/paginator.component';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import {
  ActeeDataTableDataConfiguration,
  ActeeDataTableHeaderConfiguration,
  ActeeDataTableRowSizeFn,
} from '@shared/components/data-table/data-table.model';

const ROW_COUNT = 1000;
const ROW_HEIGHT = 46;

type Row = ActeeDataTableDataConfiguration<{ name: string }>;

function buildRows(count: number): Row[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `${index}`,
    data: { name: `Item ${index}` },
    isSubRow: index % 10 === 9,
  }));
}

@Component({
  selector: 'actee-test-virtual-host',
  imports: [ActeeDataTableComponent],
  template: `
    <actee-data-table
      [data]="data()"
      [headersConfig]="configuration()"
      [virtualize]="virtualize()"
      [estimatedRowSize]="estimatedRowSize()"
      [expandable]="expandable()"
      [selectedRowId]="selectedRowId()"
      [scrollToSelected]="scrollToSelected()"
      (rowClicked)="onRowClicked($event)"
      (expandRow)="onExpandRow($event)"
    >
      <ng-template #row let-row="row">
        <td class="name-cell">{{ row.data.name }}</td>
        <td><input type="text" [attr.aria-label]="row.data.name" /></td>
      </ng-template>
    </actee-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class VirtualHostComponent {
  readonly data = signal<Row[]>(buildRows(ROW_COUNT));
  readonly configuration = signal<ActeeDataTableHeaderConfiguration[]>([
    { title: 'Nom', width: '200px' },
    { title: 'Saisie', width: '200px' },
  ]);
  readonly virtualize = signal(true);
  readonly expandable = signal(false);
  readonly selectedRowId = signal<string | null>(null);
  readonly scrollToSelected = signal(false);
  readonly estimatedRowSize = signal<number | ActeeDataTableRowSizeFn>(ROW_HEIGHT);

  rowClickedId: string | number | null = null;
  expandedRowId: string | null = null;

  onRowClicked(id: string | number): void {
    this.rowClickedId = id;
  }

  onExpandRow(id: string): void {
    this.expandedRowId = id;
  }
}

@Component({
  selector: 'actee-test-virtual-paginator-host',
  imports: [ActeeDataTableComponent, ActeePaginatorComponent],
  template: `
    <actee-data-table [data]="data()" [headersConfig]="configuration()" virtualize>
      <ng-template #row let-row="row">
        <td>{{ row.data.name }}</td>
      </ng-template>
      <actee-paginator [pageSize]="pageSize()" />
    </actee-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class VirtualPaginatorHostComponent {
  readonly data = signal<Row[]>(buildRows(500));
  readonly configuration = signal<ActeeDataTableHeaderConfiguration[]>([
    { title: 'Nom' },
  ]);
  readonly pageSize = signal(10);
}

function queryIn<T extends HTMLElement>(root: HTMLElement, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Élément introuvable pour le sélecteur « ${selector} »`);
  }
  return element;
}

function queryAllIn(root: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector));
}

function indexesOf(root: HTMLElement): number[] {
  return queryAllIn(root, 'tbody tr[data-index]').map((row) =>
    Number(row.getAttribute('data-index')),
  );
}

describe('ActeeDataTableComponent virtualized', () => {
  let hostComponent: VirtualHostComponent;
  let hostFixture: ComponentFixture<VirtualHostComponent>;

  function host(): HTMLElement {
    return hostFixture.nativeElement as HTMLElement;
  }

  function renderedIndexes(): number[] {
    return indexesOf(host());
  }

  function spacerCells(): HTMLElement[] {
    return queryAllIn(host(), 'tr.actee-data-table__spacer td');
  }

  async function scrollTo(offset: number): Promise<void> {
    scrollVirtualViewportTo(queryIn(host(), '.actee-data-table__scroll'), offset);
    await hostFixture.whenStable();
    await hostFixture.whenStable();
  }

  beforeEach(async () => {
    installJsdomLayout();
    installVirtualScrollViewport({ contentHeight: ROW_COUNT * ROW_HEIGHT });

    await TestBed.configureTestingModule({
      imports: [ActeeDataTableComponent, VirtualHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    hostFixture = TestBed.createComponent(VirtualHostComponent);
    hostComponent = hostFixture.componentInstance;
    await hostFixture.whenStable();
    await hostFixture.whenStable();
  });

  afterEach(() => {
    uninstallVirtualScrollViewport();
    uninstallJsdomLayout();
  });

  it('rend le corps virtualisé et marque la table', () => {
    expect(host().querySelector('tbody[acteeDataTableVirtualBody]')).toBeTruthy();
    expect(host().querySelector('tbody[acteeDataTableBody]')).toBeNull();
    expect(queryIn(host(), 'table').classList.contains('is-virtualized')).toBe(true);
  });

  it('ne rend qu une fenêtre de lignes', () => {
    const indexes = renderedIndexes();

    expect(indexes.length).toBeGreaterThan(0);
    expect(indexes.length).toBeLessThan(ROW_COUNT);
    expect(indexes[0]).toBe(0);
  });

  it('résout son conteneur de défilement par injection, sans input', () => {
    expect(renderedIndexes().length).toBeGreaterThan(0);
    expect(host().querySelector('.actee-data-table__scroll')).toBeTruthy();
  });

  it('place un espaceur après la fenêtre, et aucun avant au défilement nul', () => {
    const cells = spacerCells();

    expect(cells.length).toBe(1);
    expect(parseFloat(cells[0].style.height)).toBeGreaterThan(0);
  });

  it('donne aux espaceurs le bon colspan et les masque aux lecteurs d écran', () => {
    const spacerRow = queryIn(host(), 'tr.actee-data-table__spacer');

    expect(spacerRow.getAttribute('aria-hidden')).toBe('true');
    expect(queryIn(spacerRow, 'td').getAttribute('colspan')).toBe('2');
  });

  it('avance la fenêtre au défilement et remplit l espacement du haut', async () => {
    const before = renderedIndexes();
    await scrollTo(4000);
    const after = renderedIndexes();

    expect(after[0]).toBeGreaterThan(before[0]);
    expect(spacerCells().length).toBe(2);
    expect(parseFloat(spacerCells()[0].style.height)).toBeGreaterThan(0);
  });

  it('dimensionne les lignes non rendues avec estimatedRowSize', async () => {
    const estimatedRowSize = 60;
    const fixture = TestBed.createComponent(VirtualHostComponent);
    fixture.componentInstance.estimatedRowSize.set(estimatedRowSize);
    await fixture.whenStable();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    const spacers = queryAllIn(root, 'tr.actee-data-table__spacer td');
    const lastRenderedIndex = Math.max(...indexesOf(root));

    expect(parseFloat(spacers[spacers.length - 1].style.height)).toBe(
      (ROW_COUNT - 1 - lastRenderedIndex) * estimatedRowSize,
    );
  });

  it('accepte estimatedRowSize comme fonction différenciant les sous-lignes', async () => {
    const subRowHeight = 80;
    const fixture = TestBed.createComponent(VirtualHostComponent);
    fixture.componentInstance.estimatedRowSize.set((row) =>
      row.isSubRow === true ? subRowHeight : ROW_HEIGHT,
    );
    await fixture.whenStable();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    const spacers = queryAllIn(root, 'tr.actee-data-table__spacer td');
    const lastRenderedIndex = Math.max(...indexesOf(root));

    const expectedBottomSpacer = Array.from(
      { length: ROW_COUNT - 1 - lastRenderedIndex },
      (_, offset) => {
        const index = lastRenderedIndex + 1 + offset;
        return index % 10 === 9 ? subRowHeight : ROW_HEIGHT;
      },
    ).reduce((total, size) => total + size, 0);

    expect(parseFloat(spacers[spacers.length - 1].style.height)).toBe(
      expectedBottomSpacer,
    );

    // La même valeur fixe la hauteur réelle de chaque ligne rendue.
    const rowSizeOf = (index: number): string =>
      queryIn(root, `tr[data-index="${index}"]`).style.getPropertyValue(
        '--actee-data-table-row-size',
      );
    expect(rowSizeOf(0)).toBe(`${ROW_HEIGHT}px`);
    expect(rowSizeOf(9)).toBe(`${subRowHeight}px`);
  });

  it('expose aria-rowcount et aria-rowindex cohérents', () => {
    expect(queryIn(host(), 'table').getAttribute('aria-rowcount')).toBe(
      `${ROW_COUNT + 1}`,
    );

    expect(queryIn(host(), 'thead tr').getAttribute('aria-rowindex')).toBe('1');

    for (const row of queryAllIn(host(), 'tbody tr[data-index]')) {
      const dataIndex = Number(row.getAttribute('data-index'));
      expect(row.getAttribute('aria-rowindex')).toBe(`${dataIndex + 2}`);
    }
  });

  it('conserve le contexte du parent : clic de ligne et dépliage', async () => {
    hostComponent.expandable.set(true);
    await hostFixture.whenStable();

    const firstRow = queryIn(host(), 'tbody tr[data-index]');
    queryIn(firstRow, 'td.name-cell').dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    await hostFixture.whenStable();

    expect(hostComponent.rowClickedId).toBe('0');

    queryIn<HTMLButtonElement>(firstRow, 'td.expand-cell button').click();
    await hostFixture.whenStable();

    expect(hostComponent.expandedRowId).toBe('0');
  });

  it('ignore le clic sur un champ de saisie projeté', async () => {
    queryIn(host(), 'tbody tr[data-index] input').dispatchEvent(
      new MouseEvent('click', { bubbles: true }),
    );
    await hostFixture.whenStable();

    expect(hostComponent.rowClickedId).toBeNull();
  });

  it('rend la ligne d état vide sans espaceur quand il n y a aucune donnée', async () => {
    hostComponent.data.set([]);
    await hostFixture.whenStable();

    expect(queryIn(host(), 'tr.empty-table td').getAttribute('colspan')).toBe('2');
    expect(spacerCells().length).toBe(0);
  });

  it('demande le défilement vers la ligne sélectionnée, même hors fenêtre', async () => {
    hostComponent.scrollToSelected.set(true);
    hostComponent.selectedRowId.set('700');
    await hostFixture.whenStable();
    await hostFixture.whenStable();

    const tops = virtualScrollToCalls.map((call) => call.top ?? 0);
    expect(Math.max(...tops)).toBeGreaterThan(1000);
  });

  it('ne demande aucun défilement quand scrollToSelected est faux', async () => {
    hostComponent.selectedRowId.set('700');
    await hostFixture.whenStable();
    await hostFixture.whenStable();

    expect(virtualScrollToCalls.every((call) => (call.top ?? 0) === 0)).toBe(true);
  });

  it('reste cohérent quand des lignes sont insérées au milieu de la liste', async () => {
    const rows = hostComponent.data();
    const inserted: Row[] = Array.from({ length: 10 }, (_, k) => ({
      id: `sub-${k}`,
      data: { name: `Sous-ligne ${k}` },
      isSubRow: true,
    }));
    hostComponent.data.set([...rows.slice(0, 4), ...inserted, ...rows.slice(4)]);
    await hostFixture.whenStable();
    await hostFixture.whenStable();

    const indexes = renderedIndexes();
    const current = hostComponent.data();

    for (const row of queryAllIn(host(), 'tbody tr[data-index]')) {
      const dataIndex = Number(row.getAttribute('data-index'));
      expect(row.getAttribute('data-site-id')).toBe(current[dataIndex].id);
    }

    expect(indexes).toContain(4);
    expect(queryIn(host(), 'table').getAttribute('aria-rowcount')).toBe(
      `${ROW_COUNT + inserted.length + 1}`,
    );
  });

  it('revient au corps classique quand virtualize repasse à false', async () => {
    hostComponent.data.set(buildRows(20));
    hostComponent.virtualize.set(false);
    await hostFixture.whenStable();

    expect(host().querySelector('tbody[acteeDataTableBody]')).toBeTruthy();
    expect(host().querySelector('tbody[acteeDataTableVirtualBody]')).toBeNull();
    expect(queryAllIn(host(), 'tbody tr').length).toBe(20);
    expect(spacerCells().length).toBe(0);
    expect(renderedIndexes().length).toBe(0);
    expect(queryIn(host(), 'table').classList.contains('is-virtualized')).toBe(false);
  });
});

describe('ActeeDataTableComponent virtualized with Paginator', () => {
  let hostFixture: ComponentFixture<VirtualPaginatorHostComponent>;

  function host(): HTMLElement {
    return hostFixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    installJsdomLayout();
    installVirtualScrollViewport({ contentHeight: ROW_COUNT * ROW_HEIGHT });

    await TestBed.configureTestingModule({
      imports: [ActeeDataTableComponent, VirtualPaginatorHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    hostFixture = TestBed.createComponent(VirtualPaginatorHostComponent);
    await hostFixture.whenStable();
    await hostFixture.whenStable();
  });

  afterEach(() => {
    uninstallVirtualScrollViewport();
    uninstallJsdomLayout();
  });

  it('virtualise la tranche paginée et laisse le paginator porter le total', () => {
    const paginator = hostFixture.debugElement.query(
      By.directive(ActeePaginatorComponent),
    ).componentInstance as ActeePaginatorComponent;

    expect(paginator.length()).toBe(500);

    const indexes = indexesOf(host());

    expect(indexes.length).toBeGreaterThan(0);
    expect(indexes.length).toBeLessThanOrEqual(10);
    expect(Math.max(...indexes)).toBeLessThan(10);
  });
});
