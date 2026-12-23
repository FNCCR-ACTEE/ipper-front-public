import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { EmptyFormValueTemplateDirective } from '@shared/components/forms/directives/input.directives';
import { SelectInputComponent } from '@shared/components/forms/select-input/select-input.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import {
  AdresseSuggestionOption,
  AdresseSuggestionType,
} from '@domains/adresses/adresses.models';
import { AdressesUtils } from '@domains/adresses/adresses.utils';
import { injectModal } from '@shared/components/modal/modal.service';
import {
  SaisieAdresseManuelleData,
  SaisieAdresseManuelleModalComponent,
} from '@shared/components/saisie-adresse-manuelle-modal/saisie-adresse-manuelle-modal.component';
import { AdresseNonVerifieeBadgeComponent } from '@shared/components/adresse-non-verifiee-badge/adresse-non-verifiee-badge.component';
import {
  AdresseSelection,
  AdresseSuggestionCourante,
} from '@features/identite-site/models/identite-site-form.model';

/** Valeur interne : ne doit jamais être envoyée comme identifiant BAN. */
const ADRESSE_IMPORT_OPTION = '__adresse_import__';

export interface AdresseFieldAppearance {
  label: 'complete' | 'rue';
  fallback?: string | null;
  listMinWidth?: string | number;
}

const DEFAULT_APPEARANCE: AdresseFieldAppearance = { label: 'complete' };

@Component({
  selector: 'ipper-adresse-suggestion-select',
  imports: [
    NgTemplateOutlet,
    AdresseNonVerifieeBadgeComponent,
    BadgeComponent,
    EmptyFormValueTemplateDirective,
    IconComponent,
    SelectInputComponent,
    TooltipDirective,
  ],
  templateUrl: './adresse-suggestion-select.component.html',
  styleUrl: './adresse-suggestion-select.component.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(focusout)': 'onFocusOut($event)',
  },
})
export class AdresseSuggestionSelectComponent implements FormValueControl<AdresseSelection | null> {
  private readonly _element = inject(ElementRef<HTMLElement>);
  private readonly _document = inject(DOCUMENT);
  private readonly _modal = injectModal();
  private readonly _select = viewChild(SelectInputComponent);
  private readonly _fallbackInputId = `adresse-suggestion-${crypto.randomUUID()}`;

  readonly value = model<AdresseSelection | null>(null);
  readonly touched = input(false, { transform: booleanAttribute });
  readonly touch = output<void>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });

  readonly options = input.required<AdresseSuggestionOption[]>();
  readonly suggestionsEmpty = input(false, { transform: booleanAttribute });
  readonly currentAdresse = input<AdresseSuggestionCourante | null>(null);
  readonly importAdresse = input<string | null>(null);
  readonly importAdresseAlwaysListed = input(false, { transform: booleanAttribute });
  readonly placeholder = input('Veuillez choisir une option');
  readonly appearance = input<AdresseFieldAppearance>(DEFAULT_APPEARANCE);
  readonly inputId = input<string>();
  readonly maxHeight = input(320);
  readonly distanceTooltip = input("Distance entre l'adresse et la parcelle principale");

  protected readonly emptyValueTemplate = contentChild(EmptyFormValueTemplateDirective, {
    read: TemplateRef,
  });
  protected readonly selectInputId = computed(
    () => this.inputId() || this._fallbackInputId,
  );
  private readonly _showsRue = computed(() => this.appearance().label === 'rue');
  protected readonly listMinWidth = computed(() => this.appearance().listMinWidth ?? '');

  protected readonly suggestionValue = computed(() => {
    const current = this.value();
    return current?.source === 'suggeree' ? current.valeur : null;
  });
  protected readonly hasImportAdresse = computed(() =>
    Boolean(this.importAdresse()?.trim()),
  );
  protected readonly listOptions = computed((): AdresseSuggestionOption[] => {
    const suggestions = this.options();
    const importTexte = this.importAdresse()?.trim();
    if (!importTexte) return suggestions;
    const importOption: AdresseSuggestionOption = {
      value: ADRESSE_IMPORT_OPTION,
      label: importTexte,
      rue: importTexte,
      commune: '',
      distanceLabel: '',
      type: 'proximite_parcelle',
      source: 'import',
    };
    if (this.importAdresseAlwaysListed()) return [importOption, ...suggestions];
    if (suggestions.length > 0 || !this.suggestionsEmpty()) return suggestions;
    return [importOption];
  });
  /**
   * Libellé de la suggestion choisie. Conservé quand la liste se recharge et
   * ne contient plus temporairement l'option, pour que le champ ne se vide pas.
   */
  private readonly _suggestionLabel = linkedSignal<string | null, string | null>({
    source: () => {
      const current = this.value();
      if (current?.source !== 'suggeree') return null;
      const option = this.listOptions().find(
        (candidate) => candidate.value === current.valeur,
      );
      if (!option) return null;
      return this._showsRue() ? option.rue : option.label;
    },
    computation: (label, previous) => {
      if (label) return label;
      const current = untracked(() => this.value());
      return current?.source === 'suggeree' ? (previous?.value ?? null) : null;
    },
  });

  protected onValueChange(value: string | null): void {
    if (value === ADRESSE_IMPORT_OPTION) {
      this.confirmImportAdresse();
      return;
    }
    if (!value) return;
    this.value.set({ source: 'suggeree', valeur: value });
    this.touch.emit();
  }

  protected isImportOption(option: AdresseSuggestionOption): boolean {
    return option.source === 'import';
  }

  protected async openManualEntry(): Promise<void> {
    this.closeDropdown();
    const current = this.value();
    const adresse = await this._modal.open<string, SaisieAdresseManuelleData>({
      type: 'open',
      component: SaisieAdresseManuelleModalComponent,
      title: 'Saisir une adresse manuellement',
      size: 'small',
      data: { adresse: current?.source === 'manuelle' ? current.valeur : null },
    });
    if (adresse) {
      this.value.set({ source: 'manuelle', valeur: adresse });
      this.touch.emit();
    }
    this.focusTrigger();
  }

  private confirmImportAdresse(): void {
    const importAdress = this.importAdresse()?.trim();
    if (!importAdress) return;
    this._select()?.value.set(null);
    this.value.set({ source: 'manuelle', valeur: importAdress });
    this.touch.emit();
  }

  private closeDropdown(): void {
    const backdrop = this._document.querySelector('.actee-select-input__backdrop');
    if (backdrop instanceof HTMLElement) {
      backdrop.click();
    }
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._element.nativeElement.contains(next)) return;
    this.touch.emit();
  }

  protected closedLabel(
    option: AdresseSuggestionOption | AdresseSuggestionOption[] | null | undefined,
  ): string {
    const remembered = this._suggestionLabel();
    if (
      option &&
      !Array.isArray(option) &&
      option.label &&
      !this.isImportOption(option)
    ) {
      return this._showsRue() ? option.rue : option.label;
    }
    const current = this.value();
    if (current?.source === 'manuelle') {
      return current.valeur;
    }
    if (!current) {
      if (this._showsRue()) return this.appearance().fallback?.trim() ?? '';
      return this.importAdresse()?.trim() ?? '';
    }
    const adresse = this.currentAdresse();
    if (adresse && current.valeur === adresse.cleInteropBan) {
      return this._showsRue()
        ? AdressesUtils.formatRue(adresse)
        : AdressesUtils.formatAdresse(adresse);
    }
    return remembered ?? '';
  }

  private focusTrigger(): void {
    const trigger = this._element.nativeElement.querySelector('button');
    if (trigger instanceof HTMLElement) trigger.focus();
  }

  protected suggestionBadgeColor(type: AdresseSuggestionType): string {
    return type === 'rattachee_rnb'
      ? 'var(--signal-success-alpha-20)'
      : 'var(--signal-warning-75)';
  }
}
