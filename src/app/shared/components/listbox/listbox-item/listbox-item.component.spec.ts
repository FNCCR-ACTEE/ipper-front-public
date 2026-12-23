import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';

@Component({
  imports: [ListboxItemComponent],
  template: `<actee-listbox-item>Projected text</actee-listbox-item>`,
})
class ContentHostComponent {}

@Component({
  imports: [ListboxComponent, ListboxItemComponent],
  template: `
    <actee-listbox [multiple]="multiple()" [readonly]="readonly()">
      @if (readonly()) {
        <li acteeListboxItem value="a">Option A</li>
        <li acteeListboxItem value="b">Option B</li>
      } @else {
        <button type="button" acteeListboxItem value="a">Option A</button>
        <button type="button" acteeListboxItem value="b" [disabled]="disabledB()">
          Option B
        </button>
      }
    </actee-listbox>
  `,
})
class ListboxHostComponent {
  readonly disabledB = signal(false);
  readonly multiple = signal(false);
  readonly readonly = signal(false);
  readonly listbox = viewChild.required(ListboxComponent);
}

describe('ListboxItemComponent', () => {
  let fixture: ComponentFixture<ListboxItemComponent>;
  let host: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListboxItemComponent, ContentHostComponent, ListboxHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(ListboxItemComponent);
    host = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('CSS classes', () => {
    it('should have the base class', () => {
      expect(host.classList.contains('actee-listbox-item')).toBe(true);
    });

    it('should add --selected modifier when selected input is true', async () => {
      fixture.componentRef.setInput('selected', true);
      await fixture.whenStable();
      expect(host.classList.contains('actee-listbox-item--selected')).toBe(true);
    });

    it('should remove --selected modifier when selected input is false', async () => {
      fixture.componentRef.setInput('selected', true);
      await fixture.whenStable();
      fixture.componentRef.setInput('selected', false);
      await fixture.whenStable();
      expect(host.classList.contains('actee-listbox-item--selected')).toBe(false);
    });
  });

  describe('aria-selected', () => {
    it('should be "false" by default', () => {
      expect(host.getAttribute('aria-selected')).toBe('false');
    });

    it('should be "true" when selected input is true', async () => {
      fixture.componentRef.setInput('selected', true);
      await fixture.whenStable();
      expect(host.getAttribute('aria-selected')).toBe('true');
    });
  });

  describe('interaction', () => {
    it('should emit clicked on click', () => {
      const spy = vi.fn();
      fixture.componentInstance.clicked.subscribe(spy);
      host.click();
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('should emit clicked on Enter', () => {
      const spy = vi.fn();
      fixture.componentInstance.clicked.subscribe(spy);
      host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('should emit clicked on Space', () => {
      const spy = vi.fn();
      fixture.componentInstance.clicked.subscribe(spy);
      host.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('should not emit clicked when disabled', async () => {
      fixture.componentRef.setInput('disabled', true);
      await fixture.whenStable();
      const spy = vi.fn();
      fixture.componentInstance.clicked.subscribe(spy);
      host.click();
      host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('readonly', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('readonly', true);
      await fixture.whenStable();
    });

    it('should add --readonly modifier', () => {
      expect(host.classList.contains('actee-listbox-item--readonly')).toBe(true);
    });

    it('should not be shown as selected even when selected input is true', async () => {
      fixture.componentRef.setInput('value', 'a');
      fixture.componentRef.setInput('selected', true);
      await fixture.whenStable();
      expect(host.hasAttribute('aria-selected')).toBe(false);
      expect(host.classList.contains('actee-listbox-item--selected')).toBe(false);
    });

    it('should not emit clicked on click, Enter or Space', () => {
      const spy = vi.fn();
      fixture.componentInstance.clicked.subscribe(spy);
      host.click();
      host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      host.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('content projection', () => {
    it('should render projected content', async () => {
      const contentFixture = TestBed.createComponent(ContentHostComponent);
      await contentFixture.whenStable();
      expect(contentFixture.nativeElement.textContent.trim()).toContain('Projected text');
    });
  });

  describe('inside a listbox', () => {
    let listboxFixture: ComponentFixture<ListboxHostComponent>;
    let listboxHost: ListboxHostComponent;

    beforeEach(async () => {
      listboxFixture = TestBed.createComponent(ListboxHostComponent);
      listboxHost = listboxFixture.componentInstance;
      await listboxFixture.whenStable();
    });

    it('should set aria-selected to "true" when listbox value matches', async () => {
      listboxHost.listbox().select('a');
      await listboxFixture.whenStable();

      const buttons = listboxFixture.nativeElement.querySelectorAll('button');
      expect(buttons[0].getAttribute('aria-selected')).toBe('true');
      expect(buttons[1].getAttribute('aria-selected')).toBe('false');
    });

    it('should update listbox value when item is clicked', async () => {
      const buttons = listboxFixture.nativeElement.querySelectorAll('button');
      buttons[0].click();
      await listboxFixture.whenStable();
      expect(listboxHost.listbox().value()).toBe('a');
    });

    it('should not update listbox value when a disabled item is clicked', async () => {
      listboxHost.disabledB.set(true);
      await listboxFixture.whenStable();

      const buttons = listboxFixture.nativeElement.querySelectorAll('button');
      buttons[1].click();
      await listboxFixture.whenStable();

      expect(listboxHost.listbox().value()).toBeNull();
    });

    it('should inherit readonly from the listbox', async () => {
      listboxHost.readonly.set(true);
      await listboxFixture.whenStable();

      const items = listboxFixture.nativeElement.querySelectorAll(
        'li',
      ) as NodeListOf<HTMLLIElement>;
      expect(items.length).toBe(2);
      items.forEach((item) => {
        expect(item.classList.contains('actee-listbox-item--readonly')).toBe(true);
      });
    });

    describe('in a multiple listbox', () => {
      beforeEach(async () => {
        listboxHost.multiple.set(true);
        await listboxFixture.whenStable();
      });

      it('should render a checkbox inside each item', () => {
        const checkboxes =
          listboxFixture.nativeElement.querySelectorAll('actee-checkbox');
        expect(checkboxes.length).toBe(2);
      });

      it("should mark the selected item's checkbox as checked", async () => {
        listboxHost.listbox().value.set(['a']);
        await listboxFixture.whenStable();
        const buttons = listboxFixture.nativeElement.querySelectorAll('button');
        expect(buttons[0].getAttribute('aria-selected')).toBe('true');
        expect(buttons[1].getAttribute('aria-selected')).toBe('false');
      });

      it('should add an item to the selection when clicked', async () => {
        const buttons = listboxFixture.nativeElement.querySelectorAll('button');
        buttons[0].click();
        await listboxFixture.whenStable();
        expect(listboxHost.listbox().value()).toContain('a');
      });

      it('should remove an item from the selection when clicked while selected', async () => {
        listboxHost.listbox().value.set(['a']);
        await listboxFixture.whenStable();
        const buttons = listboxFixture.nativeElement.querySelectorAll('button');
        buttons[0].click();
        await listboxFixture.whenStable();
        expect(listboxHost.listbox().value()).not.toContain('a');
      });

      it('should set tabindex to -1 on items so focus goes to the checkbox', () => {
        const buttons = listboxFixture.nativeElement.querySelectorAll(
          'button',
        ) as NodeListOf<HTMLButtonElement>;
        buttons.forEach((btn) => {
          expect(btn.getAttribute('tabindex')).toBe('-1');
        });
      });
    });
  });
});
