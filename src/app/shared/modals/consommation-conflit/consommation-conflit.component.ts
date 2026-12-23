import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonCardComponent } from '@shared/components/buttons/button-card/button-card.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import type { IconName } from '@shared/components/icons/icon/icon-names';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import {
  CONSOMMATION_SOURCE,
  ConsommationSource,
} from '@domains/consommations-pdl/consommations-pdl-types';
import { RequiredFieldsLegendComponent } from '@shared/components/required-fields-legend/required-fields-legend.component';
import { ConsommationVolumePipe } from '@shared/pipes/consommation.pipe';
import { ConsommationUtils } from '@shared/tools/consommation-pdl.utils';
import { formatShortDate } from '@shared/tools/tools';
import {
  ConsommationConflitModalInput,
  ConsommationConflitModalOutput,
} from './consommation-conflit.types';
import { ModalClose, ModalService } from '../../components/modal/modal.service';

const EMPTY_INPUT: ConsommationConflitModalInput = {
  periodeLabel: '',
  distributor: '',
  unit: '',
  manuelle: { valeur: null, date: null },
  api: { valeur: null, date: null },
};

interface ConflitCard {
  source: ConsommationSource;
  valeur: number | null;
  dateLabel: string;
  badgeLabel: string;
  badgeColor: string;
  icon: IconName;
}

@Component({
  selector: 'ipper-consommation-conflit',
  imports: [
    BadgeComponent,
    ButtonCardComponent,
    ButtonDirective,
    ConsommationVolumePipe,
    FieldLabelComponent,
    IconComponent,
    InfoboxComponent,
    RequiredFieldsLegendComponent,
  ],
  templateUrl: './consommation-conflit.component.html',
  styleUrl: './consommation-conflit.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConsommationConflitComponent {
  private readonly _modalService = inject(ModalService);

  protected readonly input = computed(
    () => (this._modalService.data() as ConsommationConflitModalInput) ?? EMPTY_INPUT,
  );

  protected readonly selected = signal<ConsommationSource | null>(null);

  protected readonly alertTitle = computed(
    () => `${this.input().distributor} a transmis un relevé après votre saisie manuelle.`,
  );

  protected readonly cards = computed<ConflitCard[]>(() => {
    const { manuelle, api, distributor } = this.input();
    return [
      {
        source: CONSOMMATION_SOURCE.MANUAL,
        valeur: manuelle.valeur,
        dateLabel: dateLabel('Saisi', manuelle.date),
        badgeLabel: 'Saisie manuelle avant relevé',
        badgeColor: 'var(--surface-background-empty)',
        icon: 'keyboard',
      },
      {
        source: CONSOMMATION_SOURCE.API,
        valeur: api.valeur,
        dateLabel: dateLabel('Reçu', api.date),
        badgeLabel: `Relevé ${distributor}`,
        badgeColor: 'var(--signal-success-alpha-20)',
        icon: 'remote',
      },
    ];
  });

  protected readonly impact = computed(() => {
    const source = this.selected();
    if (!source) {
      return null;
    }
    const { manuelle, api, periodeLabel, distributor, unit } = this.input();
    const manuelleLabel = valueLabel(manuelle.valeur, unit);
    const apiLabel = valueLabel(api.valeur, unit);

    return source === CONSOMMATION_SOURCE.MANUAL
      ? `Une correction manuelle fixe la valeur à ${manuelleLabel} pour ${periodeLabel}. ` +
          `La donnée d'origine ${distributor} (${apiLabel}) reste archivée et accessible.`
      : `La valeur de ${apiLabel} est retenue pour ${periodeLabel}. ` +
          `Votre saisie initiale de ${manuelleLabel} est conservée dans l'historique de l'application.`;
  });

  protected select(source: ConsommationSource): void {
    this.selected.set(source);
  }

  protected cancel(): void {
    this._modalService.close();
  }

  protected confirm(): void {
    const sourceRetenue = this.selected();
    if (!sourceRetenue) {
      return;
    }
    const closeValue: ModalClose<ConsommationConflitModalOutput> = {
      type: 'close',
      value: { sourceRetenue },
    };
    this._modalService.close(closeValue);
  }
}

function valueLabel(valeur: number | null, unit: string): string {
  return valeur === null
    ? `- ${unit}`
    : `${ConsommationUtils.formatConsommation(valeur)} ${unit}`;
}

function dateLabel(verb: string, date: string | null): string {
  const formatted = formatShortDate(date);
  return formatted ? `${verb} le ${formatted}` : 'date inconnue';
}
