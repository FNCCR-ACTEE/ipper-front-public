import { ComponentFixture, TestBed } from '@angular/core/testing';
import { testProviders } from '@testing/ds-test-helpers';
import { IconStatusComponent } from '@shared/components/icons/icon-status/icon-status.component';

describe('IconStatusComponent', () => {
  let fixture: ComponentFixture<IconStatusComponent>;
  let component: IconStatusComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [...testProviders],
    });
    fixture = TestBed.createComponent(IconStatusComponent);
    component = fixture.componentInstance;
  });

  it('should create', async () => {
    fixture.componentRef.setInput('name', 'missing');
    await fixture.whenStable();

    expect(component).toBeTruthy();
  });

  describe('name input', () => {
    it('should generate correct iconPath for missing', async () => {
      fixture.componentRef.setInput('name', 'missing');
      await fixture.whenStable();

      expect(component['iconPath'](), 'iconPath should contain missing').toBe(
        'assets/data-status-icons/data-status-missing.svg',
      );
    });

    it('should generate correct iconPath for verified', async () => {
      fixture.componentRef.setInput('name', 'verified');
      await fixture.whenStable();

      expect(component['iconPath'](), 'iconPath should contain verified').toBe(
        'assets/data-status-icons/data-status-verified.svg',
      );
    });

    it('should render img element', async () => {
      fixture.componentRef.setInput('name', 'missing');
      await fixture.whenStable();

      const imgElement = fixture.nativeElement.querySelector('img');
      expect(imgElement, 'Should render img element').toBeTruthy();
    });
  });

  describe('size input', () => {
    it('should use default size of 1.5rem', async () => {
      fixture.componentRef.setInput('name', 'missing');
      await fixture.whenStable();

      expect(component.size(), 'Default size should be 1.5rem').toBe('1.5rem');
    });

    it('should apply custom size when provided', async () => {
      fixture.componentRef.setInput('name', 'missing');
      fixture.componentRef.setInput('size', '3rem');
      await fixture.whenStable();

      expect(component.size(), 'Custom size should be applied').toBe('3rem');
    });

    it('should apply size to host element', async () => {
      fixture.componentRef.setInput('name', 'missing');
      fixture.componentRef.setInput('size', '2rem');
      await fixture.whenStable();

      const hostElement = fixture.nativeElement as HTMLElement;
      expect(hostElement.style.width, 'Host width should match size').toBe('2rem');
      expect(hostElement.style.height, 'Host height should match size').toBe('2rem');
    });
  });

  describe('accessibility', () => {
    it('should have empty alt attribute (decorative icons)', async () => {
      fixture.componentRef.setInput('name', 'missing');
      await fixture.whenStable();

      const imgElement = fixture.nativeElement.querySelector('img');
      if (imgElement) {
        expect(imgElement.alt, 'Image should have empty alt (decorative)').toBe('');
      }
    });
  });

  describe('all status types', () => {
    it('should render for all status types', async () => {
      const statusTypes = ['missing', 'verified'];

      for (const name of statusTypes) {
        fixture.componentRef.setInput('name', name);
        await fixture.whenStable();

        const imgElement = fixture.nativeElement.querySelector('img');
        expect(imgElement, `Should render img for ${name}`).toBeTruthy();

        expect(component['iconPath'](), `iconPath should contain ${name}`).toBe(
          `assets/data-status-icons/data-status-${name}.svg`,
        );
      }
    });
  });

  describe('component inputs', () => {
    it('should accept name input', async () => {
      fixture.componentRef.setInput('name', 'missing');
      await fixture.whenStable();

      expect(component.name(), 'name input should be set').toBe('missing');
    });

    it('should accept size input', async () => {
      fixture.componentRef.setInput('name', 'missing');
      fixture.componentRef.setInput('size', '4rem');
      await fixture.whenStable();

      expect(component.size(), 'size input should be set').toBe('4rem');
    });
  });
});
