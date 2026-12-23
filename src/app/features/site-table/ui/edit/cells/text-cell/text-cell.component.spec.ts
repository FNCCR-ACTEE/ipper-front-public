import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import { screen } from '@testing-library/angular';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { toRowFormModel } from '@features/site-table/edit/site-table-edit-form.utils';
import { CellKey } from '@features/site-table/edit/site-table-edit.model';
import {
  buildEditRow,
  siteTableEditRowTestSchema,
} from '@features/site-table/edit/site-table-edit.mock';
import { TextCellComponent } from './text-cell.component';

const CELL_KEY: CellKey = { rowId: 'site-1', field: 'nom' };
const SURFACE_KEY: CellKey = { rowId: 'bat-1', field: 'surfacePlancher' };

let hostField: FieldTree<string>;
let hostSurfaceField: FieldTree<string>;

@Component({
  imports: [TextCellComponent],
  template: `<table>
    <tbody>
      <tr>
        <td>
          <ipper-text-cell [cellKey]="cellKey" [field]="field" label="Nom du site" />
        </td>
        <td>
          <ipper-text-cell
            type="number"
            suffix="m²"
            label="Surface du bâtiment (m²)"
            [cellKey]="surfaceKey"
            [field]="surfaceField"
          />
        </td>
      </tr>
    </tbody>
  </table>`,
})
class HostComponent {
  cellKey = CELL_KEY;
  field = hostField;
  surfaceKey = SURFACE_KEY;
  surfaceField = hostSurfaceField;
}

describe('TextCellComponent', () => {
  const setup = async () => {
    const facade = {
      cellInfo: () => undefined,
      releaseRow: vi.fn(),
      isCellErrorModalOpen: signal(false),
      focusRequest: signal<CellKey | null>(null),
      consumeFocusRequest: vi.fn(),
      saveCell: vi.fn().mockResolvedValue(undefined),
      revertCell: vi.fn(),
      onCellFocusOut: vi.fn().mockResolvedValue(undefined),
    };
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: SiteTableEditFacade, useValue: facade },
        { provide: LiveAnnouncer, useValue: { announce: vi.fn() } },
      ],
    });
    const rowForms = TestBed.runInInjectionContext(() =>
      [
        toRowFormModel(buildEditRow('site-1', { nom: 'Mairie' })),
        toRowFormModel(
          buildEditRow('bat-1', { isSubRow: true, siteId: 'site-1', surface: 150 }),
        ),
      ].map((row) => form(signal(row), siteTableEditRowTestSchema)),
    );
    hostField = rowForms[0].nom;
    hostSurfaceField = rowForms[1].surfacePlancher;
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Nom du site' });
    const surfaceInput = screen.getByRole<HTMLInputElement>('textbox', {
      name: 'Surface du bâtiment (m²)',
    });
    return { facade, rowForms, fixture, input, surfaceInput };
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the value in a named textbox', async () => {
    const { input } = await setup();

    expect(input).toHaveAccessibleName('Nom du site');
    expect(input).toHaveValue('Mairie');
    expect(input).toBeValid();
  });

  it('writes the input into the form field and marks it dirty', async () => {
    const { input, rowForms } = await setup();

    input.value = 'Mairie annexe';
    input.dispatchEvent(new Event('input'));

    expect(rowForms[0].nom().value()).toBe('Mairie annexe');
    expect(rowForms[0].nom().dirty()).toBe(true);
  });

  it('saves the cell on Enter', async () => {
    const { input, facade } = await setup();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(facade.saveCell).toHaveBeenCalledWith(CELL_KEY);
  });

  it('reverts the cell on Escape', async () => {
    const { input, facade } = await setup();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(facade.revertCell).toHaveBeenCalledWith(CELL_KEY);
  });

  it('notifies the facade when the cell loses the focus', async () => {
    const { input, facade } = await setup();
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);

    input.dispatchEvent(new FocusEvent('focusout'));

    expect(facade.onCellFocusOut).toHaveBeenCalledWith(CELL_KEY);
  });

  it('keeps a text input for a text cell', async () => {
    const { input } = await setup();

    expect(input).toHaveAttribute('type', 'text');
    expect(input).not.toHaveAttribute('inputmode');
  });

  it('shows a number cell in a decimal text input aligned with the numbers', async () => {
    const { surfaceInput } = await setup();

    expect(surfaceInput).toHaveValue('150');
    expect(surfaceInput).toHaveAttribute('type', 'text');
    expect(surfaceInput).toHaveAttribute('inputmode', 'decimal');
    expect(surfaceInput.closest('ipper-text-cell')).toHaveClass('text-cell--number');
  });

  it('shows the unit after a number, hidden from assistive technologies', async () => {
    const { surfaceInput } = await setup();
    const cell = surfaceInput.closest('ipper-text-cell')!;

    expect(cell).toHaveClass('text-cell--suffixed');
    expect((cell as HTMLElement).style.getPropertyValue('--text-cell-suffix-width')).toBe(
      '2ch',
    );
    expect(cell.querySelector('.text-cell__suffix')).toHaveTextContent('m²');
    expect(cell.querySelector('.text-cell__suffix')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
    expect(surfaceInput).toHaveAccessibleName('Surface du bâtiment (m²)');
  });

  it('hides the unit when the number is empty', async () => {
    const { surfaceInput, rowForms, fixture } = await setup();
    const cell = surfaceInput.closest('ipper-text-cell')!;

    rowForms[1].surfacePlancher().value.set('');
    await fixture.whenStable();

    expect(cell).not.toHaveClass('text-cell--suffixed');
    expect(cell.querySelector('.text-cell__suffix')).toBeNull();
  });

  it('shows no unit on a cell without suffix', async () => {
    const { input } = await setup();

    expect(
      input.closest('ipper-text-cell')!.querySelector('.text-cell__suffix'),
    ).toBeNull();
  });

  it('refuses a letter in a number cell', async () => {
    const { surfaceInput } = await setup();
    const event = new KeyboardEvent('keydown', { key: 'a', cancelable: true });

    surfaceInput.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });
});
