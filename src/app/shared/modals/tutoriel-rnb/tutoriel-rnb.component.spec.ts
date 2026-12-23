import type { MockedObject } from 'vitest';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { TutorielRnbComponent } from './tutoriel-rnb.component';
import { ModalService } from '../../components/modal/modal.service';

describe('TutorielRnbComponent', () => {
  let component: TutorielRnbComponent;
  let fixture: ComponentFixture<TutorielRnbComponent>;
  let modalService: MockedObject<ModalService>;

  beforeEach(async () => {
    const modalServiceSpy = {
      close: vi.fn().mockName('ModalService.close'),
    };

    await TestBed.configureTestingModule({
      imports: [TutorielRnbComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: ModalService, useValue: modalServiceSpy },
      ],
    }).compileComponents();

    modalService = TestBed.inject(ModalService) as MockedObject<ModalService>;
    fixture = TestBed.createComponent(TutorielRnbComponent);
    component = fixture.componentInstance;
    window.localStorage.removeItem('tuto-rnb');
    await fixture.whenStable();
  });

  afterEach(() => {
    window.localStorage.removeItem('tuto-rnb');
  });

  it('should create', async () => {
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should initialize step signal with value 1', async () => {
      expect(component.step()).toBe(1);
    });

    it('should initialize hideForever FormControl with false', async () => {
      expect(component.hideForever.value).toBe(false);
    });
  });

  describe('goToPreviousSlide()', () => {
    it('should decrement step when step is greater than 1', async () => {
      component.step.set(3);
      component.goToPreviousSlide();
      expect(component.step()).toBe(2);
    });

    it('should decrement step from 2 to 1', async () => {
      component.step.set(2);
      component.goToPreviousSlide();
      expect(component.step()).toBe(1);
    });

    it('should not decrement step when step is 1', async () => {
      component.step.set(1);
      component.goToPreviousSlide();
      expect(component.step()).toBe(1);
    });

    it('should not decrement step below 1', async () => {
      component.step.set(1);
      component.goToPreviousSlide();
      component.goToPreviousSlide();
      expect(component.step()).toBe(1);
    });
  });

  describe('goToNextSlide()', () => {
    it('should increment step when step is less than 3', async () => {
      component.step.set(1);
      component.goToNextSlide();
      expect(component.step()).toBe(2);
    });

    it('should increment step from 2 to 3', async () => {
      component.step.set(2);
      component.goToNextSlide();
      expect(component.step()).toBe(3);
    });

    it('should not increment step when step is 3', async () => {
      component.step.set(3);
      component.goToNextSlide();
      expect(component.step()).toBe(3);
    });

    it('should not increment step above 3', async () => {
      component.step.set(3);
      component.goToNextSlide();
      component.goToNextSlide();
      expect(component.step()).toBe(3);
    });
  });

  describe('close()', () => {
    it('should call modalService.close()', async () => {
      component.close();
      expect(modalService.close).toHaveBeenCalled();
    });

    it('should save to localStorage when hideForever is true', async () => {
      component.hideForever.setValue(true);
      component.close();
      expect(window.localStorage.getItem('tuto-rnb')).toBe('true');
      expect(modalService.close).toHaveBeenCalled();
    });

    it('should not save to localStorage when hideForever is false', async () => {
      component.hideForever.setValue(false);
      component.close();
      expect(window.localStorage.getItem('tuto-rnb')).toBeNull();
      expect(modalService.close).toHaveBeenCalled();
    });

    it('should not save to localStorage when hideForever is null', async () => {
      component.hideForever.setValue(null);
      component.close();
      expect(window.localStorage.getItem('tuto-rnb')).toBeNull();
      expect(modalService.close).toHaveBeenCalled();
    });
  });
});
