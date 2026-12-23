import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { InvitationEmailsFormComponent } from '@shared/components/invitation-emails-form/invitation-emails-form.component';
import { InviterColleguesFacade } from '../../inviter-collegues.facade';

@Component({
  selector: 'ipper-inviter-collegues-modal',
  imports: [InvitationEmailsFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './inviter-collegues-modal.component.html',
  styleUrl: './inviter-collegues-modal.component.less',
})
export class InviterColleguesModalComponent {
  private readonly _facade = inject(InviterColleguesFacade);

  protected readonly organisme = this._facade.organisme;
  protected readonly submitError = this._facade.submitError;
  protected readonly emails = this._facade.emails;

  protected readonly isSending = this._facade.isSending;

  protected send(emails: string[]): void {
    void this._facade.submit(emails);
  }

  protected cancel(): void {
    this._facade.cancel();
  }
}
