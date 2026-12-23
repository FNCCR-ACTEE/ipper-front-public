import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { FieldTree, form, FormField } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { screen, within } from '@testing-library/angular';
import { AnchoredPopoverComponent } from '@shared/components/anchored-popover/anchored-popover.component';
import { InlineInputDirective } from '@shared/components/forms/inline-input/inline-input.directive';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { toRowFormModel } from '@features/site-table/edit/site-table-edit-form.utils';
import { CellInfo, CellKey } from '@features/site-table/edit/site-table-edit.model';
import {
  buildEditRow,
  siteTableEditRowTestSchema,
} from '@features/site-table/edit/site-table-edit.mock';
import { getMessageError } from '@shared/tools/error-messages';
import { EditCellControlDirective } from './edit-cell-control.directive';
import { ERROR_BUBBLE_OPEN_DELAY_MS, EditCellComponent } from './edit-cell.component';

const CELL_KEY: CellKey = { rowId: 'site-1', field: 'nom' };
const ERROR_MESSAGE = getMessageError('ER_002');

let hostField: FieldTree<string>;

@Component({
  imports: [EditCellComponent, EditCellControlDirective, FormField, InlineInputDirective],
  template: `<table>
    <tbody>
      <tr>
        <td>
          <ipper-edit-cell #cell="ipperEditCell" [cellKey]="cellKey" [field]="field">
            <input
              acteeInlineInput
              ipperEditCellControl
              aria-label="Nom du site"
              [formField]="field"
              (committed)="cell.commit()"
              (cancelled)="cell.cancel($event)"
              (focusout)="cell.leave()"
            />
          </ipper-edit-cell>
        </td>
      </tr>
    </tbody>
  </table>`,
})
class HostComponent {
  cellKey = CELL_KEY;
  field = hostField;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('EditCellComponent', () => {
  const setup = async () => {
    const info = signal<CellInfo | undefined>(undefined);
    const facade = {
      cellInfo: () => info(),
      isCellErrorModalOpen: signal(false),
      focusRequest: signal<CellKey | null>(null),
      consumeFocusRequest: vi.fn(),
      saveCell: vi.fn().mockResolvedValue(undefined),
      revertCell: vi.fn(),
      onCellFocusOut: vi.fn().mockResolvedValue(undefined),
      releaseRow: vi.fn(),
    };
    const liveAnnouncer = { announce: vi.fn().mockResolvedValue(undefined) };
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: SiteTableEditFacade, useValue: facade },
        { provide: LiveAnnouncer, useValue: liveAnnouncer },
      ],
    });
    const rowForms = TestBed.runInInjectionContext(() =>
      [toRowFormModel(buildEditRow('site-1', { nom: 'Mairie' }))].map((row) =>
        form(signal(row), siteTableEditRowTestSchema),
      ),
    );
    hostField = rowForms[0].nom;
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Nom du site' });
    return { fixture, facade, info, liveAnnouncer, input };
  };

  const type = async (
    fixture: Awaited<ReturnType<typeof setup>>['fixture'],
    input: HTMLInputElement,
    value: string,
  ) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  const bubble = (fixture: Awaited<ReturnType<typeof setup>>['fixture']) =>
    fixture.debugElement.query(By.directive(AnchoredPopoverComponent))
      ?.componentInstance as AnchoredPopoverComponent | undefined;

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mounts no error bubble while the cell is valid', async () => {
    const { fixture, input } = await setup();

    expect(bubble(fixture)).toBeUndefined();
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('mounts the error bubble on the projected control once the cell is invalid', async () => {
    const { fixture, input } = await setup();

    await type(fixture, input, '');

    expect(bubble(fixture)?.anchor()?.nativeElement).toBe(input);
  });

  it('unmounts the error bubble once the cell is valid again', async () => {
    const { fixture, input } = await setup();
    await type(fixture, input, '');
    await wait(ERROR_BUBBLE_OPEN_DELAY_MS + 50);
    await fixture.whenStable();

    await type(fixture, input, 'Mairie annexe');

    expect(bubble(fixture)).toBeUndefined();
    expect(screen.queryByText(ERROR_MESSAGE)).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('marks the control invalid and describes it with the announced error bubble', async () => {
    const { fixture, input, liveAnnouncer } = await setup();

    await type(fixture, input, '');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    await wait(ERROR_BUBBLE_OPEN_DELAY_MS + 50);
    await fixture.whenStable();

    const message = screen.getByText(ERROR_MESSAGE);
    const icon = within(message).getByRole('img', { hidden: true });
    expect(icon).toHaveAttribute('name', 'warning-round');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(input).toHaveAccessibleDescription(ERROR_MESSAGE);
    expect(liveAnnouncer.announce).toHaveBeenCalledWith(ERROR_MESSAGE, 'polite');
  });

  it('describes the control with the announced information of the cell', async () => {
    const { fixture, input, info, liveAnnouncer } = await setup();

    info.set({ title: 'Région Île-de-France', detail: 'SIREN 237 500 079' });
    await fixture.whenStable();
    await wait(ERROR_BUBBLE_OPEN_DELAY_MS + 50);
    await fixture.whenStable();

    expect(bubble(fixture)?.anchor()?.nativeElement).toBe(input);
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAccessibleDescription('Région Île-de-France SIREN 237 500 079');
    expect(liveAnnouncer.announce).toHaveBeenCalledWith(
      'Région Île-de-France SIREN 237 500 079',
      'polite',
    );
  });

  it('shows the error rather than the information of an invalid cell', async () => {
    const { fixture, input, info } = await setup();
    info.set({ title: 'Région Île-de-France', detail: 'SIREN 237 500 079' });

    await type(fixture, input, '');
    await wait(ERROR_BUBBLE_OPEN_DELAY_MS + 50);
    await fixture.whenStable();

    expect(input).toHaveAccessibleDescription(ERROR_MESSAGE);
    expect(screen.queryByText('Région Île-de-France')).not.toBeInTheDocument();
  });

  it('keeps the bubble closed while the error modal is open', async () => {
    const { fixture, input, facade } = await setup();
    facade.isCellErrorModalOpen.set(true);

    await type(fixture, input, '');
    await wait(ERROR_BUBBLE_OPEN_DELAY_MS + 50);
    await fixture.whenStable();

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText(ERROR_MESSAGE)).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('gives the focus to the control when the facade requests it for this cell', async () => {
    const { fixture, input, facade } = await setup();

    facade.focusRequest.set({ rowId: 'autre', field: 'nom' });
    await fixture.whenStable();
    expect(facade.consumeFocusRequest).not.toHaveBeenCalled();

    facade.focusRequest.set(CELL_KEY);
    await fixture.whenStable();

    expect(facade.consumeFocusRequest).toHaveBeenCalled();
    expect(input).toHaveFocus();
  });

  it('saves the cell on commit and gives the focus back to a control left on the body', async () => {
    const { input, facade } = await setup();
    facade.saveCell.mockImplementation(async () => input.blur());
    input.focus();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(facade.saveCell).toHaveBeenCalledWith(CELL_KEY);
    await vi.waitFor(() => expect(input).toHaveFocus());
  });

  it('reverts a modified cell on cancel and keeps the event from the parents', async () => {
    const { fixture, input, facade } = await setup();
    const parentEscape = vi.fn();
    document.addEventListener('keydown', parentEscape);
    await type(fixture, input, 'Mairie annexe');

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(facade.revertCell).toHaveBeenCalledWith(CELL_KEY);
    expect(parentEscape).not.toHaveBeenCalled();
    document.removeEventListener('keydown', parentEscape);
  });

  it('lets the cancel reach the parents when the cell is unchanged', async () => {
    const { input, facade } = await setup();
    const parentEscape = vi.fn();
    document.addEventListener('keydown', parentEscape);

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(facade.revertCell).toHaveBeenCalledWith(CELL_KEY);
    expect(parentEscape).toHaveBeenCalledOnce();
    document.removeEventListener('keydown', parentEscape);
  });

  it('notifies the facade when the cell is left', async () => {
    const { input, facade } = await setup();
    vi.spyOn(document, 'hasFocus').mockReturnValue(true);

    input.dispatchEvent(new FocusEvent('focusout'));

    expect(facade.onCellFocusOut).toHaveBeenCalledWith(CELL_KEY);
  });

  it('ignores a leave caused by leaving the window', async () => {
    const { input, facade } = await setup();
    vi.spyOn(document, 'hasFocus').mockReturnValue(false);

    input.dispatchEvent(new FocusEvent('focusout'));

    expect(facade.onCellFocusOut).not.toHaveBeenCalled();
  });
});
