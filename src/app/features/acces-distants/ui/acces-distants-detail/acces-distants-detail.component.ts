import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { AccesDistantsFacade } from '../../acces-distants.facade';
import { OpApiKeyRow } from '../../acces-distants.model';
import { AccesDistantsKeySummaryComponent } from '../acces-distants-key-summary/acces-distants-key-summary.component';

const STATUS_COLOR: Record<OpApiKeyRow['status'], string> = {
  active: 'var(--signal-success-85)',
  expired: 'var(--signal-error-85)',
  revoked: 'var(--surface-background-mid)',
};

@Component({
  selector: 'ipper-acces-distants-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, ButtonDirective, AccesDistantsKeySummaryComponent],
  templateUrl: './acces-distants-detail.component.html',
  styleUrl: './acces-distants-detail.component.less',
})
export class AccesDistantsDetailComponent {
  private readonly _facade = inject(AccesDistantsFacade);

  /** Paramètre `:cleId`, lié par `withComponentInputBinding`. */
  readonly cleId = input<string>();

  protected readonly statusColor = STATUS_COLOR;
  protected readonly isLoading = this._facade.isLoading;
  protected readonly creationBlocked = this._facade.creationBlocked;
  protected readonly key = computed(() => {
    const id = this.cleId();
    return this._facade.rows().find((row) => row.id === id) ?? null;
  });

  protected openDocs(): void {
    this._facade.openPartnerDocs();
  }

  protected renew(key: OpApiKeyRow): void {
    this._facade.renewKey(key);
  }

  protected revoke(key: OpApiKeyRow): void {
    void this._facade.revokeKey(key);
  }
}
