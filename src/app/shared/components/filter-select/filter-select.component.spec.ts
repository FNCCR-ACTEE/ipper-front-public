import { Component, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { FilterSelectComponent } from './filter-select.component';
import { FilterSelectOption } from './filter-select.model';

const FILTERS: FilterSelectOption[] = [
  { value: 'all', label: 'Tous mes sites', count: 12 },
  { value: 'not-located', label: 'Sites non localisés', count: 2, variant: 'error' },
];

@Component({
  imports: [FilterSelectComponent],
  template: `
    <ipper-filter-select
      [filters]="filters"
      [value]="value()"
      [canCreateView]="canCreateView()"
      (valueChange)="onValueChange($event)"
      (createView)="createView()"
      (manageViews)="manageViews()"
    />
  `,
})
class HostComponent {
  readonly filters = FILTERS;
  readonly value = signal<string | null>('all');
  readonly canCreateView = signal(true);
  readonly onValueChange = vi.fn();
  readonly createView = vi.fn();
  readonly manageViews = vi.fn();
}

describe('FilterSelectComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  const trigger = (): HTMLButtonElement =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.ipper-filter-select__trigger',
    )!;
  const open = async () => {
    trigger().click();
    await fixture.whenStable();
  };

  it('should show the selected filter with its count', () => {
    expect(trigger().textContent).toContain('Tous mes sites (12)');
  });

  it('should show the placeholder when no filter matches the value', async () => {
    host.value.set('unknown');
    await fixture.whenStable();

    expect(trigger().textContent).toContain('Filtres');
  });

  it('should emit the chosen filter', async () => {
    await open();

    screen.getByRole('option', { name: /Sites non localisés/ }).click();
    await fixture.whenStable();

    expect(host.onValueChange).toHaveBeenCalledWith('not-located');
  });

  it('should keep showing the value given by the host when it refuses the choice', async () => {
    await open();

    screen.getByRole('option', { name: /Sites non localisés/ }).click();
    await fixture.whenStable();

    expect(trigger().textContent).toContain('Tous mes sites (12)');
  });

  it('should not emit when the current filter is chosen again', async () => {
    await open();

    screen.getByRole('option', { name: /Tous mes sites/ }).click();
    await fixture.whenStable();

    expect(host.onValueChange).not.toHaveBeenCalled();
  });

  it('should emit the view actions', async () => {
    await open();
    screen.getByRole('button', { name: /Créer une vue/ }).click();
    await open();
    screen.getByRole('button', { name: /Gérer mes vues/ }).click();

    expect(host.createView).toHaveBeenCalledOnce();
    expect(host.manageViews).toHaveBeenCalledOnce();
  });

  it('should hide « Créer une vue » when no view can be created', async () => {
    host.canCreateView.set(false);
    await open();

    expect(screen.queryByRole('button', { name: /Créer une vue/ })).toBeNull();
  });
});
