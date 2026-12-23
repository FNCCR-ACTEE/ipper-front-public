import type { MockedObject } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComponentFixtureAutoDetect } from '@angular/core/testing';
import { signal } from '@angular/core';
import { UpdateBatimentNameComponent } from './update-batiment-name.component';
import { ModalService } from '../../components/modal/modal.service';

describe('UpdateBatimentNameComponent', () => {
  let component: UpdateBatimentNameComponent;
  let fixture: ComponentFixture<UpdateBatimentNameComponent>;
  let modalService: MockedObject<ModalService> & {
    data: ReturnType<typeof signal<unknown>>;
  };

  beforeEach(async () => {
    const dataSignal = signal<unknown>({
      currentName: 'Bâtiment 1',
      existingNames: [],
    });
    const modalServiceSpy = {
      ...{
        close: vi.fn().mockName('ModalService.close'),
      },
      data: dataSignal,
    };

    await TestBed.configureTestingModule({
      imports: [UpdateBatimentNameComponent],
      providers: [
        { provide: ModalService, useValue: modalServiceSpy },
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    }).compileComponents();

    modalService = TestBed.inject(ModalService) as MockedObject<ModalService> & {
      data: ReturnType<typeof signal<unknown>>;
    };
    fixture = TestBed.createComponent(UpdateBatimentNameComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('currentName()', () => {
    it('should return the current name from modal service data', () => {
      expect(component['currentName']()).toBe('Bâtiment 1');
    });
  });

  describe('close()', () => {
    it('should call modalService.close without arguments', () => {
      component.close();

      expect(modalService.close).toHaveBeenCalledWith();
    });
  });

  describe('validateName()', () => {
    it('should call modalService.close with ModalClose object containing batiment name', () => {
      component['batimentName'].setValue('Mon bâtiment');

      component.validateName();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: 'Mon bâtiment',
      });
    });

    it('should call modalService.close with empty string when batimentName is empty', () => {
      component['batimentName'].setValue('');

      component.validateName();

      expect(modalService.close).toHaveBeenCalledWith({
        type: 'close',
        value: '',
      });
    });
  });

  describe('template', () => {
    it('should display the current building name', () => {
      const currentNameElement =
        fixture.nativeElement.querySelector('.current-name strong');

      expect(currentNameElement.textContent).toBe('Bâtiment 1');
    });

    it('should have a placeholder on the input', () => {
      const input = fixture.nativeElement.querySelector('actee-input');

      expect(input.getAttribute('placeholder')).toBe('Saisir le nom du bâtiment');
    });

    it('should have maxlength validator set to 50', () => {
      component['batimentName'].setValue('a'.repeat(51));

      expect(component['batimentName'].hasError('maxlength')).toBe(true);
    });

    it('should have required validator on input', () => {
      component['batimentName'].setValue('');

      expect(component['batimentName'].hasError('required')).toBe(true);
    });
  });
});
