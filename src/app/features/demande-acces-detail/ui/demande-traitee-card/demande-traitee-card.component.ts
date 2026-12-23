import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { LinkComponent } from '@shared/components/link/link.component';
import { UserRightsTableComponent } from '@shared/components/user-rights-table/user-rights-table.component';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { DemandeTraiteeView } from '../../demande-acces-detail.model';

@Component({
  selector: 'ipper-demande-traitee-card',
  imports: [
    BadgeComponent,
    IconComponent,
    InfoboxComponent,
    LinkComponent,
    UserRightsTableComponent,
    SirenPipe,
  ],
  templateUrl: './demande-traitee-card.component.html',
  styleUrl: './demande-traitee-card.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemandeTraiteeCardComponent {
  readonly demande = input.required<DemandeTraiteeView>();

  protected readonly isAccepted = computed(() => this.demande().statut === 'accepted');
  protected readonly titleId = computed(
    () => `demande-traitee-${this.demande().id}-title`,
  );
  protected readonly title = computed(
    () =>
      `Demande ${this.isAccepted() ? 'acceptée' : 'refusée'} le ${this.demande().dateTraitementLabel}`,
  );
}
