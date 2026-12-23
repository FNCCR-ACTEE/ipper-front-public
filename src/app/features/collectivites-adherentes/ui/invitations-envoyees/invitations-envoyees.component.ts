import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { LinkComponent } from '@shared/components/link/link.component';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import { sentInvitationLabel } from '../../collectivites-adherentes.texts';

export const VISIBLE_INVITATIONS_COUNT = 3;

@Component({
  selector: 'ipper-invitations-envoyees',
  templateUrl: './invitations-envoyees.component.html',
  styleUrl: './invitations-envoyees.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LinkComponent],
})
export class InvitationsEnvoyeesComponent {
  private readonly _facade = inject(CollectivitesAdherentesFacade);
  private readonly _isExpanded = signal(false);

  protected readonly invitations = this._facade.invitations;

  protected readonly rows = computed(() => {
    const invitations = this._isExpanded()
      ? this.invitations()
      : this.invitations().slice(0, VISIBLE_INVITATIONS_COUNT);
    return invitations.map((invitation) => ({
      key: `${invitation.email}-${invitation.createdAt}`,
      label: sentInvitationLabel(invitation),
    }));
  });

  protected readonly isExpanded = this._isExpanded.asReadonly();

  protected readonly canToggle = computed(
    () => this.invitations().length > VISIBLE_INVITATIONS_COUNT,
  );

  constructor() {
    this._facade.trackInvitations();
  }

  protected toggle(): void {
    this._isExpanded.update((isExpanded) => !isExpanded);
  }
}
