import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { FieldDescriptionDirective } from '@shared/components/forms/field-label/field-description.directive';
import { FieldLabelComponent } from '@shared/components/forms/field-label/field-label.component';

@Component({
  imports: [FieldLabelComponent, FieldDescriptionDirective],
  template: `
    <actee-field-label [label]="label">
      @if (selector === 'attribute') {
        <span acteeFieldDescription>{{ description }}</span>
      }
      @if (selector === 'element') {
        <actee-field-description>{{ description }}</actee-field-description>
      }
      @if (selector === 'slot') {
        <div slot="actee-field-description">{{ description }}</div>
      }
    </actee-field-label>
  `,
})
class HostWithDescriptionComponent {
  label = 'Test Label';
  description = 'Test Description';
  selector: 'attribute' | 'element' | 'slot' | 'none' = 'attribute';
}

describe('FieldLabelComponent', () => {
  let component: FieldLabelComponent;
  let fixture: ComponentFixture<FieldLabelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FieldLabelComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(FieldLabelComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the label', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    await fixture.whenStable();

    const labelElement = fixture.nativeElement.querySelector('.actee-field-label__label');
    expect(labelElement.textContent).toBe('Test Label');
  });

  it('should not display description when no content is projected', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    await fixture.whenStable();

    const descriptionElement = fixture.nativeElement.querySelector(
      '.actee-field-label__description',
    );
    expect(descriptionElement).toBeFalsy();
  });

  it('should apply left alignment by default', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    await fixture.whenStable();

    const containerElement = fixture.nativeElement.querySelector('.actee-field-label');
    expect(containerElement.classList.contains('actee-field-label--left')).toBeTruthy();
  });

  it('should apply center alignment when specified', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    fixture.componentRef.setInput('align', 'center');
    await fixture.whenStable();

    const containerElement = fixture.nativeElement.querySelector('.actee-field-label');
    expect(containerElement.classList.contains('actee-field-label--center')).toBeTruthy();
  });

  it('should apply right alignment when specified', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    fixture.componentRef.setInput('align', 'right');
    await fixture.whenStable();

    const containerElement = fixture.nativeElement.querySelector('.actee-field-label');
    expect(containerElement.classList.contains('actee-field-label--right')).toBeTruthy();
  });

  it('should not display required indicator by default', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    await fixture.whenStable();

    const labelElement = fixture.nativeElement.querySelector('.actee-field-label__label');
    expect(
      labelElement.classList.contains('actee-field-label__label--required'),
    ).toBeFalsy();
  });

  it('should display required indicator when required is true', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    fixture.componentRef.setInput('required', true);
    await fixture.whenStable();

    const labelElement = fixture.nativeElement.querySelector('.actee-field-label__label');
    expect(
      labelElement.classList.contains('actee-field-label__label--required'),
    ).toBeTruthy();
  });

  it('should not apply small class by default', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    await fixture.whenStable();

    const containerElement = fixture.nativeElement.querySelector('.actee-field-label');
    expect(containerElement.classList.contains('actee-field-label--small')).toBeFalsy();
  });

  it('should apply small class when size is small', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    fixture.componentRef.setInput('size', 'small');
    await fixture.whenStable();

    const containerElement = fixture.nativeElement.querySelector('.actee-field-label');
    expect(containerElement.classList.contains('actee-field-label--small')).toBeTruthy();
  });

  it('should apply default state by default', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    await fixture.whenStable();

    const containerElement = fixture.nativeElement.querySelector('.actee-field-label');
    expect(containerElement.classList.contains('actee-field-label--success')).toBeFalsy();
    expect(containerElement.classList.contains('actee-field-label--error')).toBeFalsy();
  });

  it('should apply success state when specified', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    fixture.componentRef.setInput('state', 'success');
    await fixture.whenStable();

    const containerElement = fixture.nativeElement.querySelector('.actee-field-label');
    expect(
      containerElement.classList.contains('actee-field-label--success'),
    ).toBeTruthy();
  });

  it('should apply error state when specified', async () => {
    fixture.componentRef.setInput('label', 'Test Label');
    fixture.componentRef.setInput('state', 'error');
    await fixture.whenStable();

    const containerElement = fixture.nativeElement.querySelector('.actee-field-label');
    expect(containerElement.classList.contains('actee-field-label--error')).toBeTruthy();
  });

  describe('description projection', () => {
    let hostFixture: ComponentFixture<HostWithDescriptionComponent>;
    let host: HostWithDescriptionComponent;

    beforeEach(async () => {
      await TestBed.resetTestingModule()
        .configureTestingModule({
          imports: [HostWithDescriptionComponent],
          providers: [...testProviders],
        })
        .compileComponents();

      hostFixture = TestBed.createComponent(HostWithDescriptionComponent);
      host = hostFixture.componentInstance;
    });

    it('should project description via [acteeFieldDescription] attribute selector', async () => {
      host.selector = 'attribute';
      await hostFixture.whenStable();

      const descriptionElement = hostFixture.nativeElement.querySelector(
        '.actee-field-label__description',
      );
      expect(descriptionElement).toBeTruthy();
      expect(descriptionElement.textContent.trim()).toBe('Test Description');
    });

    it('should project description via <actee-field-description> element selector', async () => {
      host.selector = 'element';
      await hostFixture.whenStable();

      const descriptionElement = hostFixture.nativeElement.querySelector(
        '.actee-field-label__description',
      );
      expect(descriptionElement).toBeTruthy();
      expect(descriptionElement.textContent.trim()).toBe('Test Description');
    });

    it('should project description via slot="actee-field-description" selector', async () => {
      host.selector = 'slot';
      await hostFixture.whenStable();

      const descriptionElement = hostFixture.nativeElement.querySelector(
        '.actee-field-label__description',
      );
      expect(descriptionElement).toBeTruthy();
      expect(descriptionElement.textContent.trim()).toBe('Test Description');
    });
  });
});
