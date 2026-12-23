import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import { screen } from '@testing-library/angular';
import { NiveauHpe } from '@domains/batiment/batiment.model';
import { SiteTableEditFacade } from '@features/site-table/edit/site-table-edit.facade';
import { toRowFormModel } from '@features/site-table/edit/site-table-edit-form.utils';
import { CellKey } from '@features/site-table/edit/site-table-edit.model';
import {
  buildEditRow,
  siteTableEditRowTestSchema,
} from '@features/site-table/edit/site-table-edit.mock';
import { SelectCellOptionDirective } from './select-cell-option.directive';
import { SelectCellComponent } from './select-cell.component';
import { SelectCellOption } from './select-cell.model';

const CELL_KEY: CellKey = { rowId: 'bat-1', field: 'estChauffeRefroidi' };
const OPTIONS: SelectCellOption<boolean | null>[] = [
  { value: true, label: 'Oui' },
  { value: false, label: 'Non' },
];

const HPE_CELL_KEY: CellKey = { rowId: 'bat-1', field: 'niveauHpe' };
const HPE_OPTIONS: SelectCellOption<NiveauHpe>[] = [
  { value: NiveauHpe.NonAtteint, label: 'Bâtiment non-performant' },
  { value: NiveauHpe.Atteint, label: 'Bâtiment performant' },
];

let hostField: FieldTree<boolean | null>;
let hpeHostField: FieldTree<NiveauHpe>;

@Component({
  imports: [SelectCellComponent],
  template: `<table>
    <tbody>
      <tr>
        <td>
          <ipper-select-cell
            label="Chauffé/refroidi"
            [cellKey]="cellKey"
            [field]="field"
            [options]="options"
          />
        </td>
      </tr>
    </tbody>
  </table>`,
})
class HostComponent {
  cellKey = CELL_KEY;
  field = hostField;
  options = OPTIONS;
}

@Component({
  imports: [SelectCellComponent, SelectCellOptionDirective],
  template: `<table>
    <tbody>
      <tr>
        <td>
          <ipper-select-cell
            fitContent
            label="Niveau HPE"
            [cellKey]="cellKey"
            [field]="field"
            [options]="options"
          >
            <ng-template [ipperSelectCellOption]="options" let-niveau>
              <span class="hpe">Niveau {{ niveau }}</span>
            </ng-template>
          </ipper-select-cell>
        </td>
      </tr>
    </tbody>
  </table>`,
})
class TemplateHostComponent {
  cellKey = HPE_CELL_KEY;
  field = hpeHostField;
  options = HPE_OPTIONS;
}

describe('SelectCellComponent', () => {
  const setup = async (estChauffeRefroidi: boolean | null) => {
    const facade = {
      cellInfo: () => undefined,
      releaseRow: vi.fn(),
      isCellErrorModalOpen: signal(false),
      focusRequest: signal<CellKey | null>(null),
      consumeFocusRequest: vi.fn(),
      saveCell: vi.fn().mockResolvedValue(undefined),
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
        toRowFormModel(
          buildEditRow('bat-1', {
            isSubRow: true,
            siteId: 'site-1',
            estChauffeRefroidi,
          }),
        ),
      ].map((row) => form(signal(row), siteTableEditRowTestSchema)),
    );
    hostField = rowForms[0].estChauffeRefroidi;
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const button = screen.getByRole<HTMLButtonElement>('button', {
      name: /^Chauffé\/refroidi/,
    });
    return { fixture, facade, rowForms, button };
  };

  it('shows the current option in a named button opening a listbox', async () => {
    const { button } = await setup(false);

    expect(button).toHaveAccessibleName('Chauffé/refroidi Non');
    expect(button).toHaveAttribute('aria-haspopup', 'listbox');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows a dash when no option matches the value', async () => {
    const { button } = await setup(null);

    expect(button).toHaveAccessibleName('Chauffé/refroidi -');
  });

  it('lists the options with the current one selected', async () => {
    const { fixture, button } = await setup(false);

    button.click();
    await fixture.whenStable();

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('listbox')).toHaveAccessibleName('Chauffé/refroidi');
    expect(screen.getByRole('option', { name: 'Non' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('writes the chosen option in the field, closes the list and saves the cell', async () => {
    const { fixture, facade, rowForms, button } = await setup(false);
    button.click();
    await fixture.whenStable();

    screen.getByRole('option', { name: 'Oui' }).click();
    await fixture.whenStable();

    expect(rowForms[0].estChauffeRefroidi().value()).toBe(true);
    expect(facade.saveCell).toHaveBeenCalledExactlyOnceWith(CELL_KEY);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(button).toHaveAccessibleName('Chauffé/refroidi Oui');
  });

  it('closes the list without saving when the current option is chosen again', async () => {
    const { fixture, facade, button } = await setup(true);
    button.click();
    await fixture.whenStable();

    screen.getByRole('option', { name: 'Oui' }).click();
    await fixture.whenStable();

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(facade.saveCell).not.toHaveBeenCalled();
  });

  describe('with a projected option template', () => {
    const setupWithTemplate = async (niveauHpe: NiveauHpe) => {
      TestBed.configureTestingModule({
        imports: [TemplateHostComponent],
        providers: [
          { provide: ComponentFixtureAutoDetect, useValue: true },
          {
            provide: SiteTableEditFacade,
            useValue: {
              cellInfo: () => undefined,
              releaseRow: vi.fn(),
              isCellErrorModalOpen: signal(false),
              focusRequest: signal<CellKey | null>(null),
              consumeFocusRequest: vi.fn(),
              saveCell: vi.fn().mockResolvedValue(undefined),
            },
          },
          { provide: LiveAnnouncer, useValue: { announce: vi.fn() } },
        ],
      });
      const rowForms = TestBed.runInInjectionContext(() =>
        [
          toRowFormModel(
            buildEditRow('bat-1', { isSubRow: true, siteId: 'site-1', niveauHpe }),
          ),
        ].map((row) => form(signal(row), siteTableEditRowTestSchema)),
      );
      hpeHostField = rowForms[0].niveauHpe;
      const fixture = TestBed.createComponent(TemplateHostComponent);
      await fixture.whenStable();
      const button = screen.getByRole<HTMLButtonElement>('button', {
        name: /^Niveau HPE/,
      });
      return { fixture, button };
    };

    it('renders the current value with the template, even without a matching option', async () => {
      const { button } = await setupWithTemplate(NiveauHpe.NonRenseigne);

      expect(button).toHaveAccessibleName('Niveau HPE Niveau non_renseigne');
    });

    it('renders each option with the template', async () => {
      const { fixture, button } = await setupWithTemplate(NiveauHpe.Atteint);
      button.click();
      await fixture.whenStable();

      expect(
        screen.getAllByRole('option').map((option) => option.textContent!.trim()),
      ).toEqual(['Niveau non_atteint', 'Niveau atteint']);
      expect(screen.getByRole('option', { name: 'Niveau atteint' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    it('sizes the list to its content, never narrower than the button measured on opening', async () => {
      const { fixture, button } = await setupWithTemplate(NiveauHpe.Atteint);
      Object.defineProperty(button, 'offsetWidth', { value: 240 });
      button.click();
      await fixture.whenStable();

      const pane = document.querySelector<HTMLElement>('.cdk-overlay-pane')!;
      expect(pane.style.width).toBe('auto');
      expect(pane.style.minWidth).toBe('240px');
    });
  });
});
