import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { EditBannerComponent } from './edit-banner.component';

describe('EditBannerComponent', () => {
  const setup = async () => {
    TestBed.configureTestingModule({
      imports: [EditBannerComponent],
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: true }],
    });
    const fixture = TestBed.createComponent(EditBannerComponent);
    fixture.componentRef.setInput('saveState', 'idle');
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  it('should explain that changes are saved directly', async () => {
    const element = await setup();

    expect(element.textContent).toContain(
      'Vous êtes en mode Édition. Les modifications sont enregistrées directement dans le tableau.',
    );
  });

  it('should display the save state indicator', async () => {
    const element = await setup();

    expect(element.querySelector('ipper-save-state-indicator')?.textContent).toContain(
      'Aucun changement enregistré.',
    );
  });

  it('should not offer a close button', async () => {
    const element = await setup();

    expect(element.querySelector('button')).toBeNull();
  });
});
