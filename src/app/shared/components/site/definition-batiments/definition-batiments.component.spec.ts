import type { MockedObject } from 'vitest';
import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import { Feature, MultiPolygon } from 'geojson';
import { NotificationService } from '@shared/components/notification/notification.service';
import { ModalService } from '@shared/components/modal/modal.service';
import { TutorielRnbComponent } from '@shared/modals/tutoriel-rnb/tutoriel-rnb.component';
import { ConfirmDeleteBuildingComponent } from '@shared/modals/confirm-delete-building/confirm-delete-building.component';
import { ConfirmResetRepartitionComponent } from '@shared/modals/confirm-reset-repartition/confirm-reset-repartition.component';
import { UpdateBatimentNameComponent } from '@shared/modals/update-batiment-name/update-batiment-name.component';
import { BatimentFormModel } from '@domains/batiment/batiment.model';
import { INITIAL_BATIMENT_MODEL } from '@domains/batiment/batiment.schema';
import { RNBFeatureProperties } from '@domains/sites/site-creation.models';
import { DefinitionBatimentsComponent } from './definition-batiments.component';

function rnbFeature(id: string): Feature<MultiPolygon, RNBFeatureProperties> {
  return {
    type: 'Feature',
    geometry: { type: 'MultiPolygon', coordinates: [] },
    properties: { id, parcelleId: 'parcelle-1' },
  };
}

describe('DefinitionBatimentsComponent', () => {
  let component: DefinitionBatimentsComponent;
  let fixture: ComponentFixture<DefinitionBatimentsComponent>;
  let modalService: MockedObject<ModalService>;
  let notificationService: MockedObject<NotificationService>;

  let batiments: WritableSignal<BatimentFormModel[]>;
  let batimentsField: FieldTree<BatimentFormModel[]>;

  const rnbFeatures = [rnbFeature('rnb-1'), rnbFeature('rnb-2'), rnbFeature('rnb-3')];

  function batiment(id: string, nom: string, rnbs: string[]): BatimentFormModel {
    return { ...INITIAL_BATIMENT_MODEL, id, nom, rnbs };
  }

  function create(): void {
    batiments = signal([
      batiment('bat-1', 'Bâtiment 1', ['rnb-1']),
      batiment('bat-2', 'Bâtiment 2', ['rnb-2']),
    ]);
    batimentsField = TestBed.runInInjectionContext(() => form(batiments));
    fixture = TestBed.createComponent(DefinitionBatimentsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('batimentsField', batimentsField);
    fixture.componentRef.setInput('rnbFeatures', rnbFeatures);
    fixture.detectChanges();
  }

  function rnbsOf(batimentId: string): string[] | undefined {
    return batiments().find((b) => b.id === batimentId)?.rnbs;
  }

  beforeEach(() => {
    window.localStorage.setItem('tuto-rnb', 'true');
    TestBed.configureTestingModule({
      imports: [DefinitionBatimentsComponent],
      providers: [
        {
          provide: ModalService,
          useValue: { open: vi.fn().mockResolvedValue(undefined) },
        },
        { provide: NotificationService, useValue: { success: vi.fn() } },
      ],
    });
    modalService = TestBed.inject(ModalService) as MockedObject<ModalService>;
    notificationService = TestBed.inject(
      NotificationService,
    ) as MockedObject<NotificationService>;
  });

  afterEach(() => {
    window.localStorage.removeItem('tuto-rnb');
  });

  it('should create', () => {
    create();
    expect(component).toBeTruthy();
  });

  describe('tutorial', () => {
    it('should open the tutorial when it has never been seen', () => {
      window.localStorage.removeItem('tuto-rnb');

      create();

      expect(modalService.open).toHaveBeenCalledWith(
        expect.objectContaining({ component: TutorielRnbComponent, size: 'large' }),
      );
    });

    it('should not open the tutorial when it has already been seen', () => {
      create();

      expect(modalService.open).not.toHaveBeenCalled();
    });
  });

  describe('lists', () => {
    it('should split dissociated RNB from batiments', () => {
      create();

      expect(component['dissociatedRnbList']().map((f) => f.properties.id)).toEqual([
        'rnb-3',
      ]);
      expect(component['rnbBuildingList']().map((b) => b.id)).toEqual(['bat-1', 'bat-2']);
    });
  });

  describe('hover', () => {
    it('should set and reset the hovered RNB', () => {
      create();

      component.addHoveredBuilding('rnb-1');
      expect(component.hoveredRnb()).toBe('rnb-1');

      component.resetHoveredBuilding();
      expect(component.hoveredRnb()).toBeNull();
    });
  });

  describe('toggleRnbSelection()', () => {
    beforeEach(() => create());

    it('should select the RNB and its batiment', () => {
      component.toggleRnbSelection('rnb-2');

      expect(component.selectedRnb()).toBe('rnb-2');
      expect(component.selectedBatiment()).toBe('bat-2');
    });

    it('should select the dissociated layer for a dissociated RNB', () => {
      component.toggleRnbSelection('rnb-3');

      expect(component.selectedBatiment()).toBe('dissociated');
    });

    it('should deselect the RNB when it is already selected', () => {
      component.toggleRnbSelection('rnb-1');
      component.toggleRnbSelection('rnb-1');

      expect(component.selectedRnb()).toBeNull();
    });
  });

  describe('moving RNB', () => {
    beforeEach(() => create());

    function drop(rnbId: string, from: string, to: string): void {
      component.dropRnb({
        previousIndex: 0,
        previousContainer: { data: { building: [rnbFeature(rnbId)], key: from } },
        container: { data: { building: [], key: to } },
      } as unknown as Parameters<DefinitionBatimentsComponent['dropRnb']>[0]);
    }

    it('should dissociate an RNB dropped in the dissociated list', () => {
      drop('rnb-1', 'bat-1', 'dissociated');

      expect(rnbsOf('bat-1')).toEqual([]);
      expect(component['dissociatedRnbList']().map((f) => f.properties.id)).toEqual([
        'rnb-1',
        'rnb-3',
      ]);
    });

    it('should move an RNB dropped on another batiment', () => {
      drop('rnb-1', 'bat-1', 'bat-2');

      expect(rnbsOf('bat-1')).toEqual([]);
      expect(rnbsOf('bat-2')).toEqual(['rnb-2', 'rnb-1']);
    });

    it('should mark the batiments field as dirty', () => {
      drop('rnb-3', 'dissociated', 'bat-1');

      expect(batimentsField().dirty()).toBe(true);
    });
  });

  describe('addBuilding()', () => {
    it('should add an empty batiment with the next name', () => {
      create();

      component.addBuilding();

      expect(batiments().map((b) => b.nom)).toEqual([
        'Bâtiment 1',
        'Bâtiment 2',
        'Bâtiment 3',
      ]);
      expect(batiments()[2].rnbs).toEqual([]);
    });
  });

  describe('onEditBatimentClick()', () => {
    beforeEach(() => create());

    it('should open the rename modal with the other batiment names', () => {
      component.onEditBatimentClick('bat-1');

      expect(modalService.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: UpdateBatimentNameComponent,
          data: { currentName: 'Bâtiment 1', existingNames: ['Bâtiment 2'] },
        }),
      );
    });

    it('should rename the batiment in the form', async () => {
      modalService.open.mockResolvedValue('Mairie');

      component.onEditBatimentClick('bat-1');

      await vi.waitFor(() => expect(batiments()[0].nom).toBe('Mairie'));
    });

    it('should keep the name when the modal is dismissed', async () => {
      component.onEditBatimentClick('bat-1');
      await Promise.resolve();

      expect(batiments()[0].nom).toBe('Bâtiment 1');
    });
  });

  describe('onDeleteBuildingClick()', () => {
    beforeEach(() => create());

    it('should delete the batiment, dissociate its RNB and notify once confirmed', async () => {
      modalService.open.mockResolvedValue(true);

      component.onDeleteBuildingClick('bat-1');
      await vi.waitFor(() => expect(notificationService.success).toHaveBeenCalled());

      expect(modalService.open).toHaveBeenCalledWith(
        expect.objectContaining({
          component: ConfirmDeleteBuildingComponent,
          data: { buildingName: 'Bâtiment 1', hasPdl: false },
        }),
      );
      expect(batiments().map((b) => b.id)).toEqual(['bat-2']);
      expect(component['dissociatedRnbList']().map((f) => f.properties.id)).toEqual([
        'rnb-1',
        'rnb-3',
      ]);
    });

    it('should keep the batiment when the deletion is not confirmed', async () => {
      modalService.open.mockResolvedValue(false);

      component.onDeleteBuildingClick('bat-1');
      await Promise.resolve();

      expect(batiments().length).toBe(2);
      expect(notificationService.success).not.toHaveBeenCalled();
    });
  });

  describe('resetForm()', () => {
    beforeEach(() => create());

    it('should emit repartitionReset once confirmed', async () => {
      modalService.open.mockResolvedValue(true);
      const reset = vi.fn();
      component.repartitionReset.subscribe(reset);

      component.resetForm();
      await vi.waitFor(() => expect(reset).toHaveBeenCalled());

      expect(modalService.open).toHaveBeenCalledWith(
        expect.objectContaining({ component: ConfirmResetRepartitionComponent }),
      );
    });

    it('should not emit when the reset is not confirmed', async () => {
      modalService.open.mockResolvedValue(false);
      const reset = vi.fn();
      component.repartitionReset.subscribe(reset);

      component.resetForm();
      await Promise.resolve();

      expect(reset).not.toHaveBeenCalled();
    });
  });
});
