import {
  MeshLambertMaterial,
  MeshBasicMaterial,
  Mesh,
  Material,
  Group,
  Color,
} from 'three';
import { ExtrusionLayerOptions } from './types';

type MaterialsOptions = Pick<
  ExtrusionLayerOptions,
  | 'hoverColor'
  | 'hoverOpacity'
  | 'selectedColor'
  | 'selectedOpacity'
  | 'wireframeColor'
  | 'wireframeOpacity'
  | 'wireFrameHoverColor'
  | 'wireFrameHoverOpacity'
  | 'wireFrameSelectedColor'
  | 'wireFrameSelectedOpacity'
>;

export class Materials {
  public hoverMaterial: MeshLambertMaterial;
  public selectedMaterial: MeshLambertMaterial;
  public wireframeMaterial: MeshBasicMaterial;
  public wireframeHoverMaterial: MeshBasicMaterial;
  public wireframeSelectedMaterial: MeshBasicMaterial;

  constructor({
    hoverColor,
    hoverOpacity,
    selectedColor,
    selectedOpacity,
    wireframeColor,
    wireframeOpacity,
    wireFrameHoverColor,
    wireFrameHoverOpacity,
    wireFrameSelectedColor,
    wireFrameSelectedOpacity,
  }: MaterialsOptions) {
    this.hoverMaterial = new MeshLambertMaterial({
      color: new Color(hoverColor),
      transparent: true,
      side: 2,
      opacity: hoverOpacity,
    });

    this.selectedMaterial = new MeshLambertMaterial({
      color: new Color(selectedColor),
      transparent: true,
      side: 2,
      opacity: selectedOpacity,
    });

    this.wireframeMaterial = new MeshBasicMaterial({
      color: new Color(wireframeColor),
      transparent: true,
      opacity: wireframeOpacity,
    });

    this.wireframeHoverMaterial = new MeshBasicMaterial({
      color: new Color(wireFrameHoverColor),
      transparent: true,
      opacity: wireFrameHoverOpacity,
    });

    this.wireframeSelectedMaterial = new MeshBasicMaterial({
      color: new Color(wireFrameSelectedColor),
      transparent: false,
      opacity: wireFrameSelectedOpacity,
    });
  }

  public applyHoverMaterial(
    buildingGroup: Group,
    originalMaterials: Map<Mesh, Material | Material[]>,
  ): void {
    // Apply hover material to main mesh (first child)
    const mainMesh = buildingGroup.children[0] as Mesh;
    if (!originalMaterials.has(mainMesh)) {
      originalMaterials.set(mainMesh, mainMesh.material);
    }
    mainMesh.material = this.hoverMaterial;

    // Apply hover material to wireframe cylinders
    this.applyWireframeMaterial(buildingGroup, this.wireframeHoverMaterial);
  }

  public applySelectedMaterial(
    buildingGroup: Group,
    originalMaterials: Map<Mesh, Material | Material[]>,
  ): void {
    // Apply selected material to main mesh (first child)
    const mainMesh = buildingGroup.children[0] as Mesh;
    if (!originalMaterials.has(mainMesh)) {
      originalMaterials.set(mainMesh, mainMesh.material);
    }
    mainMesh.material = this.selectedMaterial;

    // Apply selected material to wireframe cylinders
    this.applyWireframeMaterial(buildingGroup, this.wireframeSelectedMaterial);
  }

  public restoreOriginalMaterial(
    buildingGroup: Group,
    originalMaterials: Map<Mesh, Material | Material[]>,
  ): void {
    // Restore original material to main mesh (first child)
    const mainMesh = buildingGroup.children[0] as Mesh;
    const originalMaterial = originalMaterials.get(mainMesh);
    if (originalMaterial) {
      mainMesh.material = originalMaterial;
    }

    // Restore original material to wireframe cylinders
    this.applyWireframeMaterial(buildingGroup, this.wireframeMaterial);
  }

  private applyWireframeMaterial(
    buildingGroup: Group,
    material: MeshBasicMaterial,
  ): void {
    // Apply material to all wireframe cylinders (skip first child which is the main mesh)
    for (let i = 1; i < buildingGroup.children.length; i++) {
      const child = buildingGroup.children[i];
      if (child instanceof Mesh && child.userData['isWireframe']) {
        child.material = material;
      }
    }
  }
}
