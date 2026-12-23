import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { InvitationEmailsFormComponent } from '@shared/components/invitation-emails-form/invitation-emails-form.component';
import { ProposerAdministrateurFacade } from '../../proposer-administrateur.facade';

@Component({
  selector: 'ipper-proposer-administrateur-modal',
  imports: [InvitationEmailsFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './proposer-administrateur-modal.component.html',
  styleUrl: './proposer-administrateur-modal.component.less',
})
export class ProposerAdministrateurModalComponent {
  private readonly _facade = inject(ProposerAdministrateurFacade);

  protected readonly organisme = this._facade.organisme;
  protected readonly submitError = this._facade.submitError;
  protected readonly emails = this._facade.emails;
  protected readonly maxEmails = this._facade.maxEmails;

  protected readonly isSending = this._facade.isSending;

  protected send(emails: string[]): void {
    void this._facade.submit(emails);
  }

  protected cancel(): void {
    this._facade.cancel();
  }
}
