import {
  AmbientLight,
  Camera,
  Scene,
  WebGLRenderer,
  DirectionalLight,
  Matrix4,
  Vector3,
  PlaneGeometry,
  Mesh,
  ShadowMaterial,
  PCFSoftShadowMap,
} from 'three';
import * as maplibregl from 'maplibre-gl';
import { ModelTransform, StylingOptions } from './types';

const SHADOW_MAP_SIZE = 2048;
const SHADOW_MIN_EXTENT_M = 200;
// Au-delà, la shadow map s'étire trop et les ombres deviennent crénelées.
const SHADOW_MAX_EXTENT_M = 1000;
const SHADOW_LIGHT_MARGIN_M = 200;

export class ExtrusionRenderer {
  public camera: Camera;
  public scene: Scene;
  public renderer!: WebGLRenderer;
  private modelTransform: ModelTransform;
  private currentProjectionMatrix: Matrix4 = new Matrix4();
  private currentViewMatrix: Matrix4 = new Matrix4();
  private shadowGroundPlane!: Mesh;
  private sunLight!: DirectionalLight;
  // Taille du tampon au dernier `setViewport`. -1 force un alignement au
  // premier rendu, même si le canvas était encore à 0 pendant `initialize`.
  private _bufferWidth = -1;
  private _bufferHeight = -1;
  // Direction du soleil, normalisée : la lumière est repositionnée au fil des
  // déplacements mais son orientation ne doit pas bouger.
  private readonly sunDirection = new Vector3();

  constructor() {
    this.camera = new Camera();
    this.scene = new Scene();
    this.modelTransform = {
      translateX: 0,
      translateY: 0,
      translateZ: 0,
      rotateX: 0,
      rotateY: 0,
      rotateZ: 0,
      scale: 1,
    };
  }

  public initialize(
    gl: WebGLRenderingContext | WebGL2RenderingContext,
    map: maplibregl.Map,
    options: StylingOptions,
  ): void {
    this.setModelOrigin(map.getCenter().toArray() as [number, number]);

    // Le contexte est celui de MapLibre : ses attributs (dont le MSAA) sont
    // figés à sa création, c'est donc `canvasContextAttributes.antialias` sur la
    // `Map` qui décide, pas une option passée ici.
    this.renderer = new WebGLRenderer({
      canvas: map.getCanvas(),
      context: gl,
    });
    // Pas de `setSize` ni de `setPixelRatio`. Les deux réécrivent `canvas.width`
    // et vident le tampon, dont MapLibre est propriétaire. Le pixel ratio interne
    // de Three reste donc 1 : le viewport se compte directement en pixels du
    // tampon, et `syncViewport` le remet à jour quand ce tampon change.
    this.renderer.autoClear = false;

    // Enable shadows
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;

    // Le plan récepteur avant la lumière : `updateShadowVolume` les déplace tous
    // les deux et doit les trouver construits.
    this.setupShadowGroundPlane();
    this.setupLighting(options);
    this.updateShadowVolume(new Vector3(0, 0, 0), SHADOW_MIN_EXTENT_M);
  }

  /**
   * Ancre la scène Three.js sur un point géographique : les meshes sont
   * construits en mètres relatifs à cette origine. À ne déplacer que tant que la
   * scène est vide, sinon les bâtiments déjà extrudés se retrouvent décalés.
   */
  public setModelOrigin(modelOrigin: [number, number]): void {
    const modelAltitude = 0;
    const modelRotate = [Math.PI / 2, 0, 0];

    const modelAsMercatorCoordinate = maplibregl.MercatorCoordinate.fromLngLat(
      modelOrigin,
      modelAltitude,
    );

    this.modelTransform = {
      translateX: modelAsMercatorCoordinate.x,
      translateY: modelAsMercatorCoordinate.y,
      translateZ: modelAsMercatorCoordinate.z,
      rotateX: modelRotate[0],
      rotateY: modelRotate[1],
      rotateZ: modelRotate[2],
      scale: modelAsMercatorCoordinate.meterInMercatorCoordinateUnits(),
    };
  }

  public getCurrentProjectionMatrix(): Matrix4 {
    return this.currentProjectionMatrix;
  }

  public getCurrentViewMatrix(): Matrix4 {
    return this.currentViewMatrix;
  }

  private setupLighting(options: StylingOptions): void {
    // Direction du soleil dans le repère de la scène : +X est l'est, +Y la
    // hauteur, +Z le sud (l'axe Z vient du Y Mercator, qui croît vers le sud).
    // L'azimut est un relèvement depuis le nord, dans le sens horaire : le nord
    // est donc en -Z.
    const horizontal = Math.cos(options.sunElevation);
    this.sunDirection
      .set(
        horizontal * Math.sin(options.sunAzimuth),
        Math.sin(options.sunElevation),
        -horizontal * Math.cos(options.sunAzimuth),
      )
      .normalize();

    // Main sun light that casts shadows
    const sunLight = new DirectionalLight(0xffffff, options.sunIntensity);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = SHADOW_MAP_SIZE;
    sunLight.shadow.mapSize.height = SHADOW_MAP_SIZE;
    sunLight.shadow.bias = -0.0005;

    this.sunLight = sunLight;
    this.scene.add(sunLight);
    // Sans cible dans la scène, sa matrice monde n'est jamais mise à jour et la
    // lumière continue de viser l'origine.
    this.scene.add(sunLight.target);

    // Fill light (no shadows)
    const fillLight = new DirectionalLight(0xffffff, options.fillLightIntensity);
    fillLight.position.set(-50, 50, 100);
    this.scene.add(fillLight);

    // Additional ambient-like light for better visibility
    const additionalFill = new DirectionalLight(0xffffff, 0.3);
    additionalFill.position.set(50, -50, 50);
    this.scene.add(additionalFill);

    // Ambient light to prevent fully black faces in shadow
    const ambientLight = new AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);
  }

  private setupShadowGroundPlane(): void {
    // Plan unitaire : sa taille suit la zone d'ombre via `scale` (cf.
    // `updateShadowVolume`), un plan figé ne recevrait d'ombre qu'en son centre.
    const groundGeometry = new PlaneGeometry(1, 1);
    const shadowMaterial = new ShadowMaterial({ opacity: 0.3 });

    this.shadowGroundPlane = new Mesh(groundGeometry, shadowMaterial);
    this.shadowGroundPlane.rotation.x = -Math.PI / 2;
    this.shadowGroundPlane.position.y = 0;
    this.shadowGroundPlane.receiveShadow = true;

    this.scene.add(this.shadowGroundPlane);
  }

  /**
   * Recentre le volume d'ombre sur la zone visible.
   *
   * La shadow camera d'une `DirectionalLight` est un frustum orthographique de
   * dimensions fixes : tout bâtiment qui en sort ne projette ni ne reçoit
   * d'ombre. Ancré une fois pour toutes sur l'origine du modèle, il ne couvrait
   * que les bâtiments du centre. On le recadre donc sur la vue courante, en
   * emmenant avec lui la lumière et le plan récepteur.
   *
   * @param center Centre de la vue, en coordonnées de scène.
   * @param extentMeters Demi-étendue à couvrir, en mètres.
   */
  public updateShadowVolume(center: Vector3, extentMeters: number): void {
    if (!this.sunLight) {
      return;
    }
    // Borné : la shadow map a une résolution fixe, l'étaler sans limite rendrait
    // les ombres illisibles au moindre dézoom.
    const extent = Math.min(
      Math.max(extentMeters, SHADOW_MIN_EXTENT_M),
      SHADOW_MAX_EXTENT_M,
    );
    const lightDistance = extent * 2 + SHADOW_LIGHT_MARGIN_M;

    this.sunLight.target.position.copy(center);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.position
      .copy(this.sunDirection)
      .multiplyScalar(lightDistance)
      .add(center);

    const shadowCamera = this.sunLight.shadow.camera;
    shadowCamera.left = -extent;
    shadowCamera.right = extent;
    shadowCamera.top = extent;
    shadowCamera.bottom = -extent;
    shadowCamera.near = 1;
    shadowCamera.far = lightDistance * 2;
    shadowCamera.updateProjectionMatrix();

    this.shadowGroundPlane.position.set(center.x, 0, center.z);
    this.shadowGroundPlane.scale.set(extent * 2, extent * 2, 1);
  }

  public dispose(): void {
    this.renderer?.dispose();
  }

  public render(
    _gl: WebGLRenderingContext | WebGL2RenderingContext,
    args: maplibregl.CustomRenderMethodInput,
  ): void {
    const rotationX = new Matrix4().makeRotationAxis(
      new Vector3(1, 0, 0),
      this.modelTransform.rotateX,
    );
    const rotationY = new Matrix4().makeRotationAxis(
      new Vector3(0, 1, 0),
      this.modelTransform.rotateY,
    );
    const rotationZ = new Matrix4().makeRotationAxis(
      new Vector3(0, 0, 1),
      this.modelTransform.rotateZ,
    );

    const m = new Matrix4().fromArray(args.defaultProjectionData.mainMatrix);
    const l = new Matrix4()
      .makeTranslation(
        this.modelTransform.translateX,
        this.modelTransform.translateY,
        this.modelTransform.translateZ,
      )
      .scale(
        new Vector3(
          this.modelTransform.scale,
          -this.modelTransform.scale,
          this.modelTransform.scale,
        ),
      )
      .multiply(rotationX)
      .multiply(rotationY)
      .multiply(rotationZ);

    this.camera.projectionMatrix = m.multiply(l);

    this.currentProjectionMatrix.copy(this.camera.projectionMatrix);
    this.currentViewMatrix.copy(l);

    // Avant `resetState` : il réinitialise le viewport GL sur la taille courante
    // du canvas, puis `render` réapplique le viewport mémorisé par Three. S'il
    // date encore de l'init, c'est lui qui gagne.
    this.syncViewport(_gl.canvas);
    this.renderer.resetState();
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Aligne le viewport Three.js sur le tampon courant.
   *
   * Le zoom du navigateur (Ctrl +/-) change `devicePixelRatio` et la taille CSS
   * du conteneur. MapLibre redimensionne alors le canvas, et la matrice de
   * projection qu'il fournit suit ce nouveau tampon. Three, de son côté,
   * réapplique à chaque frame le viewport capturé à l'initialisation. Dès que
   * les deux divergent, les bâtiments glissent par rapport aux parcelles — et
   * l'écart grandit à mesure qu'on s'éloigne du zoom 100 %.
   */
  private syncViewport(canvas: { width: number; height: number }): void {
    const { width, height } = canvas;
    if (width === this._bufferWidth && height === this._bufferHeight) {
      return;
    }
    this._bufferWidth = width;
    this._bufferHeight = height;
    this.renderer.setViewport(0, 0, width, height);
  }
}
