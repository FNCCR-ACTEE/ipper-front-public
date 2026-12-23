import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
} from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { ConfigurationPerimetreFacade } from '@features/configuration-perimetre/configuration-perimetre.facade';
import {
  DeclarationOpEnfantMotif,
  DECLARATION_OP_ENFANT_MOTIF_LABELS,
  LigneIgnoree,
} from '@domains/declarations-perimetre/declarations-perimetre.models';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';
import { InputComponent } from '@shared/components/forms/input/input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { IconName } from '@shared/components/icons/icon/icon-names';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Tools } from '@shared/tools/tools';

@Component({
  selector: 'ipper-resultat-import',
  templateUrl: './resultat-import.component.html',
  styleUrl: './resultat-import.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonDirective,
    FieldLabelComponent,
    FormField,
    IconComponent,
    InputComponent,
    TooltipDirective,
  ],
})
export class ResultatImportComponent {
  private readonly _facade = inject(ConfigurationPerimetreFacade);
  /** L'`effect` ne propage que vers la facade ; `linkedSignal` fait le retour. */
  private readonly _searchModel = linkedSignal<string, string>({
    source: this._facade.searchQuery,
    computation: (query, previous) => (query === '' ? '' : (previous?.value ?? query)),
  });

  protected readonly searchField = form(this._searchModel);
  protected readonly op = this._facade.op;
  protected readonly nbRetenues = this._facade.nbRetenues;
  protected readonly lignes = this._facade.lignesRetenuesFiltrees;
  protected readonly lignesIgnorees = this._facade.lignesIgnorees;
  protected readonly hasLignesIgnorees = this._facade.hasLignesIgnorees;
  protected readonly doublons = this._facade.doublons;
  protected readonly doublonsTooltip = computed(
    () =>
      `Ces SIREN apparaissent plusieurs fois dans votre fichier et n'ont été importés qu'une fois : ${this.doublons().join(', ')}. Vérifiez votre fichier.`,
  );

  constructor() {
    effect(() => {
      this._facade.setSearchQuery(this._searchModel());
    });
  }

  protected clearSearchQuery(): void {
    this._searchModel.set('');
  }

  protected nouvelImport(): void {
    this._facade.openRemplacerListeModal();
  }

  protected motifIcon(motif: DeclarationOpEnfantMotif): IconName {
    return motif === 'introuvable' ? 'help' : 'close';
  }

  protected motifLabel(motif: DeclarationOpEnfantMotif): string {
    if (motif === 'format_incorrect') return 'SIREN invalide';
    if (motif === 'introuvable') return 'Non-reconnu';
    return DECLARATION_OP_ENFANT_MOTIF_LABELS[motif];
  }

  /** Valeur brute : `formatSiren` tronque à 9 chiffres et inventerait un SIREN valide. */
  protected motifValeur(ligne: LigneIgnoree): string {
    return ligne.motif === 'format_incorrect'
      ? ligne.valeur
      : `SIREN ${Tools.formatSiren(ligne.valeur)}`;
  }

  protected readonly retainedLinesLabel = computed(() => {
    const n = this.nbRetenues();
    return `${n} ligne${n > 1 ? 's' : ''} importée${n > 1 ? 's' : ''} avec succès`;
  });

  protected readonly ignoredLinesLabel = computed(() => {
    const n = this.lignesIgnorees().length;
    return `${n} ligne${n > 1 ? 's' : ''} ignorée${n > 1 ? 's' : ''}`;
  });

  protected readonly collectivitesSummaryLabel = computed(() => {
    const n = this.nbRetenues();
    return `collectivité${n > 1 ? 's' : ''} adhérente${n > 1 ? 's' : ''} à`;
  });

  protected formatSiren(siren: string): string {
    return Tools.formatSiren(siren);
  }
}
