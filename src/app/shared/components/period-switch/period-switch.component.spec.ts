import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, RenderResult, screen } from '@testing-library/angular';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { testProviders } from '@testing/ds-test-helpers';
import { PeriodSwitchComponent } from '@shared/components/period-switch/period-switch.component';
import {
  PERIOD_VIEW,
  PeriodView,
} from '@shared/components/period-switch/period-switch.model';

@Component({
  selector: 'ipper-test-host',
  imports: [PeriodSwitchComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ipper-period-switch
    [(view)]="view"
    [monthlyDisabled]="monthlyDisabled()"
    [monthlyDisabledHint]="hint"
  />`,
})
class TestHostComponent {
  readonly view = signal<PeriodView>(PERIOD_VIEW.ANNUELLE);
  readonly monthlyDisabled = signal(false);
  readonly hint = 'Les consommations livrées ne sont visibles qu’annuellement.';
}

describe('PeriodSwitchComponent', () => {
  let result: RenderResult<TestHostComponent>;
  let host: TestHostComponent;
  let user: UserEvent;

  beforeEach(async () => {
    user = userEvent.setup();
    result = await render(TestHostComponent, { providers: [...testProviders] });
    host = result.fixture.componentInstance;
    await result.fixture.whenStable();
  });

  it('should expose the annual option before the monthly option', () => {
    const radios = screen.getAllByRole('radio');

    expect(radios.map((radio) => radio.getAttribute('value'))).toEqual([
      PERIOD_VIEW.ANNUELLE,
      PERIOD_VIEW.MENSUELLE,
    ]);
    expect(screen.getByRole('group', { name: "Période d'affichage" })).toBeVisible();
  });

  it('should check the option matching the bound view', () => {
    expect(screen.getByRole('radio', { name: 'Annuelle' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Mensuelle' })).not.toBeChecked();
  });

  it('should update the bound view when an option is clicked', async () => {
    await user.click(screen.getByRole('radio', { name: 'Mensuelle' }));
    await result.fixture.whenStable();

    expect(host.view()).toBe(PERIOD_VIEW.MENSUELLE);
    expect(screen.getByRole('radio', { name: 'Mensuelle' })).toBeChecked();
  });

  it('should not show the explanation while the monthly option is enabled', () => {
    expect(screen.getByRole('radio', { name: 'Mensuelle' })).toBeEnabled();
    expect(
      screen.queryByText('Les consommations livrées ne sont visibles qu’annuellement.'),
    ).toBeNull();
  });

  it('should disable the monthly option and explain why when monthlyDisabled is set', async () => {
    host.monthlyDisabled.set(true);
    await result.fixture.whenStable();

    const monthly = screen.getByRole('radio', { name: 'Mensuelle' });
    expect(monthly).toBeDisabled();
    expect(monthly).toHaveAccessibleDescription(
      'Les consommations livrées ne sont visibles qu’annuellement.',
    );

    await user.click(monthly);
    await result.fixture.whenStable();

    expect(host.view()).toBe(PERIOD_VIEW.ANNUELLE);
  });
});
