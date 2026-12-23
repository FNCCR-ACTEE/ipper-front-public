import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { Component, inputBinding, signal } from '@angular/core';
import { By } from '@angular/platform-browser';

import { IdentiteHeaderComponent } from './identite-header.component';

@Component({
  selector: 'ipper-test-identite-header-host',
  imports: [IdentiteHeaderComponent],
  template: `
    <ipper-identite-header [isSite]="isSite()" [subtitle]="subtitle()" [title]="title()">
    </ipper-identite-header>
  `,
})
class TestHostComponent {
  isSite = signal(false);
  subtitle = signal('Test Subtitle');
  title = signal('Test Title');
}

@Component({
  selector: 'ipper-test-identite-header-site-host',
  imports: [IdentiteHeaderComponent],
  template: `
    <ipper-identite-header
      isSite
      [subtitle]="'Site Information'"
      [title]="'Test Site Name'"
    >
    </ipper-identite-header>
  `,
})
class TestSiteHostComponent {}

@Component({
  selector: 'ipper-test-identite-header-null-host',
  imports: [IdentiteHeaderComponent],
  template: `
    <ipper-identite-header [subtitle]="subtitle" [title]="title"> </ipper-identite-header>
  `,
})
class TestNullHostComponent {
  subtitle: string | undefined = undefined;
  title: string | null = null;
}

describe('IdentiteHeaderComponent - Basic', () => {
  let component: IdentiteHeaderComponent;
  let fixture: ComponentFixture<IdentiteHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IdentiteHeaderComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(IdentiteHeaderComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.isSite()).toBe(false);
    expect(component.subtitle()).toBeUndefined();
    expect(component.title()).toBeUndefined();
  });
});

describe('IdentiteHeaderComponent - Template rendering', () => {
  let fixture: ComponentFixture<IdentiteHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IdentiteHeaderComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(IdentiteHeaderComponent, {
      bindings: [
        inputBinding('isSite', () => false),
        inputBinding('title', () => 'Test Title'),
        inputBinding('subtitle', () => 'Test Subtitle'),
      ],
    });
    await fixture.whenStable();
  });

  it('should render header element', () => {
    const header = fixture.debugElement.query(By.css('header'));
    expect(header).toBeTruthy();
  });

  it('should render subtitle div', () => {
    const subtitle = fixture.debugElement.query(By.css('.sub-title'));
    expect(subtitle).toBeTruthy();
  });

  it('should render title div', () => {
    const title = fixture.debugElement.query(By.css('.title'));
    expect(title).toBeTruthy();
  });

  it('should display subtitle text', () => {
    const subtitle = fixture.debugElement.query(By.css('.sub-title'));
    expect(subtitle.nativeElement.textContent.trim()).toBe('Test Subtitle');
  });

  it('should display title text', () => {
    const title = fixture.debugElement.query(By.css('.title'));
    expect(title.nativeElement.textContent).toContain('Test Title');
  });

  it('should not render an edit button', () => {
    const editButton = fixture.debugElement.query(By.css('button.button-icon'));
    expect(editButton).toBeFalsy();
  });
});

describe('IdentiteHeaderComponent - Site mode', () => {
  let fixture: ComponentFixture<IdentiteHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IdentiteHeaderComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(IdentiteHeaderComponent, {
      bindings: [
        inputBinding('subtitle', () => 'Site Information'),
        inputBinding('title', () => 'Test Site'),
        inputBinding('isSite', () => true),
      ],
    });

    await fixture.whenStable();
  });

  it('should display site title and subtitle', () => {
    const subtitle = fixture.debugElement.query(By.css('.sub-title'));
    const title = fixture.debugElement.query(By.css('.title'));

    expect(subtitle.nativeElement.textContent.trim()).toBe('Site Information');
    expect(title.nativeElement.textContent).toContain('Test Site');
  });

  it('should not render an edit button', () => {
    const editButton = fixture.debugElement.query(By.css('button.button-icon'));
    expect(editButton).toBeFalsy();
  });
});

describe('IdentiteHeaderComponent - Host component', () => {
  let hostFixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    hostFixture = TestBed.createComponent(TestHostComponent);
    hostComponent = hostFixture.componentInstance;
    await hostFixture.whenStable();
  });

  it('should display content from host component', () => {
    const subtitle = hostFixture.debugElement.query(By.css('.sub-title'));
    const title = hostFixture.debugElement.query(By.css('.title'));

    expect(subtitle.nativeElement.textContent.trim()).toBe('Test Subtitle');
    expect(title.nativeElement.textContent).toContain('Test Title');
  });

  it('should react to host component property changes', async () => {
    hostComponent.subtitle.set('Updated Subtitle');
    hostComponent.title.set('Updated Title');
    await hostFixture.whenStable();

    const subtitle = hostFixture.debugElement.query(By.css('.sub-title'));
    const title = hostFixture.debugElement.query(By.css('.title'));

    expect(subtitle.nativeElement.textContent.trim()).toBe('Updated Subtitle');
    expect(title.nativeElement.textContent).toContain('Updated Title');
  });

  it('should not render an edit button when isSite is true', async () => {
    hostComponent.isSite.set(true);
    await hostFixture.whenStable();

    const editButton = hostFixture.debugElement.query(By.css('button.button-icon'));
    expect(editButton).toBeFalsy();
  });
});

describe('IdentiteHeaderComponent - Site host', () => {
  let siteHostFixture: ComponentFixture<TestSiteHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestSiteHostComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    siteHostFixture = TestBed.createComponent(TestSiteHostComponent);
    await siteHostFixture.whenStable();
  });

  it('should display site content', () => {
    const subtitle = siteHostFixture.debugElement.query(By.css('.sub-title'));
    const title = siteHostFixture.debugElement.query(By.css('.title'));

    expect(subtitle.nativeElement.textContent.trim()).toBe('Site Information');
    expect(title.nativeElement.textContent).toContain('Test Site Name');
  });
});

describe('IdentiteHeaderComponent - Null values', () => {
  let nullHostFixture: ComponentFixture<TestNullHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestNullHostComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    nullHostFixture = TestBed.createComponent(TestNullHostComponent);
    await nullHostFixture.whenStable();
  });

  it('should handle undefined subtitle gracefully', () => {
    const subtitle = nullHostFixture.debugElement.query(By.css('.sub-title'));
    expect(subtitle.nativeElement.textContent.trim()).toBe('');
  });

  it('should handle null title gracefully', () => {
    const title = nullHostFixture.debugElement.query(By.css('.title'));
    expect(title.nativeElement.textContent.trim()).toBe('');
  });
});

describe('IdentiteHeaderComponent - Signal reactivity', () => {
  let fixture: ComponentFixture<IdentiteHeaderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IdentiteHeaderComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    }).compileComponents();

    fixture = TestBed.createComponent(IdentiteHeaderComponent);
  });

  it('should react to subtitle signal changes', async () => {
    fixture.componentRef.setInput('subtitle', 'Initial Subtitle');
    await fixture.whenStable();

    let subtitle = fixture.debugElement.query(By.css('.sub-title'));
    expect(subtitle.nativeElement.textContent.trim()).toBe('Initial Subtitle');

    fixture.componentRef.setInput('subtitle', 'Updated Subtitle');
    await fixture.whenStable();

    subtitle = fixture.debugElement.query(By.css('.sub-title'));
    expect(subtitle.nativeElement.textContent.trim()).toBe('Updated Subtitle');
  });

  it('should react to title signal changes', async () => {
    fixture.componentRef.setInput('title', 'Initial Title');
    await fixture.whenStable();

    let title = fixture.debugElement.query(By.css('.title'));
    expect(title.nativeElement.textContent).toContain('Initial Title');

    fixture.componentRef.setInput('title', 'Updated Title');
    await fixture.whenStable();

    title = fixture.debugElement.query(By.css('.title'));
    expect(title.nativeElement.textContent).toContain('Updated Title');
  });
});
