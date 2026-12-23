import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { DropoverComponent } from '@shared/components/dropovers/dropover/dropover.component';

describe('DropoverComponent', () => {
  let component: DropoverComponent;
  let fixture: ComponentFixture<DropoverComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DropoverComponent],
      providers: [...testProviders],
    }).compileComponents();

    fixture = TestBed.createComponent(DropoverComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have correct container structure', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const container = compiled.querySelector('.actee-dropover__container');

    expect(container).toBeTruthy();
  });

  it('should render projected content in items section', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const itemsSection = compiled.querySelector('.actee-dropover__items');

    expect(itemsSection).toBeTruthy();
  });

  it('should have role="menu" on container', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const container = compiled.querySelector('.actee-dropover__container');

    expect(container?.getAttribute('role')).toBe('menu');
  });

  it('should have aria-label on container', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const container = compiled.querySelector('.actee-dropover__container');

    expect(container?.getAttribute('aria-label')).toBe("Menu d'actions");
  });

  describe('Keyboard navigation', () => {
    let mockButton1: HTMLButtonElement;
    let mockButton2: HTMLButtonElement;
    let mockButton3: HTMLButtonElement;

    beforeEach(async () => {
      // Create mock focusable items
      const compiled = fixture.nativeElement as HTMLElement;
      const itemsSection = compiled.querySelector('.actee-dropover__items');

      mockButton1 = document.createElement('button');
      mockButton2 = document.createElement('button');
      mockButton3 = document.createElement('button');

      itemsSection?.appendChild(mockButton1);
      itemsSection?.appendChild(mockButton2);
      itemsSection?.appendChild(mockButton3);

      await fixture.whenStable();
    });

    it('should emit closed event when Escape key is pressed', () => {
      let closedEmitted = false;
      component.closed.subscribe(() => {
        closedEmitted = true;
      });

      const event = new KeyboardEvent('keydown', { key: 'Escape' });
      const compiled = fixture.nativeElement as HTMLElement;
      compiled.dispatchEvent(event);

      expect(closedEmitted).toBe(true);
    });

    it('should focus next item when ArrowDown is pressed', () => {
      mockButton1.focus();
      expect(document.activeElement).toBe(mockButton1);

      const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
      component['handleKeyDown'](event);

      // Should move to next item
      expect(document.activeElement).toBe(mockButton2);
    });

    it('should focus previous item when ArrowUp is pressed', () => {
      mockButton2.focus();
      expect(document.activeElement).toBe(mockButton2);

      const event = new KeyboardEvent('keydown', { key: 'ArrowUp' });
      component['handleKeyDown'](event);

      // Should move to previous item
      expect(document.activeElement).toBe(mockButton1);
    });

    it('should wrap to first item when ArrowDown is pressed on last item', () => {
      mockButton3.focus();
      expect(document.activeElement).toBe(mockButton3);

      const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
      component['handleKeyDown'](event);

      // Should wrap to first item
      expect(document.activeElement).toBe(mockButton1);
    });

    it('should wrap to last item when ArrowUp is pressed on first item', () => {
      mockButton1.focus();
      expect(document.activeElement).toBe(mockButton1);

      const event = new KeyboardEvent('keydown', { key: 'ArrowUp' });
      component['handleKeyDown'](event);

      // Should wrap to last item
      expect(document.activeElement).toBe(mockButton3);
    });

    it('should focus next item when Tab is pressed (focus trap)', () => {
      mockButton1.focus();
      expect(document.activeElement).toBe(mockButton1);

      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false });
      component['handleKeyDown'](event);

      // Should move to next item
      expect(document.activeElement).toBe(mockButton2);
    });

    it('should focus previous item when Shift+Tab is pressed (focus trap)', () => {
      mockButton2.focus();
      expect(document.activeElement).toBe(mockButton2);

      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true });
      component['handleKeyDown'](event);

      // Should move to previous item
      expect(document.activeElement).toBe(mockButton1);
    });

    it('should wrap to first item when Tab is pressed on last item (focus trap)', () => {
      mockButton3.focus();
      expect(document.activeElement).toBe(mockButton3);

      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: false });
      component['handleKeyDown'](event);

      // Should wrap to first item (focus trap)
      expect(document.activeElement).toBe(mockButton1);
    });

    it('should wrap to last item when Shift+Tab is pressed on first item (focus trap)', () => {
      mockButton1.focus();
      expect(document.activeElement).toBe(mockButton1);

      const event = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true });
      component['handleKeyDown'](event);

      // Should wrap to last item (focus trap)
      expect(document.activeElement).toBe(mockButton3);
    });
  });

  describe('Focus management', () => {
    it('should get all focusable items', async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const itemsSection = compiled.querySelector('.actee-dropover__items');

      const button1 = document.createElement('button');
      const button2 = document.createElement('button');
      const disabledButton = document.createElement('button');
      disabledButton.disabled = true;

      itemsSection?.appendChild(button1);
      itemsSection?.appendChild(button2);
      itemsSection?.appendChild(disabledButton);

      const focusableItems = component['getFocusableItems']();

      // Should get only non-disabled buttons
      expect(focusableItems.length).toBe(2);
      expect(focusableItems).toContain(button1);
      expect(focusableItems).toContain(button2);
      expect(focusableItems).not.toContain(disabledButton);
    });

    it('should skip disabled items when navigating', () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const itemsSection = compiled.querySelector('.actee-dropover__items');

      const button1 = document.createElement('button');
      const disabledButton = document.createElement('button');
      disabledButton.disabled = true;
      const button2 = document.createElement('button');

      itemsSection?.appendChild(button1);
      itemsSection?.appendChild(disabledButton);
      itemsSection?.appendChild(button2);

      button1.focus();
      expect(document.activeElement).toBe(button1);

      const event = new KeyboardEvent('keydown', { key: 'ArrowDown' });
      component['handleKeyDown'](event);

      // Should skip disabled button and go to button2
      expect(document.activeElement).toBe(button2);
    });
  });

  describe('Typeahead search', () => {
    let mockButton1: HTMLButtonElement;
    let mockButton2: HTMLButtonElement;
    let mockButton3: HTMLButtonElement;

    beforeEach(async () => {
      const compiled = fixture.nativeElement as HTMLElement;
      const itemsSection = compiled.querySelector('.actee-dropover__items');

      mockButton1 = document.createElement('button');
      mockButton1.textContent = 'Administratif (y compris bureaux)';
      mockButton2 = document.createElement('button');
      mockButton2.textContent = 'Alimentation en eau';
      mockButton3 = document.createElement('button');
      mockButton3.textContent = "Bâtiment d'usine";

      itemsSection?.appendChild(mockButton1);
      itemsSection?.appendChild(mockButton2);
      itemsSection?.appendChild(mockButton3);

      await fixture.whenStable();
    });

    it('should focus first matching item when typing a single character', async () => {
      mockButton1.focus();

      const event = new KeyboardEvent('keydown', { key: 'b' });
      component['handleKeyDown'](event);
      await fixture.whenStable();

      expect(document.activeElement).toBe(mockButton3);
    });

    it('should focus first matching item when typing multiple characters quickly', async () => {
      mockButton1.focus();

      // Taper 'a' - devrait correspondre à Administratif (premier)
      component['handleKeyDown'](new KeyboardEvent('keydown', { key: 'a' }));
      await fixture.whenStable();
      expect(
        document.activeElement,
        "après 'a', devrait correspondre à Administratif",
      ).toBe(mockButton1);

      // Taper 'l' rapidement - la requête est maintenant 'al'
      component['handleKeyDown'](new KeyboardEvent('keydown', { key: 'l' }));
      await fixture.whenStable();
      expect(
        document.activeElement,
        "après 'al', devrait correspondre à Alimentation en eau",
      ).toBe(mockButton2);

      // Taper 'i' rapidement - la requête est maintenant 'ali'
      component['handleKeyDown'](new KeyboardEvent('keydown', { key: 'i' }));
      await fixture.whenStable();
      expect(
        document.activeElement,
        "après 'ali', devrait toujours être Alimentation en eau",
      ).toBe(mockButton2);
    });

    it('should ignore non-printable characters', async () => {
      mockButton1.focus();

      const event = new KeyboardEvent('keydown', { key: 'Shift' });
      component['handleKeyDown'](event);
      await fixture.whenStable();

      // Devrait toujours être sur mockButton1
      expect(document.activeElement).toBe(mockButton1);
    });

    it('should handle case-insensitive search', async () => {
      mockButton1.focus();

      const event = new KeyboardEvent('keydown', { key: 'B' });
      component['handleKeyDown'](event);
      await fixture.whenStable();

      expect(document.activeElement).toBe(mockButton3);
    });

    it('should not change focus if no match found', async () => {
      mockButton1.focus();

      const event = new KeyboardEvent('keydown', { key: 'z' });
      component['handleKeyDown'](event);
      await fixture.whenStable();

      // Devrait toujours être sur mockButton1
      expect(document.activeElement).toBe(mockButton1);
    });

    it('should match accented characters with non-accented input', async () => {
      // Ajouter un bouton avec accent
      const compiled = fixture.nativeElement as HTMLElement;
      const itemsSection = compiled.querySelector('.actee-dropover__items');
      const accentedButton = document.createElement('button');
      accentedButton.textContent = 'École';
      itemsSection?.appendChild(accentedButton);
      await fixture.whenStable();

      mockButton1.focus();

      // Taper 'e' devrait correspondre à 'École'
      const event = new KeyboardEvent('keydown', { key: 'e' });
      component['handleKeyDown'](event);
      await fixture.whenStable();

      expect(document.activeElement).toBe(accentedButton);
    });

    it('should match non-accented characters with accented input', async () => {
      // Ajouter un bouton sans accent au début
      const compiled = fixture.nativeElement as HTMLElement;
      const itemsSection = compiled.querySelector('.actee-dropover__items');
      const equipementButton = document.createElement('button');
      equipementButton.textContent = 'Equipement sportif';
      itemsSection?.appendChild(equipementButton);
      await fixture.whenStable();

      mockButton1.focus();

      // Taper 'é' devrait correspondre à 'Equipement sportif' (sans accent)
      // Car 'é' normalisé = 'e' et 'Equipement' normalisé commence par 'e'
      const event = new KeyboardEvent('keydown', { key: 'é' });
      component['handleKeyDown'](event);
      await fixture.whenStable();

      expect(document.activeElement).toBe(equipementButton);
    });
  });
});
