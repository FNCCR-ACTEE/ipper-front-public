import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField, FormRoot } from '@angular/forms/signals';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { ActeeDataTableComponent } from '@shared/components/data-table/data-table.component';
import type { ActeeDataTableHeaderConfiguration } from '@shared/components/data-table/data-table.model';
import { ErrorMessageComponent } from '@shared/components/forms/error-message/error-message.component';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { FileInputAttachmentDirective } from '@shared/components/forms/file-input/file-input-attachment/file-input-attachment.directive';
import { FileInputDirective } from '@shared/components/forms/file-input/file-input.directive';
import { FormFieldComponent } from '@shared/components/forms/form-field/form-field.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { TextareaInputComponent } from '@shared/components/forms/textarea-input/textarea-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { AdminDeclarationsOpEnfantsStore } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.store';
import { ImportHorsPlateformeFormService } from '@domains/admin/declarations-op-enfants/form/import-hors-plateforme-form.service';
import { AdminImportHorsPlateformeFacade } from '@features/admin-import-hors-plateforme/admin-import-hors-plateforme.facade';
import { AdminImportHorsPlateformeStore } from '@features/admin-import-hors-plateforme/admin-import-hors-plateforme.store';
import { SirenFieldComponent } from '@shared/components/siren-field/siren-field.component';
import { SirenPipe } from '@shared/pipes/siren.pipe';

const LIGNES_RETENUES_HEADERS: ActeeDataTableHeaderConfiguration[] = [
  { title: 'SIREN' },
  { title: 'Raison sociale' },
];

const LIGNES_IGNOREES_HEADERS: ActeeDataTableHeaderConfiguration[] = [
  { title: 'Valeur lue' },
  { title: 'Motif' },
];

@Component({
  selector: 'ipper-admin-import-hors-plateforme',
  imports: [
    FormRoot,
    FormField,
    FormFieldComponent,
    FieldLabelComponent,
    ErrorMessageComponent,
    InputComponent,
    TextareaInputComponent,
    InfoboxComponent,
    IconComponent,
    BadgeComponent,
    ButtonDirective,
    ActeeDataTableComponent,
    SirenFieldComponent,
    FileInputDirective,
    FileInputAttachmentDirective,
    SirenPipe,
  ],
  providers: [
    AdminImportHorsPlateformeFacade,
    AdminImportHorsPlateformeStore,
    AdminDeclarationsOpEnfantsStore,
    ImportHorsPlateformeFormService,
  ],
  templateUrl: './admin-import-hors-plateforme.component.html',
  styleUrl: './admin-import-hors-plateforme.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminImportHorsPlateformeComponent {
  private readonly _facade = inject(AdminImportHorsPlateformeFacade);

  protected readonly form = this._facade.form;
  protected readonly acceptedExtensions = this._facade.acceptedExtensions;
  protected readonly isImporting = this._facade.isImporting;
  protected readonly declaration = this._facade.declaration;
  protected readonly controle = this._facade.controle;
  protected readonly opLabel = this._facade.opLabel;
  protected readonly lignesRetenuesRows = this._facade.lignesRetenuesRows;
  protected readonly lignesIgnoreesRows = this._facade.lignesIgnoreesRows;
  protected readonly doublons = this._facade.doublons;

  protected get LIGNES_RETENUES_HEADERS() {
    return LIGNES_RETENUES_HEADERS;
  }

  protected get LIGNES_IGNOREES_HEADERS() {
    return LIGNES_IGNOREES_HEADERS;
  }

  protected removeFile(): void {
    this._facade.removeFile();
  }

  protected newImport(): void {
    this._facade.newImport();
  }
}
