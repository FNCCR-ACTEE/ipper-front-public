import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  linkedSignal,
  inject,
  signal,
} from '@angular/core';
import { FirstConnectionTunnelFacade } from '@features/first-connection/first-connection-tunnel.facade';
import { ChipsInputComponent } from '@shared/components/forms/chips-input/chips-input.component';
import { applyEach, form, FormField, required } from '@angular/forms/signals';
import { siren } from '@shared/tools/signal-validators';
import { SirenPipe } from '@shared/pipes/siren.pipe';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { SpinnerComponent } from '@shared/components/spinner/spinner.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { Tools } from '@shared/tools/tools';
import { VerifiedOp } from '@domains/op/op.models';

@Component({
  selector: 'ipper-organism-selection',
  imports: [
    InfoboxComponent,
    IconComponent,
    FormFieldComponent,
    TooltipDirective,
    ChipsInputComponent,
    FormField,
    ErrorMessageComponent,
    ButtonDirective,
    SirenPipe,
    InputComponent,
    SpinnerComponent,
  ],
  templateUrl: './organism-selection.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./../first-connection-shared.less', './organism-selection.component.less'],
})
export class OrganismSelectionComponent {
  private readonly _facade = inject(FirstConnectionTunnelFacade);
  protected readonly sirenVerified = this._facade.sirenVerified;
  protected readonly verifyingIndexes = this._facade.verifyingSirenIndexes;
  protected readonly results = this._facade.organismList;
  protected readonly verifiedCount = this._facade.verifiedSirenCount;
  protected readonly unknownCount = this._facade.unknownSirenCount;
  protected readonly sortedResults = this._facade.sortedSirenResults;
  protected sirenList = form(
    signal<string[]>([...this._facade.rawSirenList()]),
    (path) => {
      applyEach(path, (s) => siren(s));
    },
  );
  protected readonly sirenCorrectionForm = form(
    // Les saisies en cours sont conservées quand une autre ligne change (retrait,
    // correction validée) : on les retrouve par référence de ligne.
    linkedSignal<VerifiedOp[], string[]>({
      source: this.results,
      computation: (results, previous) =>
        results.map((result) => {
          const previousIndex = previous?.source.indexOf(result) ?? -1;
          return previousIndex >= 0
            ? (previous?.value[previousIndex] ?? result.input)
            : result.input;
        }),
    }),
    (path) => {
      applyEach(path, (s) => {
        required(s);
        siren(s);
      });
    },
  );
  protected invalidSirenIndexes = computed(() =>
    this.sirenList()
      .value()
      .flatMap((_, i) => (this.sirenList[i]().invalid() ? [i] : [])),
  );
  protected readonly canVerify = computed(
    () => this.sirenList().value().length > 0 && this.invalidSirenIndexes().length === 0,
  );
  protected separators = signal([',', ';', ' ']);

  verifySirenList(): void {
    this._facade.verifySirenList(this.sirenList().value());
  }

  addSirens(): void {
    this.sirenList().value.set([...this._facade.rawSirenList()]);
    this._facade.editSirenList();
  }

  onSirenCorrection(index: number, value: string): void {
    const field = this.sirenCorrectionForm[index]();
    field.value.set(value);
    if (field.valid()) {
      void this._facade.correctSiren(index, Tools.normalizeSiren(value));
    }
  }

  onDuplicateSirens(sirens: string[]): void {
    this._facade.notifyDuplicateSirens(sirens);
  }

  removeOp(index: number): void {
    this._facade.removeOp(index);
  }
}
