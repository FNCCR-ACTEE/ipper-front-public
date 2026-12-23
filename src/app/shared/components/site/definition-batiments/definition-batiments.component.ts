import { Component, computed, inject, input, model, output } from '@angular/core';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDropList,
  CdkDropListGroup,
} from '@angular/cdk/drag-drop';
import { FieldTree } from '@angular/forms/signals';
import { ButtonLinkComponent } from '@shared/components/buttons/button-link/button-link.component';
import { ButtonDirective } from '@shared/components/buttons/button/button.directive';
import { IconComponent } from '@shared/components/icons/icon/icon.component';
import { InfoboxComponent } from '@shared/components/infobox/infobox.component';
import { NotificationService } from '@shared/components/notification/notification.service';
import { TooltipDirective } from '@shared/directives/tooltip.directive';
import { Feature, MultiPolygon } from 'geojson';
import { injectModal } from '@shared/components/modal/modal.service';
import { injectRnbTutorial } from '@shared/modals/tutoriel-rnb/open-rnb-tutorial';
import {
  UpdateBatimentNameComponent,
  UpdateBatimentNameData,
} from '@shared/modals/update-batiment-name/update-batiment-name.component';
import {
  ConfirmDeleteBuildingComponent,
  ConfirmDeleteBuildingData,
} from '@shared/modals/confirm-delete-building/confirm-delete-building.component';
import { ConfirmResetRepartitionComponent } from '@shared/modals/confirm-reset-repartition/confirm-reset-repartition.component';
import { BatimentFormModel } from '@domains/batiment/batiment.model';
import { BatimentFormUtils } from '@domains/batiment/batiment-form.utils';
import { LayerKey, RNBFeatureProperties } from '@domains/sites/site-creation.models';

@Component({
  selector: 'ipper-definition-batiments',
  imports: [
    IconComponent,
    ButtonLinkComponent,
    CdkDrag,
    CdkDropList,
    CdkDropListGroup,
    ButtonDirective,
    TooltipDirective,
    InfoboxComponent,
  ],
  templateUrl: './definition-batiments.component.html',
  styleUrl: './definition-batiments.component.less',
})
export class DefinitionBatimentsComponent {
  public readonly batimentsField = input.required<FieldTree<BatimentFormModel[]>>();
  public readonly rnbFeatures =
    input.required<Feature<MultiPolygon, RNBFeatureProperties>[]>();
  public readonly buildingColors = input<Map<string, string>>(new Map());

  public readonly newBatimentIds = input<Set<string>>(new Set());
  public readonly modifiedBatimentIds = input<Set<string>>(new Set());
  public readonly batimentIdsWithPdl = input<Set<string>>(new Set());

  public readonly hoveredRnb = model<string | null>(null);
  public readonly selectedRnb = model<string | null>(null);
  public readonly selectedBatiment = model<LayerKey | null>(null);

  public readonly repartitionReset = output<void>();

  private readonly _modal = injectModal();
  private readonly _notification = inject(NotificationService);
  private readonly _openTutorial = injectRnbTutorial();

  protected readonly batiments = computed(() => this.batimentsField()().value());
  protected readonly rnbFeatureList = computed(() =>
    BatimentFormUtils.toRnbFeatureList(this.batiments(), this.rnbFeatures()),
  );
  protected readonly dissociatedRnbList = computed(
    () => this.rnbFeatureList().get('dissociated') || [],
  );
  protected readonly rnbBuildingList = computed(() =>
    Array.from(this.rnbFeatureList().entries())
      .filter(([key]) => key !== 'dissociated')
      .map(([id, features]) => ({ id, features })),
  );

  constructor() {
    this._openTutorial();
  }

  protected getBatimentName(batimentId: string): string {
    return this.batiments().find((b) => b.id === batimentId)?.nom ?? '';
  }

  addHoveredBuilding(rnbId: string): void {
    this.hoveredRnb.set(rnbId);
  }

  resetHoveredBuilding(): void {
    this.hoveredRnb.set(null);
  }

  toggleRnbSelection(rnbId: string): void {
    if (this.selectedRnb() === rnbId) {
      this.selectedRnb.set(null);
      return;
    }
    const owner = Array.from(this.rnbFeatureList()).find(([, features]) =>
      features.some((f) => f.properties.id === rnbId),
    );
    if (owner) this.selectedBatiment.set(owner[0]);
    this.selectedRnb.set(rnbId);
  }

  onEditBatimentClick(batimentId: string): void {
    const batiment = this.batiments().find((b) => b.id === batimentId);
    if (!batiment) return;
    this._modal
      .open<string, UpdateBatimentNameData>({
        type: 'open',
        component: UpdateBatimentNameComponent,
        title: 'Modifier le nom du bâtiment',
        size: 'small',
        data: {
          currentName: batiment.nom,
          existingNames: this.batiments()
            .filter((b) => b.id !== batimentId)
            .map((b) => b.nom),
        },
      })
      .then((nom) => {
        if (nom) {
          this.updateBatiments((b) =>
            BatimentFormUtils.renameBatiment(b, batimentId, nom),
          );
        }
      });
  }

  onDeleteBuildingClick(batimentId: string): void {
    const batiment = this.batiments().find((b) => b.id === batimentId);
    if (!batiment) return;
    this._modal
      .open<boolean, ConfirmDeleteBuildingData>({
        type: 'open',
        component: ConfirmDeleteBuildingComponent,
        title: 'Supprimer le bâtiment?',
        size: 'small',
        data: {
          buildingName: batiment.nom,
          hasPdl: this.batimentIdsWithPdl().has(batimentId),
        },
      })
      .then((isConfirmed) => {
        if (!isConfirmed) return;
        this._notification.success({
          description: `Le bâtiment "${batiment.nom}" a bien été supprimé.`,
        });
        this.updateBatiments((b) => BatimentFormUtils.deleteBatiment(b, batimentId));
      });
  }

  addBuilding(): void {
    this.updateBatiments((b) => BatimentFormUtils.addBatiment(b));
  }

  resetForm(): void {
    this._modal
      .open<boolean>({
        type: 'open',
        component: ConfirmResetRepartitionComponent,
        title: 'Réinitialiser la répartition?',
        size: 'small',
      })
      .then((isConfirmed) => {
        if (isConfirmed) this.repartitionReset.emit();
      });
  }

  dropRnb(
    event: CdkDragDrop<{
      building: Feature<MultiPolygon, RNBFeatureProperties>[];
      key: string;
    }>,
  ): void {
    const rnbFeature = event.previousContainer.data.building[event.previousIndex];
    this.moveRnbTo(rnbFeature.properties.id, event.container.data.key);
  }

  private moveRnbTo(rnbId: string, layerKey: LayerKey): void {
    this.updateBatiments((b) => BatimentFormUtils.moveRnb(b, rnbId, layerKey));
  }

  private updateBatiments(
    operation: (batiments: BatimentFormModel[]) => BatimentFormModel[],
  ): void {
    const field = this.batimentsField()();
    field.value.update(operation);
    field.markAsDirty();
  }
}
