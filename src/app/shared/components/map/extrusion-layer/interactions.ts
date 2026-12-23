import {
  Raycaster,
  Vector2,
  Vector4,
  Vector3,
  Matrix4,
  Group,
  Scene,
  Object3D,
} from 'three';
import * as maplibregl from 'maplibre-gl';
import { RaycastingVectors } from './types';
import { Selection } from './selection';

export class InteractionHandler {
  private raycaster: Raycaster;
  private mouse: Vector2; // initialized out-of-bounds to avoid false hover on first render
  private raycastingVectors: RaycastingVectors;
  private map: maplibregl.Map;
  private scene: Scene;
  private selection: Selection;
  private _isCursorOverBuilding = false;
  private _onMouseMoveBound = (e: MouseEvent) => this.onMouseMove(e);
  private _onClickBound = (e: MouseEvent) => this.onClick(e);
  private _onMapMouseMoveBound = () => {
    this._isCursorOverBuilding = true;
  };
  private _onMapMouseLeaveBound = () => {
    this._isCursorOverBuilding = false;
  };

  private interactive: boolean;
  private hitLayerId: string | null;
  private onBatimentClick: (id: string) => void;

  constructor(
    map: maplibregl.Map,
    scene: Scene,
    selection: Selection,
    interactive = true,
    onBatimentClick: (id: string) => void = () => {
      // default no-op, overridden
    },
    hitLayerId: string | null = null,
  ) {
    this.map = map;
    this.scene = scene;
    this.selection = selection;
    this.interactive = interactive;
    this.hitLayerId = hitLayerId;
    this.onBatimentClick = onBatimentClick;
    this.raycaster = new Raycaster();
    this.mouse = new Vector2(-9999, -9999);
    this.raycastingVectors = {
      rOrigin: new Vector3(),
      rDirection: new Vector3(),
      nearPoint: new Vector4(),
      farPoint: new Vector4(),
    };
    if (this.interactive) {
      this.setupEventListeners();
    }
  }

  public getSelectionManager(): Selection {
    return this.selection;
  }

  private setupEventListeners(): void {
    const canvas = this.map.getCanvas();
    canvas.addEventListener('mousemove', this._onMouseMoveBound, false);
    canvas.addEventListener('click', this._onClickBound, false);
    // Optimisation : la couche 2D superposée dit si le curseur peut toucher un
    // bâtiment, ce qui évite un repaint par mousemove. Sans elle, le survol doit
    // repeindre à chaque mouvement pour que le raycast puisse s'exécuter.
    if (this.hitLayerId) {
      this.map.on('mousemove', this.hitLayerId, this._onMapMouseMoveBound);
      this.map.on('mouseleave', this.hitLayerId, this._onMapMouseLeaveBound);
    }
  }

  public destroy(): void {
    const canvas = this.map.getCanvas();
    canvas.removeEventListener('mousemove', this._onMouseMoveBound);
    canvas.removeEventListener('click', this._onClickBound);
    if (this.hitLayerId) {
      this.map.off('mousemove', this.hitLayerId, this._onMapMouseMoveBound);
      this.map.off('mouseleave', this.hitLayerId, this._onMapMouseLeaveBound);
    }
  }

  private updateMouse(event: MouseEvent): void {
    const canvas = this.map.getCanvas();
    const rect = canvas.getBoundingClientRect();

    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onMouseMove(event: MouseEvent): void {
    this.updateMouse(event);
    if (
      !this.hitLayerId ||
      this._isCursorOverBuilding ||
      this.selection.getHoveredBuildingId() !== null
    ) {
      this.map.triggerRepaint();
    }
  }

  private onClick(event: MouseEvent): void {
    this.updateMouse(event);
    this.handleSelect();
  }

  public checkHover(): void {
    this.handleHover();
  }

  private handleHover(): void {
    this.updateRaycaster();
    const intersects = this.raycaster.intersectObjects(this.getBuildingGroups(), true);
    const group = intersects.length ? this.findParentGroup(intersects[0].object) : null;
    const buildingId = (group?.userData['buildingId'] as string | undefined) ?? null;

    // `Selection` porte à la fois le survol et la sélection : elle seule sait
    // quel matériau correspond à l'état résultant, et ne repeint qu'au changement.
    this.selection.setHovered(buildingId);
    this.map.getCanvas().style.cursor = buildingId ? 'pointer' : '';
  }

  private handleSelect(): void {
    this.updateRaycaster();
    const buildingGroups = this.getBuildingGroups();
    const intersects = this.raycaster.intersectObjects(buildingGroups, true);

    if (intersects.length > 0) {
      const intersectedObject = intersects[0].object;
      const clickedGroup = this.findParentGroup(intersectedObject);

      if (clickedGroup) {
        const buildingId = clickedGroup.userData['buildingId'];
        if (buildingId) {
          this.onBatimentClick(buildingId);
        }
      }
    }
  }
  private getBuildingGroups(): Group[] {
    return this.scene.children.filter(
      (obj) => obj instanceof Group && obj.userData['buildingId'] !== undefined,
    ) as Group[];
  }

  private findParentGroup(object: Object3D): Group | null {
    let current = object;
    while (current) {
      if (current instanceof Group && current.userData['buildingId'] !== undefined) {
        return current;
      }
      current = current.parent!;
    }
    return null;
  }

  public updateRaycaster(): void {
    this.raycastingVectors.nearPoint.set(this.mouse.x, this.mouse.y, -1, 1);
    this.raycastingVectors.farPoint.set(this.mouse.x, this.mouse.y, 1, 1);
  }

  public updateRaycasterFromMapLibre(currentProjectionMatrix: Matrix4): void {
    this.updateRaycaster();

    const inverseProjectionMatrix = new Matrix4().copy(currentProjectionMatrix).invert();

    this.raycastingVectors.nearPoint.applyMatrix4(inverseProjectionMatrix);
    this.raycastingVectors.farPoint.applyMatrix4(inverseProjectionMatrix);

    this.raycastingVectors.nearPoint.divideScalar(this.raycastingVectors.nearPoint.w);
    this.raycastingVectors.farPoint.divideScalar(this.raycastingVectors.farPoint.w);

    this.raycastingVectors.rOrigin.set(
      this.raycastingVectors.nearPoint.x,
      this.raycastingVectors.nearPoint.y,
      this.raycastingVectors.nearPoint.z,
    );
    this.raycastingVectors.rDirection
      .set(
        this.raycastingVectors.farPoint.x,
        this.raycastingVectors.farPoint.y,
        this.raycastingVectors.farPoint.z,
      )
      .sub(this.raycastingVectors.rOrigin)
      .normalize();

    this.raycaster.set(this.raycastingVectors.rOrigin, this.raycastingVectors.rDirection);
  }
}
