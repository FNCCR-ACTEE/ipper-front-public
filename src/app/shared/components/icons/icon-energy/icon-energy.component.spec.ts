import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { IconEnergyComponent } from '@shared/components/icons/icon-energy/icon-energy.component';

describe('IconEnergyComponent', () => {
  let fixture: ComponentFixture<IconEnergyComponent>;
  let component: IconEnergyComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...testProviders],
    });
    fixture = TestBed.createComponent(IconEnergyComponent);
    component = fixture.componentInstance;
  });

  it('should create', async () => {
    fixture.componentRef.setInput('name', 'electricite');
    await fixture.whenStable();

    expect(component).toBeTruthy();
  });

  describe('name input', () => {
    it('should generate correct iconPath for electricity', async () => {
      fixture.componentRef.setInput('name', 'electricite');
      await fixture.whenStable();

      expect(component['iconPath'](), 'iconPath should contain electricite').toBe(
        'assets/icons-energy/electricite.svg',
      );
    });

    it('should generate correct iconPath for gas', async () => {
      fixture.componentRef.setInput('name', 'gaz');
      await fixture.whenStable();

      expect(component['iconPath'](), 'iconPath should contain gaz').toBe(
        'assets/icons-energy/gaz.svg',
      );
    });

    it('should generate correct iconPath for district-heating', async () => {
      fixture.componentRef.setInput('name', 'rcu');
      await fixture.whenStable();

      expect(component['iconPath'](), 'iconPath should contain rcu').toBe(
        'assets/icons-energy/rcu.svg',
      );
    });

    it('should render img element', async () => {
      fixture.componentRef.setInput('name', 'electricite');
      await fixture.whenStable();

      const imgElement = fixture.nativeElement.querySelector('img');
      expect(imgElement, 'Should render img element').toBeTruthy();
    });
  });

  describe('size input', () => {
    it('should use default size of 1.5rem', async () => {
      fixture.componentRef.setInput('name', 'gaz');
      await fixture.whenStable();

      expect(component.size(), 'Default size should be 1.5rem').toBe('1.5rem');
    });

    it('should apply custom size when provided', async () => {
      fixture.componentRef.setInput('name', 'gaz');
      fixture.componentRef.setInput('size', '3rem');
      await fixture.whenStable();

      expect(component.size(), 'Custom size should be applied').toBe('3rem');
    });

    it('should apply size to host element', async () => {
      fixture.componentRef.setInput('name', 'electricite');
      fixture.componentRef.setInput('size', '2rem');
      await fixture.whenStable();

      const hostElement = fixture.nativeElement as HTMLElement;
      expect(hostElement.style.width, 'Host width should match size').toBe('2rem');
      expect(hostElement.style.height, 'Host height should match size').toBe('2rem');
    });
  });

  describe('accessibility', () => {
    it('should have empty alt attribute (decorative icons)', async () => {
      fixture.componentRef.setInput('name', 'electricite');
      await fixture.whenStable();

      const imgElement = fixture.nativeElement.querySelector('img');
      if (imgElement) {
        expect(imgElement.alt, 'Image should have empty alt (decorative)').toBe('');
      }
    });
  });

  describe('all energy types', () => {
    it('should render for all energy types', async () => {
      const energyTypes = [
        'electricite',
        'gaz',
        'gaz_naturel',
        'bois',
        'pellets',
        'rcu',
        'rfu',
        'fioul_domestique',
        'propane',
        'charbon',
      ];

      for (const name of energyTypes) {
        fixture.componentRef.setInput('name', name);
        await fixture.whenStable();

        const imgElement = fixture.nativeElement.querySelector('img');
        expect(imgElement, `Should render img for ${name}`).toBeTruthy();

        expect(component['iconPath'](), `iconPath should contain ${name}`).toBe(
          `assets/icons-energy/${name}.svg`,
        );
      }
    });
  });

  describe('component inputs', () => {
    it('should accept name input', async () => {
      fixture.componentRef.setInput('name', 'electricite');
      await fixture.whenStable();

      expect(component.name(), 'name input should be set').toBe('electricite');
    });

    it('should accept size input', async () => {
      fixture.componentRef.setInput('name', 'gaz');
      fixture.componentRef.setInput('size', '4rem');
      await fixture.whenStable();

      expect(component.size(), 'size input should be set').toBe('4rem');
    });
  });
});
