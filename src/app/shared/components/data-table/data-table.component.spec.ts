import { ScrollDispatcher } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, DebugElement, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { testProviders } from '@testing/ds-test-helpers';
import { ActeePaginatorComponent } from '@shared/components/paginator/paginator.component';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';

@Component({
  selector: 'actee-test-data-table-host',
  imports: [ActeeDataTableComponent],
  template: `
    <actee-data-table
      [data]="data()"
      [selectedRowId]="selectedRowId()"
      [expandable]="expandable()"
      [headersConfig]="configuration()"
      [sortable]="sortable()"
      [displaySortable]="displaySortable()"
      (rowClicked)="onRowClicked($event)"
      (loadNextRows)="onLoadNextRows()"
      (expandRow)="onExpandRow($event)"
    >
      <ng-template #row let-row="row" let-index="index">
        <td>{{ row.data.name }}</td>
        <td>{{ row.data.value }}</td>
      </ng-template>
    </actee-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostComponent {
  readonly data = signal<
    { id: string; data: { name: string; value: string }; [key: string]: unknown }[]
  >([
    { id: '1', data: { name: 'Item 1', value: 'Value 1' } },
    { id: '2', data: { name: 'Item 2', value: 'Value 2' }, isSubRow: true },
    { id: '3', data: { name: 'Item 3', value: 'Value 3' } },
  ]);
  readonly selectedRowId = signal<string | null>(null);
  readonly expandable = signal(false);
  readonly configuration = signal<ActeeDataTableHeaderConfiguration[]>([
    { title: 'Nom' },
    { title: 'Valeur' },
  ]);
  readonly sortable = signal(true);
  readonly displaySortable = signal(false);

  rowClickedId: string | number | null = null;
  loadNextRowsCalled = false;
  expandedRowId: string | null = null;

  onRowClicked(id: string | number): void {
    this.rowClickedId = id;
  }

  onLoadNextRows(): void {
    this.loadNextRowsCalled = true;
  }

  onExpandRow(id: string): void {
    this.expandedRowId = id;
  }
}

/** `DebugElement.nativeElement` est typé `any` : ce helper garde les assertions typées. */
function nativeOf(debugElement: DebugElement): HTMLElement {
  return debugElement.nativeElement as HTMLElement;
}

describe('ActeeDataTableComponent', () => {
  let component: ActeeDataTableComponent;
  let hostComponent: TestHostComponent;
  let hostFixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActeeDataTableComponent, TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    hostFixture = TestBed.createComponent(TestHostComponent);
    hostComponent = hostFixture.componentInstance;
    await hostFixture.whenStable();

    const dataTable = hostFixture.debugElement.query(
      By.directive(ActeeDataTableComponent),
    );
    component = dataTable.componentInstance as ActeeDataTableComponent;
  });

  describe('Component Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with default values', () => {
      expect(component.selectedRowId()).toBeNull();
      expect(component.expandable()).toBe(false);
      expect(component.sortValue()).toEqual({
        active: null,
        direction: 'desc',
      });
    });

    it('should place the infinite scroll detection inside the scroll container', () => {
      const acteeInfiniteScroll = hostFixture.debugElement.query(
        By.css('[acteeInfiniteScroll]'),
      );
      expect(nativeOf(acteeInfiniteScroll).parentElement?.classList).toContain(
        'actee-data-table__scroll',
      );
    });

    it('should register the scroll container as a scroll ancestor of its cells for CDK overlays', () => {
      const scrollContainer = nativeOf(
        hostFixture.debugElement.query(By.css('.actee-data-table__scroll')),
      );
      const cell = nativeOf(hostFixture.debugElement.query(By.css('tbody td')));

      const ancestors =
        TestBed.inject(ScrollDispatcher).getAncestorScrollContainers(cell);

      expect(
        ancestors.map((scrollable) => scrollable.getElementRef().nativeElement),
        'overlays anchored in a cell must follow the table scroll',
      ).toContain(scrollContainer);
    });
  });

  describe('Input Properties', () => {
    it('should accept data input', () => {
      expect(component.data()).toEqual(hostComponent.data());
    });

    it('should accept selectedRowId input', async () => {
      hostComponent.selectedRowId.set('1');
      await hostFixture.whenStable();
      expect(component.selectedRowId()).toBe('1');
    });

    it('should accept expandable input', async () => {
      hostComponent.expandable.set(true);
      await hostFixture.whenStable();
      expect(component.expandable()).toBe(true);
    });

    it('should accept configuration input', async () => {
      const config = [{ title: 'col1' }, { title: 'col2' }, { title: 'col3' }];
      hostComponent.configuration.set(config);
      await hostFixture.whenStable();
      expect(component.headersConfig()).toEqual(config);
    });

    it('should accept tooltipConfiguration input', async () => {
      const config = [
        { title: 'col1', tooltip: 'Tooltip 1' },
        { title: 'col2', tooltip: 'Tooltip 2' },
        { title: 'col3' },
      ];

      hostComponent.configuration.set(config);
      await hostFixture.whenStable();
      expect(component.headersConfig()).toEqual(config);
    });

    it('should accept sortable input', async () => {
      hostComponent.sortable.set(false);
      await hostFixture.whenStable();
      expect(component.sortable()).toBe(false);
    });

    it('should accept displaySortable input', async () => {
      hostComponent.displaySortable.set(true);
      await hostFixture.whenStable();
      expect(component.displaySortable()).toBe(true);
    });
  });

  describe('sort', () => {
    it('should set active column with asc direction on first sort', () => {
      component.sort('Nom');

      expect(component.sortValue()).toEqual({
        active: 'Nom',
        direction: 'asc',
      });
    });

    it('should toggle direction from asc to desc when sorting same column', () => {
      component.sort('Nom');
      component.sort('Nom');

      expect(component.sortValue()).toEqual({
        active: 'Nom',
        direction: 'desc',
      });
    });

    it('should toggle direction from desc to asc when sorting same column', () => {
      component.sort('Nom');
      component.sort('Nom');
      component.sort('Nom');

      expect(component.sortValue()).toEqual({
        active: 'Nom',
        direction: 'asc',
      });
    });

    it('should reset direction to asc when sorting a different column', () => {
      component.sort('Nom');
      component.sort('Nom'); // now desc
      component.sort('Valeur');

      expect(component.sortValue()).toEqual({
        active: 'Valeur',
        direction: 'asc',
      });
    });

    it('should not sort when sortable is false', async () => {
      hostComponent.sortable.set(false);
      await hostFixture.whenStable();

      component.sort('Nom');

      expect(component.sortValue()).toEqual({
        active: null,
        direction: 'desc',
      });
    });
  });

  describe('expand', () => {
    it('should emit expandRow event with correct id', () => {
      const emitSpy = vi
        .spyOn(component.expandRow, 'emit')
        .mockImplementation(() => undefined);

      component.expand('test-id');

      expect(emitSpy).toHaveBeenCalledWith('test-id');
    });

    it('should emit expandRow event for different ids', () => {
      const emitSpy = vi
        .spyOn(component.expandRow, 'emit')
        .mockImplementation(() => undefined);

      component.expand('id-1');
      component.expand('id-2');

      expect(emitSpy).toHaveBeenCalledTimes(2);
      expect(emitSpy).toHaveBeenCalledWith('id-1');
      expect(emitSpy).toHaveBeenCalledWith('id-2');
    });
  });

  describe('isLastSubItem', () => {
    const mockData = [
      { id: '1', isSubRow: false, data: {} },
      { id: '2', isSubRow: true, data: {} },
      { id: '3', isSubRow: true, data: {} },
      { id: '4', isSubRow: false, data: {} },
    ];

    it('should return true for last sub item followed by non-sub item', () => {
      const result = component.isLastSubItem(mockData, 2, mockData[2]);
      expect(result).toBe(true);
    });

    it('should return false for sub item followed by another sub item', () => {
      const result = component.isLastSubItem(mockData, 1, mockData[1]);
      expect(result).toBe(false);
    });

    it('should return false for non-sub item', () => {
      const result = component.isLastSubItem(mockData, 0, mockData[0]);
      expect(result).toBe(false);
    });

    it('should return true for last sub item at end of array', () => {
      const dataWithSubAtEnd = [
        { id: '1', isSubRow: false, data: {} },
        { id: '2', isSubRow: true, data: {} },
      ];
      const result = component.isLastSubItem(dataWithSubAtEnd, 1, dataWithSubAtEnd[1]);
      expect(result).toBe(true);
    });

    it('should return false when data is null', () => {
      const result = component.isLastSubItem(null, 0, {
        id: '1',
        isSubRow: true,
        data: {},
      });
      expect(result).toBe(false);
    });

    it('should return false when row has no isSubRow property', () => {
      const dataWithoutSubRow = [
        { id: '1', data: {} },
        { id: '2', data: {} },
      ];
      const result = component.isLastSubItem(dataWithoutSubRow, 0, dataWithoutSubRow[0]);
      expect(result).toBe(false);
    });
  });

  describe('renderedData', () => {
    it('should return all data when no paginator is present', () => {
      expect(component.renderedData()).toEqual(hostComponent.data());
    });
  });

  describe('Host Integration', () => {
    it('should render the data table element', () => {
      const dataTable = hostFixture.debugElement.query(
        By.directive(ActeeDataTableComponent),
      );
      expect(dataTable).toBeTruthy();
    });

    it('should emit loadNextRows to host', () => {
      component.loadNextRows.emit();
      expect(hostComponent.loadNextRowsCalled).toBe(true);
    });

    it('should emit expandRow to host', () => {
      component.expandRow.emit('test-id');
      expect(hostComponent.expandedRowId).toBe('test-id');
    });

    it('should emit rowClicked to host', () => {
      component.rowClicked.emit('1');
      expect(hostComponent.rowClickedId).toBe('1');
    });

    it('should update data when host data changes', async () => {
      const newData = [{ id: '4', data: { name: 'New Item', value: 'New Value' } }];
      hostComponent.data.set(newData);
      await hostFixture.whenStable();

      expect(component.data()).toEqual(newData);
    });
  });

  describe('Template Rendering', () => {
    it('should render rows from data', async () => {
      await hostFixture.whenStable();

      const rows = hostFixture.debugElement.queryAll(By.css('tbody tr'));
      expect(rows.length).toBe(3);
    });

    it('should use the classic body and not the virtualized one by default', () => {
      const table = hostFixture.debugElement.query(By.css('table'));

      expect(
        hostFixture.debugElement.query(By.css('tbody[acteeDataTableBody]')),
      ).toBeTruthy();
      expect(
        hostFixture.debugElement.query(By.css('tbody[acteeDataTableVirtualBody]')),
      ).toBeNull();
      expect(nativeOf(table).classList.contains('is-virtualized')).toBe(false);
    });

    it('should not add virtualization attributes or spacer rows by default', () => {
      expect(
        hostFixture.debugElement.queryAll(By.css('tbody tr[data-index]')).length,
      ).toBe(0);
      expect(
        hostFixture.debugElement.queryAll(By.css('tr.actee-data-table__spacer')).length,
      ).toBe(0);
      expect(
        nativeOf(hostFixture.debugElement.query(By.css('table'))).getAttribute(
          'aria-rowcount',
        ),
      ).toBeNull();
    });

    it('should keep every row free of aria-rowindex by default', () => {
      const rows = hostFixture.debugElement.queryAll(By.css('tbody tr'));

      for (const row of rows) {
        expect(nativeOf(row).getAttribute('aria-rowindex')).toBeNull();
      }

      expect(
        nativeOf(hostFixture.debugElement.query(By.css('thead tr'))).getAttribute(
          'aria-rowindex',
        ),
      ).toBeNull();
    });

    it('should flag only the rows in error', async () => {
      hostComponent.data.set([
        { id: '1', data: { name: 'Item 1', value: 'Value 1' }, isError: true },
        { id: '2', data: { name: 'Item 2', value: 'Value 2' } },
      ]);
      await hostFixture.whenStable();

      const rows = hostFixture.debugElement.queryAll(By.css('tbody tr'));
      expect(nativeOf(rows[0]).classList).toContain('error');
      expect(nativeOf(rows[1]).classList).not.toContain('error');
    });

    it('should render column headers from configuration', async () => {
      await hostFixture.whenStable();

      const headers = hostFixture.debugElement.queryAll(By.css('thead th'));
      expect(headers.length).toBe(2);
      expect((headers[0].nativeElement as HTMLElement).textContent?.trim()).toBe('Nom');
      expect((headers[1].nativeElement as HTMLElement).textContent?.trim()).toBe(
        'Valeur',
      );
    });

    it('should render the default header when no header template is provided', async () => {
      await hostFixture.whenStable();

      expect(component.headerTemplate()).toBeUndefined();
      const headerCells = hostFixture.debugElement.queryAll(
        By.css('thead th .actee-data-table__header-cell'),
      );
      expect(headerCells.length).toBe(2);
    });

    it('should render sort icons in the default header when displaySortable is true', async () => {
      hostComponent.displaySortable.set(true);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const sortIcons = hostFixture.debugElement.queryAll(By.css('thead .sort-icon'));
      expect(sortIcons.length).toBe(2);
      expect(nativeOf(sortIcons[0]).getAttribute('role')).toBe('button');
      expect(nativeOf(sortIcons[0]).classList).not.toContain('disabled');
    });

    it('should disable sort icons in the default header when sortable is false', async () => {
      hostComponent.displaySortable.set(true);
      hostComponent.sortable.set(false);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const sortIcons = hostFixture.debugElement.queryAll(By.css('thead .sort-icon'));
      expect(sortIcons.length).toBe(2);
      expect(nativeOf(sortIcons[0]).classList).toContain('disabled');
      expect(nativeOf(sortIcons[0]).getAttribute('role')).toBeNull();
    });

    it('should apply selected class on selected row', async () => {
      hostComponent.selectedRowId.set('1');
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const selectedRow = hostFixture.debugElement.query(By.css('tr.selected'));
      expect(selectedRow).toBeTruthy();
      expect(
        (selectedRow.nativeElement as HTMLElement).getAttribute('data-site-id'),
      ).toBe('1');
    });

    it('should show empty template when data is empty', async () => {
      hostComponent.data.set([]);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const emptyRow = hostFixture.debugElement.query(By.css('.empty-table'));
      expect(emptyRow).toBeTruthy();
    });

    it('should render expand column when expandable is true', async () => {
      hostComponent.expandable.set(true);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const expandHeader = hostFixture.debugElement.query(By.css('th.expand-cell'));
      expect(expandHeader).toBeTruthy();

      const expandCells = hostFixture.debugElement.queryAll(By.css('td.expand-cell'));
      expect(expandCells.length).toBe(3);
    });

    it('should render the expand control as a native acteeButton exposing its state', async () => {
      hostComponent.expandable.set(true);
      hostComponent.data.update(([first, ...rest]) => [
        { ...first, isExpanded: true },
        ...rest,
      ]);
      await hostFixture.whenStable();

      const buttons = hostFixture.debugElement
        .queryAll(By.css('td.expand-cell button'))
        .map((button) => nativeOf(button));

      expect(buttons.length).toBe(3);
      expect(buttons[0].classList, 'styled by the acteeButton directive').toContain(
        'actee-button',
      );
      expect(buttons[0].getAttribute('type')).toBe('button');
      expect(buttons[0].getAttribute('aria-label')).toBe('Masquer le contenu');
      expect(buttons[0].getAttribute('aria-expanded')).toBe('true');
      expect(buttons[2].getAttribute('aria-label')).toBe('Afficher le contenu');
      expect(buttons[2].getAttribute('aria-expanded')).toBe('false');
      expect(
        buttons[1].hasAttribute('aria-expanded'),
        'a sub row has nothing to expand',
      ).toBe(false);
    });

    it('should hide the chevron of a row that cannot expand', async () => {
      hostComponent.expandable.set(true);
      hostComponent.data.update((rows) =>
        rows.map((row) => (row.id === '3' ? { ...row, canExpand: false } : row)),
      );
      await hostFixture.whenStable();

      const button = nativeOf(
        hostFixture.debugElement.queryAll(By.css('td.expand-cell button'))[2],
      );

      expect(button.classList).toContain('none');
      expect(button.hasAttribute('aria-expanded')).toBe(false);
    });

    it('should emit expandRow when the expand button is clicked', async () => {
      hostComponent.expandable.set(true);
      await hostFixture.whenStable();

      nativeOf(hostFixture.debugElement.query(By.css('td.expand-cell button'))).click();

      expect(hostComponent.expandedRowId).toBe('1');
    });

    it('should not render expand column when expandable is false', () => {
      const expandHeader = hostFixture.debugElement.query(By.css('th.expand-cell'));
      expect(expandHeader).toBeNull();
    });

    it('should emit rowClicked when a row is clicked', async () => {
      await hostFixture.whenStable();

      const firstCell = hostFixture.debugElement.query(By.css('tbody tr td'));
      nativeOf(firstCell).click();

      expect(hostComponent.rowClickedId).toBe('1');
    });

    it('should not apply table-layout: fixed when no column defines a width', async () => {
      await hostFixture.whenStable();

      expect(component.hasFixedColumns()).toBe(false);
      const table = hostFixture.debugElement.query(By.css('table'));
      expect(nativeOf(table).classList).not.toContain('fixed-layout');
    });

    it('should apply table-layout: fixed as soon as one column defines a width', async () => {
      hostComponent.configuration.set([
        { title: 'Nom', width: '280px' },
        { title: 'Valeur' },
      ]);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      expect(component.hasFixedColumns()).toBe(true);
      const table = hostFixture.debugElement.query(By.css('table'));
      expect(nativeOf(table).classList).toContain('fixed-layout');
    });

    it('should render one col per column, with the width set in the configuration', async () => {
      hostComponent.configuration.set([
        { title: 'Nom', width: '280px' },
        { title: 'Valeur' },
      ]);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const cols = hostFixture.debugElement.queryAll(By.css('colgroup col'));
      expect(cols.length).toBe(2);
      expect(nativeOf(cols[0]).style.width).toBe('280px');
      expect(nativeOf(cols[1]).style.width).toBe('');
    });

    it('should render a col for the expand column when expandable is true', async () => {
      hostComponent.expandable.set(true);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const cols = hostFixture.debugElement.queryAll(By.css('colgroup col'));
      expect(cols.length).toBe(3);
      expect(nativeOf(cols[0]).classList).toContain('expand-col-width');
    });

    it('should floor the fixed table width at the sum of its columns, expand column and padding included', async () => {
      hostComponent.configuration.set([
        { title: 'Nom', width: '120px' },
        { title: 'Valeur', width: 'var(--size-144)' },
      ]);
      hostComponent.expandable.set(true);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const table = nativeOf(hostFixture.debugElement.query(By.css('table')));
      expect(table.getAttribute('style')).toContain(
        'min-width: calc(var(--size-40) + 120px + var(--size-144) + 2 * var(--spacing-16))',
      );
    });

    it('should not set an inline min-width when the table is not fixed', async () => {
      hostComponent.configuration.set([{ title: 'Nom' }, { title: 'Valeur' }]);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const table = nativeOf(hostFixture.debugElement.query(By.css('table')));
      expect(table.style.minWidth).toBe('');
    });

    it('should keep table and column widths stable when a later row has much longer content', async () => {
      hostComponent.configuration.set([
        { title: 'Nom', width: '120px' },
        { title: 'Valeur', width: '120px' },
      ]);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      const table = nativeOf(hostFixture.debugElement.query(By.css('table')));
      const firstNameCell = nativeOf(
        hostFixture.debugElement.query(By.css('tbody tr td')),
      );
      const tableWidthBefore = table.getBoundingClientRect().width;
      const columnWidthBefore = firstNameCell.getBoundingClientRect().width;

      hostComponent.data.update((rows) => [
        ...rows,
        { id: '4', data: { name: 'A'.repeat(500), value: 'x' } },
      ]);
      await hostFixture.whenStable();
      await hostFixture.whenStable();

      expect(table.getBoundingClientRect().width).toBe(tableWidthBefore);
      expect(firstNameCell.getBoundingClientRect().width).toBe(columnWidthBefore);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty data array', async () => {
      hostComponent.data.set([]);
      await hostFixture.whenStable();

      expect(component.data()).toEqual([]);
      expect(component.renderedData()).toEqual([]);
    });

    it('should handle null selectedRowId', async () => {
      hostComponent.selectedRowId.set(null);
      await hostFixture.whenStable();

      expect(component.selectedRowId()).toBeNull();
    });
  });
});

// Tests avec Paginator
@Component({
  selector: 'actee-test-data-table-with-paginator-host',
  imports: [ActeeDataTableComponent, ActeePaginatorComponent],
  template: `
    <actee-data-table
      [data]="data()"
      [headersConfig]="[{ title: 'Nom' }, { title: 'Valeur' }]"
    >
      <ng-template #row let-row="row">
        <td>{{ row.data.name }}</td>
        <td>{{ row.data.value }}</td>
      </ng-template>
      <actee-paginator [pageSize]="pageSize()" />
    </actee-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostWithPaginatorComponent {
  readonly data = signal<{ id: string; data: { name: string; value: string } }[]>([]);
  readonly pageSize = signal(3);
}

describe('ActeeDataTableComponent with Paginator', () => {
  let component: ActeeDataTableComponent;
  let paginator: ActeePaginatorComponent;
  let hostComponent: TestHostWithPaginatorComponent;
  let hostFixture: ComponentFixture<TestHostWithPaginatorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        ActeeDataTableComponent,
        ActeePaginatorComponent,
        TestHostWithPaginatorComponent,
      ],
      providers: [...testProviders],
    }).compileComponents();

    hostFixture = TestBed.createComponent(TestHostWithPaginatorComponent);
    hostComponent = hostFixture.componentInstance;

    const testData = [];
    for (let i = 1; i <= 25; i++) {
      testData.push({ id: String(i), data: { name: `Item ${i}`, value: `Value ${i}` } });
    }
    hostComponent.data.set(testData);
    await hostFixture.whenStable();

    const dataTable = hostFixture.debugElement.query(
      By.directive(ActeeDataTableComponent),
    );
    component = dataTable.componentInstance as ActeeDataTableComponent;

    const paginatorDebug = hostFixture.debugElement.query(
      By.directive(ActeePaginatorComponent),
    );
    paginator = paginatorDebug.componentInstance as ActeePaginatorComponent;
  });

  it('should detect paginator via contentChild', () => {
    expect(component.paginator()).toBeTruthy();
  });

  it('should synchronize paginator length with data length', async () => {
    await hostFixture.whenStable();
    component.renderedData();
    expect(paginator.length()).toBe(25);
  });

  it('should return first page of data by default', async () => {
    await hostFixture.whenStable();
    const rendered = component.renderedData();

    expect(rendered.length).toBe(3);
    expect(rendered[0].id).toBe('1');
    expect(rendered[1].id).toBe('2');
    expect(rendered[2].id).toBe('3');
  });

  it('should return correct data for page 2', async () => {
    paginator.pageIndex.set(1);
    await hostFixture.whenStable();
    const rendered = component.renderedData();

    expect(rendered.length).toBe(3);
    expect(rendered[0].id).toBe('4');
    expect(rendered[1].id).toBe('5');
    expect(rendered[2].id).toBe('6');
  });

  it('should return correct data for last page', async () => {
    // 25 items, pageSize 3 => 9 pages, last page has 1 item
    paginator.pageIndex.set(8);
    await hostFixture.whenStable();
    const rendered = component.renderedData();

    expect(rendered.length).toBe(1);
    expect(rendered[0].id).toBe('25');
  });

  it('should update data when navigating with nextPage', async () => {
    await hostFixture.whenStable();
    expect(component.renderedData()[0].id).toBe('1');

    paginator.nextPage();
    await hostFixture.whenStable();
    expect(component.renderedData()[0].id).toBe('4');
  });

  it('should update paginator length when data source changes', async () => {
    await hostFixture.whenStable();
    expect(paginator.length()).toBe(25);

    const newData = [...hostComponent.data()];
    for (let i = 26; i <= 30; i++) {
      newData.push({ id: String(i), data: { name: `Item ${i}`, value: `Value ${i}` } });
    }
    hostComponent.data.set(newData);
    await hostFixture.whenStable();
    component.renderedData();

    expect(paginator.length()).toBe(30);
  });

  it('should render paginator element in the template', async () => {
    await hostFixture.whenStable();
    const paginatorElement = hostFixture.debugElement.query(By.css('actee-paginator'));
    expect(paginatorElement).toBeTruthy();
  });

  it('should display correct number of rows based on pageSize', async () => {
    await hostFixture.whenStable();
    const rows = hostFixture.debugElement.queryAll(By.css('tbody tr'));
    expect(rows.length).toBe(3);
  });
});

// Tests avec un header projeté
@Component({
  selector: 'actee-test-data-table-custom-header-host',
  imports: [ActeeDataTableComponent],
  template: `
    <actee-data-table
      [data]="data()"
      [headersConfig]="configuration()"
      [expandable]="expandable()"
      [sortable]="sortable()"
      [displaySortable]="true"
      [headerMatchesColumns]="headerMatchesColumns()"
    >
      <ng-template
        #header
        let-columns="columns"
        let-sortValue="sortValue"
        let-sort="sort"
        let-contextSortable="sortable"
        let-contextDisplaySortable="displaySortable"
        let-contextExpandable="expandable"
      >
        <th class="custom-header__select"></th>
        @for (column of columns; track column.title) {
          <th class="custom-header__cell" (click)="sort(column.title)">
            {{ column.title }}
          </th>
        }
        <th class="custom-header__flags">
          {{ contextSortable }}|{{ contextDisplaySortable }}|{{ contextExpandable }}|{{
            sortValue.active
          }}|{{ sortValue.direction }}
        </th>
      </ng-template>

      <ng-template #row let-row="row">
        <td>{{ row.data.name }}</td>
        <td>{{ row.data.value }}</td>
      </ng-template>
    </actee-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestHostWithCustomHeaderComponent {
  readonly data = signal<{ id: string; data: { name: string; value: string } }[]>([
    { id: '1', data: { name: 'Item 1', value: 'Value 1' } },
  ]);
  readonly configuration = signal<ActeeDataTableHeaderConfiguration[]>([
    { title: 'Nom' },
    { title: 'Valeur' },
  ]);
  readonly expandable = signal(false);
  readonly sortable = signal(true);
  readonly headerMatchesColumns = signal(false);
}

describe('ActeeDataTableComponent with custom header', () => {
  let component: ActeeDataTableComponent;
  let hostComponent: TestHostWithCustomHeaderComponent;
  let hostFixture: ComponentFixture<TestHostWithCustomHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActeeDataTableComponent, TestHostWithCustomHeaderComponent],
      providers: [...testProviders],
    }).compileComponents();

    hostFixture = TestBed.createComponent(TestHostWithCustomHeaderComponent);
    hostComponent = hostFixture.componentInstance;
    await hostFixture.whenStable();

    const dataTable = hostFixture.debugElement.query(
      By.directive(ActeeDataTableComponent),
    );
    component = dataTable.componentInstance as ActeeDataTableComponent;
  });

  it('should detect the projected header template', () => {
    expect(component.headerTemplate()).toBeTruthy();
  });

  it('should render the projected header instead of the default one', () => {
    expect(
      hostFixture.debugElement.query(By.css('thead .actee-data-table__header-cell')),
    ).toBeNull();
    expect(hostFixture.debugElement.query(By.css('thead .sort-icon'))).toBeNull();
    expect(
      hostFixture.debugElement.query(By.css('th.custom-header__select')),
    ).toBeTruthy();
  });

  it('should render the projected header inside the thead row', () => {
    const headerCells = hostFixture.debugElement.queryAll(By.css('thead tr > th'));

    expect(headerCells.length).toBe(4);
    expect(nativeOf(headerCells[0]).classList).toContain('custom-header__select');
    expect(nativeOf(headerCells[1]).textContent.trim()).toBe('Nom');
    expect(nativeOf(headerCells[2]).textContent.trim()).toBe('Valeur');
  });

  it('should expose the columns in the header context', () => {
    const columnCells = hostFixture.debugElement.queryAll(
      By.css('th.custom-header__cell'),
    );

    expect(component.headerContext().columns).toEqual(hostComponent.configuration());
    expect(columnCells.map((cell) => nativeOf(cell).textContent?.trim())).toEqual([
      'Nom',
      'Valeur',
    ]);
  });

  it('should expose one column id per column in the header context', () => {
    expect(component.headerContext().columnIds.length).toBe(
      hostComponent.configuration().length,
    );
    expect(component.headerContext().columnIds).toEqual(component.columnIds());
  });

  it('should expose the sorting and expandable flags in the header context', () => {
    const flags = hostFixture.debugElement.query(By.css('th.custom-header__flags'));

    expect(nativeOf(flags).textContent.trim()).toBe('true|true|false||desc');
  });

  it('should not render a colgroup, since the projected header may not match headersConfig', async () => {
    hostComponent.configuration.set([
      { title: 'Nom', width: '280px' },
      { title: 'Valeur' },
    ]);
    hostComponent.expandable.set(true);
    await hostFixture.whenStable();

    expect(hostFixture.debugElement.query(By.css('colgroup'))).toBeNull();
  });

  it('should render a colgroup once the host declares headerMatchesColumns', async () => {
    hostComponent.configuration.set([
      { title: 'Nom', width: '280px' },
      { title: 'Valeur' },
    ]);
    hostComponent.headerMatchesColumns.set(true);
    await hostFixture.whenStable();

    const cols = hostFixture.debugElement.queryAll(By.css('colgroup col'));

    expect(cols.length).toBe(2);
    expect(nativeOf(cols[0]).style.width).toBe('280px');
  });

  it('should keep table-layout auto with a projected header, even with widths', async () => {
    hostComponent.configuration.set([
      { title: 'Nom', width: '280px' },
      { title: 'Valeur' },
    ]);
    hostComponent.headerMatchesColumns.set(true);
    await hostFixture.whenStable();

    expect(component.hasFixedColumns()).toBe(false);
    expect(
      nativeOf(hostFixture.debugElement.query(By.css('table'))).classList.contains(
        'fixed-layout',
      ),
    ).toBe(false);
  });

  it('should not apply table-layout: fixed even when a column defines a width', async () => {
    hostComponent.configuration.set([
      { title: 'Nom', width: '280px' },
      { title: 'Valeur' },
    ]);
    await hostFixture.whenStable();

    expect(component.hasFixedColumns()).toBe(false);
    const table = hostFixture.debugElement.query(By.css('table'));
    expect(nativeOf(table).classList).not.toContain('fixed-layout');
  });

  it('should update the header context when inputs change', async () => {
    hostComponent.sortable.set(false);
    hostComponent.expandable.set(true);
    await hostFixture.whenStable();

    const flags = hostFixture.debugElement.query(By.css('th.custom-header__flags'));

    expect(component.headerContext().sortable).toBe(false);
    expect(component.headerContext().expandable).toBe(true);
    expect(nativeOf(flags).textContent.trim()).toBe('false|true|true||desc');
  });

  it('should keep the expand header cell rendered by the data table', async () => {
    hostComponent.expandable.set(true);
    await hostFixture.whenStable();

    const headerCells = hostFixture.debugElement.queryAll(By.css('thead tr > th'));

    expect(headerCells.length).toBe(5);
    expect(nativeOf(headerCells[0]).classList).toContain('expand-cell');
    expect(nativeOf(headerCells[1]).classList).toContain('custom-header__select');
  });

  it('should sort when the projected header calls the context sort callback', async () => {
    const firstColumn = hostFixture.debugElement.queryAll(
      By.css('th.custom-header__cell'),
    )[0];

    firstColumn.triggerEventHandler('click', null);
    await hostFixture.whenStable();
    expect(component.sortValue()).toEqual({ active: 'Nom', direction: 'asc' });

    firstColumn.triggerEventHandler('click', null);
    await hostFixture.whenStable();
    expect(component.sortValue()).toEqual({ active: 'Nom', direction: 'desc' });
  });

  it('should reflect the updated sort value in the header context', async () => {
    hostFixture.debugElement
      .queryAll(By.css('th.custom-header__cell'))[1]
      .triggerEventHandler('click', null);
    await hostFixture.whenStable();

    const flags = hostFixture.debugElement.query(By.css('th.custom-header__flags'));

    expect(component.headerContext().sortValue).toEqual({
      active: 'Valeur',
      direction: 'asc',
    });
    expect(nativeOf(flags).textContent.trim()).toBe('true|true|false|Valeur|asc');
  });

  it('should not sort from the projected header when sortable is false', async () => {
    hostComponent.sortable.set(false);
    await hostFixture.whenStable();

    hostFixture.debugElement
      .queryAll(By.css('th.custom-header__cell'))[0]
      .triggerEventHandler('click', null);
    await hostFixture.whenStable();

    expect(component.sortValue()).toEqual({ active: null, direction: 'desc' });
  });

  it('should keep the empty row colspan based on headersConfig', async () => {
    hostComponent.data.set([]);
    hostComponent.expandable.set(true);
    await hostFixture.whenStable();
    await hostFixture.whenStable();

    const emptyCell = hostFixture.debugElement.query(By.css('tr.empty-table td'));

    expect(nativeOf(emptyCell).getAttribute('colspan')).toBe('3');
  });
});

@Component({
  selector: 'actee-test-data-table-inline-host',
  imports: [ActeeDataTableComponent],
  template: `
    <actee-data-table
      [data]="data"
      [headersConfig]="headers"
      (rowClicked)="onRowClicked($event)"
    >
      <ng-template #row let-row="row" let-columnIds="columnIds">
        <td>{{ row.data.name }}</td>
        <td><input [aria-labelledby]="columnIds[1]" [value]="row.data.value" /></td>
        <td>
          <button type="button" aria-haspopup="listbox" [aria-labelledby]="columnIds[2]">
            <span>Choisir</span>
          </button>
        </td>
        <td><button type="button">Action</button></td>
        <td><input type="checkbox" aria-label="Sélectionner" /></td>
      </ng-template>
    </actee-data-table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class InlineCellsHostComponent {
  readonly data = [{ id: '1', data: { name: 'Item 1', value: 'Value 1' } }];
  readonly headers: ActeeDataTableHeaderConfiguration[] = [
    { title: 'Nom' },
    { title: 'Valeur' },
    { title: 'Type' },
    { title: 'Actions' },
    { title: 'Sélection' },
  ];

  rowClickedIds: (string | number)[] = [];

  onRowClicked(id: string | number): void {
    this.rowClickedIds.push(id);
  }
}

describe('ActeeDataTableComponent with inline inputs', () => {
  let fixture: ComponentFixture<InlineCellsHostComponent>;
  let host: InlineCellsHostComponent;
  let table: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InlineCellsHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(InlineCellsHostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
    table = fixture.nativeElement as HTMLElement;
  });

  describe('row click', () => {
    it('should not emit rowClicked when clicking an input of the row', () => {
      // Act
      table.querySelector<HTMLInputElement>('tbody input')!.click();

      // Assert
      expect(host.rowClickedIds, 'editing a cell must not select the row').toEqual([]);
    });

    it('should not emit rowClicked when clicking inside a list trigger of the row', () => {
      // Act
      table.querySelector<HTMLElement>('tbody [aria-haspopup] span')!.click();

      // Assert
      expect(host.rowClickedIds, 'opening a list must not select the row').toEqual([]);
    });

    it('should still emit rowClicked when clicking a read-only cell', () => {
      // Act
      table.querySelector<HTMLElement>('tbody td')!.click();

      // Assert
      expect(host.rowClickedIds).toEqual(['1']);
    });

    it('should keep emitting rowClicked when clicking a plain button of the row', () => {
      // Act
      table.querySelector<HTMLElement>('tbody button:not([aria-haspopup])')!.click();

      // Assert
      expect(host.rowClickedIds, 'existing buttons keep their behaviour').toEqual(['1']);
    });

    it('should still emit rowClicked when clicking a checkbox of the row', () => {
      // Act
      table.querySelector<HTMLInputElement>('tbody input[type="checkbox"]')!.click();

      // Assert
      expect(host.rowClickedIds, 'a checkbox is the row selection control').toEqual([
        '1',
      ]);
    });
  });

  describe('column headers', () => {
    it('should give each default header a column scope and a unique id', () => {
      // Arrange
      const headers = Array.from(
        table.querySelectorAll<HTMLTableCellElement>('thead th'),
      );
      const ids = headers.map((th) => th.id);

      // Assert
      expect(headers.every((th) => th.getAttribute('scope') === 'col')).toBe(true);
      expect(
        ids.every((id) => !!id),
        'every header should have an id',
      ).toBe(true);
      expect(new Set(ids).size, 'header ids should be unique').toBe(ids.length);
    });

    it('should expose the header ids to the row template', () => {
      // Arrange
      const valueHeaderId =
        table.querySelectorAll<HTMLTableCellElement>('thead th')[1].id;
      const input = table.querySelector<HTMLInputElement>('tbody input')!;

      // Assert
      expect(
        input.getAttribute('aria-labelledby'),
        'columnIds[1] should be the id of the second header',
      ).toBe(valueHeaderId);
    });

    it('should give two tables distinct header ids', async () => {
      // Arrange
      const other = TestBed.createComponent(InlineCellsHostComponent);
      await other.whenStable();
      const otherId = (other.nativeElement as HTMLElement).querySelector('thead th')!.id;

      // Assert
      expect(otherId).not.toBe(table.querySelector('thead th')!.id);
    });
  });
});
