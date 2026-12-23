import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PopoverDirective } from './popover.directive';
import { PopoverService } from './popover.service';

@Component({
  selector: 'ipper-mock-popover-content',
  template: '<div>Contenu</div>',
})
class MockPopoverContentComponent {}

@Component({
  selector: 'ipper-mock-popover-host',
  imports: [PopoverDirective],
  template: `
    <button id="first" type="button" [ipperPopover]="content" [data]="payload">
      Premier
    </button>
    <button id="second" type="button" [ipperPopover]="content">Second</button>
  `,
})
class HostComponent {
  protected readonly content = MockPopoverContentComponent;
  protected readonly payload = { value: 42 };
}

describe('PopoverDirective', () => {
  let fixture: ComponentFixture<HostComponent>;
  let service: PopoverService;
  let first: HTMLButtonElement;
  let second: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();

    service = TestBed.inject(PopoverService);
    fixture = TestBed.createComponent(HostComponent);
    TestBed.tick();

    first = fixture.nativeElement.querySelector('#first');
    second = fixture.nativeElement.querySelector('#second');
  });

  afterEach(() => service.close());

  it('should open the popover on click', () => {
    first.click();

    expect(service.request()?.component).toBe(MockPopoverContentComponent);
    expect(service.openedTarget()).toBe(first);
    expect(service.request()?.data).toEqual({ value: 42 });
  });

  it('should close the popover on a second click on the same trigger', () => {
    first.click();
    first.click();

    expect(service.request()).toBeNull();
  });

  it('should not swallow the click when the popover was closed elsewhere', () => {
    first.click();

    // Fermeture externe (Échap, clic extérieur, autre popover) : sans état dérivé,
    // la directive conservait un booléen local à `true` et il fallait deux clics.
    service.close();
    first.click();

    expect(service.openedTarget()).toBe(first);
  });

  it('should transfer the popover to another trigger', () => {
    first.click();
    second.click();

    expect(service.openedTarget()).toBe(second);

    // Le premier déclencheur ne se croit plus ouvert : il rouvre pour lui.
    first.click();
    expect(service.openedTarget()).toBe(first);
  });

  it('should stop the click from reaching the document', () => {
    const documentListener = vi.fn().mockName('document click');
    document.addEventListener('click', documentListener);

    first.click();

    expect(documentListener).not.toHaveBeenCalled();
    document.removeEventListener('click', documentListener);
  });

  it('should emit the value and close when the content emits', () => {
    const clicked = vi.fn().mockName('clicked');
    const directive = fixture.debugElement
      .query((node) => node.nativeElement === first)
      .injector.get(PopoverDirective);
    directive.clicked.subscribe(clicked);

    first.click();
    service.request()?.onEmit?.('valeur');

    expect(clicked).toHaveBeenCalledWith('valeur');
    expect(service.request()).toBeNull();
  });
});
