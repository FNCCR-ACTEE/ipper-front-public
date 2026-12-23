/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { ListboxItemComponent } from '@shared/components/listbox/listbox-item/listbox-item.component';
import { ListboxComponent } from '@shared/components/listbox/listbox.component';

interface TestItem {
  value: string;
  label: string;
  disabled?: boolean;
  focusable?: boolean;
}

@Component({
  imports: [ListboxComponent, ListboxItemComponent],
  template: `
    <actee-listbox
      [searchable]="searchable()"
      [searchPlaceholder]="searchPlaceholder()"
      [multiple]="multiple()"
      [readonly]="readonly()"
    >
      @if (showHeader()) {
        <div acteeListboxHeader class="test-header">Header content</div>
      }
      @for (item of items(); track item.value) {
        @if (readonly()) {
          <li acteeListboxItem [value]="item.value">
            <span [attr.tabindex]="item.focusable ? 0 : null">{{ item.label }}</span>
          </li>
        } @else {
          <button
            type="button"
            acteeListboxItem
            [value]="item.value"
            [attr.disabled]="item.disabled ? 'disabled' : null"
          >
            {{ item.label }}
          </button>
        }
      }
    </actee-listbox>
  `,
})
class TestHostComponent {
  readonly listbox = viewChild.required(ListboxComponent);
  readonly searchable = signal(false);
  readonly searchPlaceholder = signal('Filter');
  readonly multiple = signal(false);
  readonly readonly = signal(false);
  readonly showHeader = signal(false);
  readonly items = signal<TestItem[]>([
    { value: 'option-a', label: 'Option A' },
    { value: 'option-b', label: 'Option B' },
    { value: 'option-c', label: 'Option C' },
  ]);
}

describe('ListboxComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;
  let listbox: ListboxComponent<any>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();
    listbox = hostComponent.listbox();
  });

  describe('Basics', () => {
    it('should create', () => {
      expect(listbox).toBeTruthy();
    });

    it('should render projected items in the items section', () => {
      const items = fixture.nativeElement.querySelectorAll(
        '.actee-listbox__items button',
      );
      expect(items.length).toBe(3);
    });
  });

  describe('Searchable variant', () => {
    it('should not render the search input by default', () => {
      expect(fixture.nativeElement.querySelector('actee-input')).toBeNull();
    });

    it('should render the search input when searchable is true', async () => {
      hostComponent.searchable.set(true);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('actee-input')).toBeTruthy();
    });

    it('should forward searchPlaceholder to the search input', async () => {
      hostComponent.searchable.set(true);
      hostComponent.searchPlaceholder.set('Find item...');
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.placeholder).toBe('Find item...');
    });
  });

  describe('Search model', () => {
    it('should default to an empty string', () => {
      expect(listbox.search()).toBe('');
    });

    it('should reflect the updated value when search is set', () => {
      listbox.search.set('query');
      expect(listbox.search()).toBe('query');
    });

    it('should emit searchChange when the search value changes', () => {
      const spy = vi.fn();
      listbox.search.subscribe(spy);
      listbox.search.set('new query');
      expect(spy).toHaveBeenCalledWith('new query');
    });
  });

  describe('Value and selection', () => {
    it('should default value to null', () => {
      expect(listbox.value()).toBeNull();
    });

    describe('isSelected()', () => {
      it('should return false for any value when no selection is set', () => {
        expect(listbox.isSelected('option-a')).toBe(false);
      });

      it('should return true for the currently selected value', () => {
        listbox.value.set('option-a');
        expect(listbox.isSelected('option-a')).toBe(true);
      });

      it('should return false for values that are not selected', () => {
        listbox.value.set('option-a');
        expect(listbox.isSelected('option-b')).toBe(false);
      });
    });

    describe('select()', () => {
      it('should update the value model', () => {
        listbox.select('option-b');
        expect(listbox.value()).toBe('option-b');
      });

      it('should emit valueChange', () => {
        const spy = vi.fn();
        listbox.value.subscribe(spy);
        listbox.select('option-c');
        expect(spy).toHaveBeenCalledWith('option-c');
      });
    });

    describe('aria-selected cascading', () => {
      it('should set aria-selected="true" on the matching listbox item', async () => {
        listbox.select('option-b');
        await fixture.whenStable();
        const buttons = fixture.nativeElement.querySelectorAll(
          'button[type="button"]',
        ) as NodeListOf<HTMLButtonElement>;
        expect(buttons[1].getAttribute('aria-selected')).toBe('true');
      });

      it('should leave aria-selected as "false" on non-selected items', async () => {
        listbox.select('option-b');
        await fixture.whenStable();
        const buttons = fixture.nativeElement.querySelectorAll(
          'button[type="button"]',
        ) as NodeListOf<HTMLButtonElement>;
        expect(buttons[0].getAttribute('aria-selected')).not.toBe('true');
        expect(buttons[2].getAttribute('aria-selected')).not.toBe('true');
      });
    });
  });

  describe('Multiple selection', () => {
    beforeEach(() => {
      hostComponent.multiple.set(true);
      fixture.detectChanges();
    });

    describe('isSelected()', () => {
      it('should return false for any value when value is null', () => {
        listbox.value.set(null);
        expect(listbox.isSelected('option-a')).toBe(false);
      });

      it('should return true when value array contains the item', () => {
        listbox.value.set(['option-a', 'option-c']);
        expect(listbox.isSelected('option-a')).toBe(true);
      });

      it('should return false when value array does not contain the item', () => {
        listbox.value.set(['option-a', 'option-c']);
        expect(listbox.isSelected('option-b')).toBe(false);
      });
    });

    describe('select()', () => {
      it('should create a single-item array when value is null', () => {
        listbox.value.set(null);
        listbox.select('option-a');
        expect(listbox.value()).toEqual(['option-a']);
      });

      it('should append a value to the existing array', () => {
        listbox.value.set(['option-a']);
        listbox.select('option-b');
        expect(listbox.value()).toEqual(['option-a', 'option-b']);
      });

      it('should remove a value that is already in the array', () => {
        listbox.value.set(['option-a', 'option-b']);
        listbox.select('option-a');
        expect(listbox.value()).toEqual(['option-b']);
      });

      it('should emit valueChange with the updated array', () => {
        const spy = vi.fn();
        listbox.value.subscribe(spy);
        listbox.value.set(null);
        listbox.select('option-a');
        expect(spy).toHaveBeenCalledWith(['option-a']);
      });
    });

    describe('aria-selected cascading', () => {
      it('should mark all selected items with aria-selected="true"', async () => {
        listbox.value.set(['option-a', 'option-c']);
        await fixture.whenStable();
        const buttons = fixture.nativeElement.querySelectorAll(
          'button[type="button"]',
        ) as NodeListOf<HTMLButtonElement>;
        expect(buttons[0].getAttribute('aria-selected')).toBe('true');
        expect(buttons[2].getAttribute('aria-selected')).toBe('true');
      });

      it('should leave unselected items with aria-selected not "true"', async () => {
        listbox.value.set(['option-a', 'option-c']);
        await fixture.whenStable();
        const buttons = fixture.nativeElement.querySelectorAll(
          'button[type="button"]',
        ) as NodeListOf<HTMLButtonElement>;
        expect(buttons[1].getAttribute('aria-selected')).not.toBe('true');
      });
    });
  });

  describe('Keyboard navigation', () => {
    let buttons: HTMLButtonElement[];

    beforeEach(() => {
      buttons = Array.from<HTMLButtonElement>(
        fixture.nativeElement.querySelectorAll('button[type="button"]'),
      );
    });

    it('should focus the next item when ArrowDown is pressed', () => {
      buttons[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(document.activeElement).toBe(buttons[1]);
    });

    it('should focus the previous item when ArrowUp is pressed', () => {
      buttons[1].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('should wrap to the first item when ArrowDown is pressed on the last item', () => {
      buttons[2].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('should wrap to the last item when ArrowUp is pressed on the first item', () => {
      buttons[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'ArrowUp' }));
      expect(document.activeElement).toBe(buttons[2]);
    });

    it('should focus the next item when Tab is pressed (focus trap)', () => {
      buttons[0].focus();
      listbox['handleKeyDown'](
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false }),
      );
      expect(document.activeElement).toBe(buttons[1]);
    });

    it('should focus the previous item when Shift+Tab is pressed (focus trap)', () => {
      buttons[1].focus();
      listbox['handleKeyDown'](
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }),
      );
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('should wrap to the first item when Tab is pressed on the last item', () => {
      buttons[2].focus();
      listbox['handleKeyDown'](
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false }),
      );
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('should wrap to the last item when Shift+Tab is pressed on the first item', () => {
      buttons[0].focus();
      listbox['handleKeyDown'](
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true }),
      );
      expect(document.activeElement).toBe(buttons[2]);
    });

    it('should skip disabled items when navigating', async () => {
      hostComponent.items.set([
        { value: 'option-a', label: 'Option A' },
        { value: 'option-b', label: 'Option B', disabled: true },
        { value: 'option-c', label: 'Option C' },
      ]);
      await fixture.whenStable();

      const updated = Array.from<HTMLButtonElement>(
        fixture.nativeElement.querySelectorAll('button[type="button"]'),
      );
      updated[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(document.activeElement).toBe(updated[2]);
    });
  });

  describe('Typeahead search', () => {
    let buttons: HTMLButtonElement[];

    beforeEach(async () => {
      hostComponent.items.set([
        { value: 'admin', label: 'Administratif (y compris bureaux)' },
        { value: 'water', label: 'Alimentation en eau' },
        { value: 'factory', label: "Bâtiment d'usine" },
      ]);
      await fixture.whenStable();
      buttons = Array.from<HTMLButtonElement>(
        fixture.nativeElement.querySelectorAll('button[type="button"]'),
      );
    });

    it('should focus the first matching item when typing a single character', async () => {
      buttons[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'b' }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(buttons[2]); // Bâtiment d'usine
    });

    it('should narrow the match when typing multiple characters quickly', async () => {
      buttons[0].focus();

      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'a' }));
      await fixture.whenStable();
      expect(document.activeElement, "after 'a'").toBe(buttons[0]); // Administratif

      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'l' }));
      await fixture.whenStable();
      expect(document.activeElement, "after 'al'").toBe(buttons[1]); // Alimentation

      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'i' }));
      await fixture.whenStable();
      expect(document.activeElement, "after 'ali'").toBe(buttons[1]); // still Alimentation
    });

    it('should ignore non-printable characters', async () => {
      buttons[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'Shift' }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('should match case-insensitively', async () => {
      buttons[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'B' }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(buttons[2]); // Bâtiment d'usine
    });

    it('should not change focus if no match is found', async () => {
      buttons[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'z' }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(buttons[0]);
    });

    it('should match non-accented input against accented text (e → École)', async () => {
      hostComponent.items.update((items) => [
        ...items,
        { value: 'ecole', label: 'École' },
      ]);
      await fixture.whenStable();
      const all = Array.from<HTMLButtonElement>(
        fixture.nativeElement.querySelectorAll('button[type="button"]'),
      );

      all[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'e' }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(all[3]); // École
    });

    it('should match accented input against non-accented text (é → Equipement)', async () => {
      hostComponent.items.update((items) => [
        ...items,
        { value: 'equip', label: 'Equipement sportif' },
      ]);
      await fixture.whenStable();
      const all = Array.from<HTMLButtonElement>(
        fixture.nativeElement.querySelectorAll('button[type="button"]'),
      );

      all[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'é' }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(all[3]); // Equipement sportif
    });
  });

  describe('Readonly', () => {
    let items: HTMLLIElement[];

    beforeEach(async () => {
      hostComponent.readonly.set(true);
      await fixture.whenStable();
      items = Array.from<HTMLLIElement>(fixture.nativeElement.querySelectorAll('li'));
    });

    it('should render items in a <ul role="list"> container', () => {
      const container = fixture.nativeElement.querySelector(
        '.actee-listbox__items',
      ) as HTMLElement;
      expect(container.tagName).toBe('UL');
      expect(container.getAttribute('role')).toBe('list');
      expect(items.length).toBe(3);
      items.forEach((item) => expect(item.parentElement).toBe(container));
    });

    it('should navigate between focusable labels only', async () => {
      hostComponent.items.set([
        { value: 'option-a', label: 'Option A', focusable: true },
        { value: 'option-b', label: 'Option B' },
        { value: 'option-c', label: 'Option C', focusable: true },
      ]);
      await fixture.whenStable();
      const labels = Array.from<HTMLElement>(
        fixture.nativeElement.querySelectorAll('li span'),
      );

      labels[0].focus();
      listbox['handleKeyDown'](new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      expect(document.activeElement).toBe(labels[2]);
    });

    it('should not emit valueChange when an item is clicked', async () => {
      const spy = vi.fn();
      listbox.value.subscribe(spy);
      items[0].click();
      await fixture.whenStable();
      expect(spy).not.toHaveBeenCalled();
      expect(listbox.value()).toBeNull();
    });

    it('should throw when combined with multiple', async () => {
      hostComponent.multiple.set(true);
      await expect(fixture.whenStable()).rejects.toThrow(
        /readonly cannot be combined with multiple/,
      );
    });

    it('should throw when holding a value', async () => {
      listbox.value.set('option-a');
      await expect(fixture.whenStable()).rejects.toThrow(
        /readonly listbox cannot hold a value/,
      );
    });
  });

  describe('Header slot', () => {
    beforeEach(async () => {
      hostComponent.showHeader.set(true);
      await fixture.whenStable();
    });

    it('should project content with acteeListboxHeader into the header area', () => {
      const header = fixture.nativeElement.querySelector('.test-header') as HTMLElement;
      expect(header).not.toBeNull();
      expect(header.textContent?.trim()).toBe('Header content');
    });

    // La zone d'en-tete ne rend aucun separateur : `.actee-listbox-header-separator`
    // n'existe nulle part dans le composant. L'assertion venait du commit amont
    // 0534bb8 (« add header slot ») et portait sur une fonctionnalite jamais
    // implementee. Laisse en `todo` : c'est une question de design (faut-il un
    // separateur sous l'en-tete ?), pas un bug a corriger a l'aveugle.
    // Voir docs/defauts-design-system-herites.md.
    it.todo('should render the header separator element in the DOM');
  });
});
