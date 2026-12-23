import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { ConfigurationPerimetreFacade } from '@features/configuration-perimetre/configuration-perimetre.facade';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { LinkComponent } from '@shared/components/link/link.component';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FileInputDirective } from '@shared/components/forms/file-input/file-input.directive';
import { FileInputAttachmentDirective } from '@shared/components/forms/file-input/file-input-attachment/file-input-attachment.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { IconStatusComponent } from '@shared/components/icons/icon-status/icon-status.component';

@Component({
  selector: 'ipper-remplacer-liste',
  imports: [
    ButtonDirective,
    ErrorMessageComponent,
    FileInputAttachmentDirective,
    FileInputDirective,
    FormField,
    FormRoot,
    IconComponent,
    IconStatusComponent,
    LinkComponent,
  ],
  templateUrl: './remplacer-liste.component.html',
  styleUrl: './remplacer-liste.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemplacerListeComponent {
  private readonly _facade = inject(ConfigurationPerimetreFacade);

  protected readonly form = this._facade.remplacerListeForm;
  protected readonly acceptedExtensions = this._facade.acceptedExtensions;
  protected readonly apercuSiren = this._facade.apercuSiren;
  protected readonly modeleHeader = this._facade.modeleHeader;
  protected readonly fichier = this._facade.fichier;
  protected readonly lectureProgress = this._facade.lectureProgress;
  protected readonly controleError = this._facade.controleError;
  protected readonly isControleEnCours = this._facade.isControleEnCours;

  protected readonly erreurLocale = computed(() => {
    const field = this.form.files();
    return this.fichier() && field.errors().length ? field.errors()[0].message : null;
  });

  protected readonly messageErreur = computed(
    () => this.erreurLocale() ?? this.controleError(),
  );

  protected readonly enErreur = computed(() => this.messageErreur() !== null);

  protected readonly validationImpossible = computed(
    () =>
      !this.fichier() ||
      this.enErreur() ||
      this.lectureProgress() < 100 ||
      this.isControleEnCours(),
  );

  protected downloadModele(): void {
    this._facade.downloadModeleSiren();
  }

  protected removeFichier(): void {
    this._facade.removeFichier();
  }

  protected close(): void {
    this._facade.closeRemplacerListeModal();
  }
}
