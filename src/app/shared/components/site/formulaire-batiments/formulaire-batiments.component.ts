import { afterNextRender, Component, computed, input, model } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { BadgeComponent } from '@shared/components/badge/badge.component';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { BatimentFormModel } from '@domains/batiment/batiment.model';
import { AdresseSuggestionOption } from '@domains/adresses/adresses.models';
import { LayerKey } from '@domains/sites/site-creation.models';
import { BatimentFormComponent } from '../batiment-form/batiment-form.component';

@Component({
  selector: 'ipper-formulaire-batiments',
  imports: [BatimentFormComponent, BadgeComponent, IconComponent, InfoboxComponent],
  templateUrl: './formulaire-batiments.component.html',
  styleUrl: './formulaire-batiments.component.less',
})
export class FormulaireBatimentsComponent {
  public readonly batimentsField = input.required<FieldTree<BatimentFormModel[]>>();
  public readonly buildingColors = input<Map<string, string>>(new Map());
  public readonly adresseOptions = input<AdresseSuggestionOption[]>([]);
  public readonly adresseSuggestionsEmpty = input(false);
  public readonly importAdresse = input<string | null>(null);
  public readonly newBatimentIds = input<Set<string>>(new Set());
  public readonly modifiedBatimentIds = input<Set<string>>(new Set());

  public readonly selectedBatiment = model<LayerKey | null>(null);

  public readonly batimentList = computed(() => this.batimentsField()().value());
  public readonly selectedBuildingIndex = computed(() => {
    const selectedId = this.selectedBatiment();
    const index = this.batimentList().findIndex((b) => b.id === selectedId);
    return index === -1 ? null : index;
  });

  public readonly selectedForm = computed(() => {
    const index = this.selectedBuildingIndex();
    return index === null ? null : this.batimentsField()[index];
  });

  constructor() {
    afterNextRender({
      earlyRead: () => {
        const firstBatiment = this.batimentList()[0];
        if (firstBatiment) {
          this.selectedBatiment.set(firstBatiment.id);
        }
      },
    });
  }

  public selectBuilding(batimentId: string): void {
    this.selectedBatiment.set(batimentId);
  }
}
