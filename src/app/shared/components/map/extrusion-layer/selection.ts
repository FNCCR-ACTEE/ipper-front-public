import { Group, Mesh, Material, Scene } from 'three';
import { MultiPolygon, Polygon } from 'geojson';
import { booleanPointInPolygon, pointOnFeature } from '@turf/turf';
import { Materials } from './materials';
import { BuildingFeature } from './types';

export class Selection {
  private selectedBuildingIds = new Set<string>();
  private materials: Materials;
  private scene: Scene;
  private map: maplibregl.Map;
  private originalMaterials = new Map<Mesh, Material | Material[]>();
  private selectionArea: Polygon | MultiPolygon | null = null;
  private hoveredBuildingId: string | null = null;
  private hoverArea: Polygon | MultiPolygon | null = null;
  private hoverAreaBuildingIds = new Set<string>();

  constructor(materials: Materials, scene: Scene, map: maplibregl.Map) {
    this.materials = materials;
    this.scene = scene;
    this.map = map;
  }

  private findGroup(buildingId: string) {
    return this.scene.children.find(
      (child) => child.userData['buildingId'] === buildingId,
    ) as Group | undefined;
  }

  /**
   * Applique à un bâtiment le matériau qui correspond à son état.
   *
   * La sélection l'emporte : un bâtiment sélectionné ne réagit plus au survol.
   * Sélection et survol partagent en revanche le même cache de matériaux
   * d'origine — les gérer séparément revenait à ce que le second à mémoriser
   * l'« original » enregistre le matériau posé par le premier, puis le restaure
   * en le relâchant, laissant un bâtiment en survol après désélection.
   */
  private applyState(group: Group): void {
    const buildingId = group.userData['buildingId'] as string;
    if (this.selectedBuildingIds.has(buildingId)) {
      this.materials.applySelectedMaterial(group, this.originalMaterials);
      return;
    }
    // Deux sources de survol : le curseur sur le bâtiment lui-même, ou le survol
    // du site auquel il appartient.
    if (
      this.hoveredBuildingId === buildingId ||
      this.hoverAreaBuildingIds.has(buildingId)
    ) {
      this.materials.applyHoverMaterial(group, this.originalMaterials);
      return;
    }
    this.materials.restoreOriginalMaterial(group, this.originalMaterials);
  }

  private refresh(buildingId: string): void {
    const group = this.findGroup(buildingId);
    if (group) {
      this.applyState(group);
    }
  }

  /** Désigne le bâtiment sous le curseur. `null` quand il n'y en a aucun. */
  public setHovered(buildingId: string | null): void {
    if (this.hoveredBuildingId === buildingId) {
      return;
    }
    const previous = this.hoveredBuildingId;
    this.hoveredBuildingId = buildingId;
    if (previous) {
      this.refresh(previous);
    }
    if (buildingId) {
      this.refresh(buildingId);
    }
    this.map.triggerRepaint();
  }

  public getHoveredBuildingId(): string | null {
    return this.hoveredBuildingId;
  }

  public selectBuilding(buildingId: string): boolean {
    const group = this.findGroup(buildingId);
    if (!group) {
      console.warn(`Building with ID ${buildingId} not found`);
      return false;
    }

    if (this.selectedBuildingIds.has(buildingId)) {
      return true;
    }

    this.selectedBuildingIds.add(buildingId);
    this.applyState(group);
    this.map.triggerRepaint();

    return true;
  }

  public unselectBuilding(buildingId: string): boolean {
    const group = this.findGroup(buildingId);
    if (!group) {
      console.warn(`Building with ID ${buildingId} not found`);
      return false;
    }

    if (!this.selectedBuildingIds.has(buildingId)) {
      return true;
    }

    this.selectedBuildingIds.delete(buildingId);
    this.applyState(group);
    this.map.triggerRepaint();
    return true;
  }

  public toggleSelection(buildingId: string): boolean {
    if (this.isSelected(buildingId)) {
      return this.unselectBuilding(buildingId);
    } else {
      return this.selectBuilding(buildingId);
    }
  }

  public isSelected(buildingId: string): boolean {
    return this.selectedBuildingIds.has(buildingId);
  }

  public getSelectedBuildingIds(): string[] {
    return Array.from(this.selectedBuildingIds);
  }

  public setSelection(newIds: string[]): void {
    const newSet = new Set(newIds);
    const toUnselect = [...this.selectedBuildingIds].filter((id) => !newSet.has(id));
    const toSelect = newIds.filter((id) => !this.selectedBuildingIds.has(id));

    if (toUnselect.length === 0 && toSelect.length === 0) return;

    for (const id of toUnselect) {
      this.selectedBuildingIds.delete(id);
      this.refresh(id);
    }

    for (const id of toSelect) {
      const group = this.findGroup(id);
      if (group) {
        this.selectedBuildingIds.add(id);
        this.applyState(group);
      }
    }

    this.map.triggerRepaint();
  }

  /**
   * Sélectionne les bâtiments compris dans une emprise (celle d'un site), et
   * eux seuls. `null` vide la sélection.
   *
   * L'emprise est mémorisée : les bâtiments arrivent au fil des tuiles, ceux
   * qui sont extrudés après coup doivent être sélectionnés à leur tour
   * (cf. `applySelectionArea`).
   */
  public setSelectionArea(area: Polygon | MultiPolygon | null): void {
    this.selectionArea = area;
    if (!area) {
      this.clearSelection();
      return;
    }
    this.applySelectionArea();
  }

  /** Rejoue la sélection par emprise sur l'état courant de la scène. */
  public applySelectionArea(): void {
    if (!this.selectionArea) {
      return;
    }
    this.setSelection(this.buildingIdsIn(this.selectionArea));
  }

  /** Identifiants des bâtiments de la scène compris dans une emprise. */
  private buildingIdsIn(area: Polygon | MultiPolygon): string[] {
    const ids: string[] = [];
    for (const child of this.scene.children) {
      const buildingId = child.userData['buildingId'] as string | undefined;
      const feature = child.userData['feature'] as BuildingFeature | undefined;
      if (buildingId === undefined || !feature) {
        continue;
      }
      // `pointOnFeature` plutôt que le centroïde : sur une emprise en L ou en U,
      // le centroïde tombe hors du bâtiment.
      if (booleanPointInPolygon(pointOnFeature(feature), area)) {
        ids.push(buildingId);
      }
    }
    return ids;
  }

  /**
   * Met en survol les bâtiments compris dans une emprise — celle du site sous le
   * curseur — en plus de celui éventuellement survolé directement. `null` relâche.
   *
   * L'emprise est mémorisée comme celle de la sélection : les bâtiments arrivent
   * au fil des tuiles, ceux extrudés après coup doivent rejoindre le survol
   * (cf. `applyHoverArea`).
   */
  public setHoverArea(area: Polygon | MultiPolygon | null): void {
    this.hoverArea = area;
    this.applyHoverArea();
  }

  /** Rejoue le survol par emprise sur l'état courant de la scène. */
  public applyHoverArea(): void {
    const next = new Set(this.hoverArea ? this.buildingIdsIn(this.hoverArea) : []);
    const changed = [
      ...[...this.hoverAreaBuildingIds].filter((id) => !next.has(id)),
      ...[...next].filter((id) => !this.hoverAreaBuildingIds.has(id)),
    ];
    if (changed.length === 0) {
      return;
    }
    this.hoverAreaBuildingIds = next;
    changed.forEach((id) => this.refresh(id));
    this.map.triggerRepaint();
  }

  public clearSelection(): void {
    if (this.selectedBuildingIds.size === 0) {
      return;
    }
    const selectedIds = Array.from(this.selectedBuildingIds);
    this.selectedBuildingIds.clear();
    selectedIds.forEach((id) => this.refresh(id));
    this.map.triggerRepaint();
  }

  public selectMultiple(buildingIds: string[]): {
    success: string[];
    failed: string[];
  } {
    const success: string[] = [];
    const failed: string[] = [];

    buildingIds.forEach((id) => {
      if (this.selectBuilding(id)) {
        success.push(id);
      } else {
        failed.push(id);
      }
    });

    return { success, failed };
  }

  public unselectMultiple(buildingIds: string[]): {
    success: string[];
    failed: string[];
  } {
    const success: string[] = [];
    const failed: string[] = [];

    buildingIds.forEach((id) => {
      if (this.unselectBuilding(id)) {
        success.push(id);
      } else {
        failed.push(id);
      }
    });

    return { success, failed };
  }

  public getBuildingGroup(buildingId: string): Group | undefined {
    return this.findGroup(buildingId);
  }

  public getSelection(): string[] {
    return Array.from(this.selectedBuildingIds);
  }

  public getSelectionCount(): number {
    return this.selectedBuildingIds.size;
  }

  public hasSelections(): boolean {
    return this.selectedBuildingIds.size > 0;
  }

  public getOriginalMaterials(): Map<Mesh, Material | Material[]> {
    return this.originalMaterials;
  }
}
