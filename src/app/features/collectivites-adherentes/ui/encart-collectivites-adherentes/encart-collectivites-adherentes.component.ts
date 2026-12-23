import { NgOptimizedImage } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { CollectivitesAdherentesFacade } from '../../collectivites-adherentes.facade';
import { ScenarioCollectivitesAdherentes } from '../../collectivites-adherentes.scenario';
import {
  declareButtonLabel,
  EncartFormat,
  NO_ADMIN_TITLE,
  noAdminText,
  notifyAdminsLabel,
  pendingAdminsText,
  pendingAdminsTitle,
  undeclaredAdminText,
  undeclaredAdminTitle,
} from '../../collectivites-adherentes.texts';
import { InvitationsEnvoyeesComponent } from '../invitations-envoyees/invitations-envoyees.component';

interface EncartContent {
  color: 'violet' | 'jaune';
  title: string;
  text: string;
}

@Component({
  selector: 'ipper-encart-collectivites-adherentes',
  templateUrl: './encart-collectivites-adherentes.component.html',
  styleUrl: './encart-collectivites-adherentes.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonDirective,
    IconComponent,
    NgOptimizedImage,
    InvitationsEnvoyeesComponent,
  ],
  host: {
    '[class]': 'hostClass()',
    '[hidden]': '!content()',
  },
})
export class EncartCollectivitesAdherentesComponent {
  private readonly _facade = inject(CollectivitesAdherentesFacade);

  readonly format = input<EncartFormat>('page');
  readonly declarationOpened = output<void>();

  protected readonly scenario = this._facade.scenario;
  protected readonly isNotifying = this._facade.isNotifying;
  protected readonly notifyLabel = computed(() =>
    notifyAdminsLabel(this._facade.adminCount()),
  );
  protected readonly showsInvitations = computed(
    () =>
      this.format() === 'page' &&
      this.scenario() === ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN,
  );
  protected readonly declareLabel = computed(() => declareButtonLabel(this.format()));

  protected readonly content = computed((): EncartContent | null => {
    const organisme = this._facade.organisme();
    switch (this.scenario()) {
      case ScenarioCollectivitesAdherentes.UNDECLARED_ADMIN:
        return {
          color: 'violet',
          title: undeclaredAdminTitle(organisme),
          text: undeclaredAdminText(organisme, this._facade.otherUsersCount()),
        };
      case ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITH_ADMIN:
        return {
          color: 'jaune',
          title: pendingAdminsTitle(organisme, this._facade.adminCount()),
          text: pendingAdminsText(organisme),
        };
      case ScenarioCollectivitesAdherentes.UNDECLARED_USER_WITHOUT_ADMIN:
        return {
          color: 'jaune',
          title: NO_ADMIN_TITLE,
          text: noAdminText(organisme),
        };
      default:
        return null;
    }
  });

  protected readonly buttonSize = computed(() =>
    this.format() === 'drawer' ? 'small' : 'medium',
  );

  protected readonly illustration = computed(
    () => `images/collectivites-adherentes-${this.content()?.color ?? 'jaune'}.svg`,
  );

  protected readonly illustrationSize = computed(() =>
    this.format() === 'drawer' ? 60 : 80,
  );

  protected readonly hostClass = computed(() => {
    const color = this.content()?.color ?? 'jaune';
    return `encart-collectivites-adherentes--${color} encart-collectivites-adherentes--${this.format()}`;
  });

  constructor() {
    this._facade.refresh();
  }

  protected get Scenario(): typeof ScenarioCollectivitesAdherentes {
    return ScenarioCollectivitesAdherentes;
  }

  protected openDeclaration(): void {
    this._facade.openDeclaration();
    this.declarationOpened.emit();
  }

  protected notifyAdmins(): void {
    void this._facade.notifyAdmins();
  }

  protected proposeAdmin(): void {
    this._facade.proposeAdmin();
  }

  protected contactSupport(): void {
    this._facade.contactSupport();
  }
}
