import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AdminAssistantsIaFacade } from '@features/admin-assistants-ia/admin-assistants-ia.facade';
import { AdminAssistantsIaStore } from '@features/admin-assistants-ia/admin-assistants-ia.store';
import { AdminAssistantsIaComponent } from '@features/admin-assistants-ia/ui/admin-assistants-ia.component';

@Component({
  selector: 'ipper-admin-assistants-ia-page',
  imports: [AdminAssistantsIaComponent],
  providers: [AdminAssistantsIaFacade, AdminAssistantsIaStore],
  templateUrl: './admin-assistants-ia.page.html',
  styleUrl: './admin-assistants-ia.page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAssistantsIaPage {}
