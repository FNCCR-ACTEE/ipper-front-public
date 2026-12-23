import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { testProviders } from '@testing/ds-test-helpers';
import {
  INFOBOX_TYPE_VALUES,
  InfoboxComponent,
  InfoboxType,
} from '@shared/components/infobox/infobox.component';

@Component({
  template: `
    <actee-infobox [type]="type">
      <span acteeInfoboxIcon>My Icon</span>
      <span acteeInfoboxTitle>My Title</span>
      <p acteeInfoboxContent>My Content</p>
      <button acteeInfoboxAction>My Action</button>
    </actee-infobox>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [InfoboxComponent],
})
class TestHostComponent {
  type: InfoboxType = 'information';
}

describe('InfoboxComponent', () => {
  let fixture: ComponentFixture<InfoboxComponent>;
  let component: InfoboxComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InfoboxComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(InfoboxComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have base class', () => {
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('actee-infobox');
  });

  it('should apply type class for each type value', () => {
    for (const type of INFOBOX_TYPE_VALUES) {
      fixture.componentRef.setInput('type', type);
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      expect(host.classList).toContain(`actee-infobox--type-${type}`);
    }
  });

  it('should default to information type', () => {
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('actee-infobox--type-information');
  });
});

describe('InfoboxComponent content projection', () => {
  let fixture: ComponentFixture<TestHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should project title content', () => {
    const title = fixture.debugElement.query(By.css('[acteeInfoboxTitle]'));
    expect(title).toBeTruthy();
    expect((title.nativeElement as HTMLElement).textContent).toBe('My Title');
  });

  it('should project body content', () => {
    const content = fixture.debugElement.query(By.css('[acteeInfoboxContent]'));
    expect(content).toBeTruthy();
    expect((content.nativeElement as HTMLElement).textContent).toBe('My Content');
  });

  it('should project the action after the body', () => {
    const action = fixture.debugElement.query(By.css('[acteeInfoboxAction]'));
    expect((action.nativeElement as HTMLElement).textContent).toBe('My Action');
    expect(
      (action.nativeElement as HTMLElement).previousElementSibling?.classList,
    ).toContain('actee-infobox__body');
  });

  it('should project icon content', () => {
    const icon = fixture.debugElement.query(By.css('[acteeInfoboxIcon]'));
    expect(icon).toBeTruthy();
    expect((icon.nativeElement as HTMLElement).textContent).toBe('My Icon');
  });
});
