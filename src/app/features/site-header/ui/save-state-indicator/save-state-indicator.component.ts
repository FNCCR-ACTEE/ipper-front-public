import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { SaveState } from '@features/site-table/edit/site-table-edit.model';

const SAVE_STATE_LABELS: Record<SaveState, string> = {
  idle: 'Aucun changement enregistré.',
  dirty: 'Modification en cours',
  saving: 'Sauvegarde en cours',
  saved: 'Sauvegardé',
  error: 'Échec de la sauvegarde',
};

@Component({
  selector: 'ipper-save-state-indicator',
  imports: [IconComponent, SpinnerComponent],
  templateUrl: './save-state-indicator.component.html',
  styleUrl: './save-state-indicator.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"save-state--" + saveState()',
  },
})
export class SaveStateIndicatorComponent {
  public readonly saveState = input<SaveState>('idle');
  public readonly minutesSinceLastSave = input<number | null>(null);

  protected readonly stateLabel = computed(() => SAVE_STATE_LABELS[this.saveState()]);
  protected readonly elapsedLabel = computed(() =>
    this.saveState() === 'saved' ? ` il y a ${this.minutesSinceLastSave() ?? 0} min` : '',
  );
}
