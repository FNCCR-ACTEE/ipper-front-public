import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { SirenLookupService } from '@domains/op/siren-lookup.service';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { InputStateDirective } from '@shared/components/forms/directives/input.directives';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { Tools } from '@shared/tools/tools';

let nextSirenFieldId = 0;

const SIREN_PATTERN = /^\d{9}$/;

@Component({
  selector: 'ipper-siren-field',
  imports: [InputComponent, IconComponent, BadgeComponent, SirenPipe],
  hostDirectives: [
    { directive: InputStateDirective, inputs: ['state'], outputs: ['stateChange'] },
  ],
  templateUrl: './siren-field.component.html',
  styleUrl: './siren-field.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SirenFieldComponent implements FormValueControl<string> {
  private readonly _lookup = inject(SirenLookupService);

  protected readonly state = inject(InputStateDirective).value;
  public readonly value = model<string>('');
  public readonly touched = input(false, { transform: booleanAttribute });
  public readonly touch = output<void>();
  public readonly invalid = input(false, { transform: booleanAttribute });
  public readonly pending = input(false, { transform: booleanAttribute });
  public readonly disabled = input(false, { transform: booleanAttribute });
  public readonly readonly = input(false, { transform: booleanAttribute });

  public readonly inputId = input<string>(`siren-field-${nextSirenFieldId++}`);
  public readonly placeholder = input<string>('Saisissez un numéro SIREN');
  public readonly validMessage = input<string>('Le numéro de SIREN est valide');
  public readonly hideOrganisme = input(false, { transform: booleanAttribute });
  public readonly emptyLabel = input<string>('-');

  private readonly _organisme = this._lookup.getOrganisme(this.value);

  protected readonly organisme = computed(() => {
    if (this.invalid() || this.pending()) return undefined;
    return this._organisme();
  });

  constructor() {
    effect(() => {
      if (!this.readonly()) return;
      const siren = Tools.normalizeSiren(this.value());
      if (!SIREN_PATTERN.test(siren)) return;
      this._lookup.resolve(siren).catch(() => undefined);
    });
  }

  protected onBlur(): void {
    this.touch.emit();
  }
}
