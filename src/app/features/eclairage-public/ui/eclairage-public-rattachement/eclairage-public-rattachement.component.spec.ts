import { signal } from '@angular/core';
import { ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { screen } from '@testing-library/angular';
import { EclairagePublicFacade } from '@features/eclairage-public/eclairage-public.facade';
import { EclairagePublicRattachementComponent } from './eclairage-public-rattachement.component';

describe('EclairagePublicRattachementComponent', () => {
  const setup = async (count: number) => {
    const facade = { metersCount: signal(count), goToMeters: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: EclairagePublicFacade, useValue: facade },
      ],
    });
    await TestBed.createComponent(EclairagePublicRattachementComponent).whenStable();
    return facade;
  };

  it.each([
    [1, "1 compteur rattaché à l'éclairage public"],
    [5, "5 compteurs rattachés à l'éclairage public"],
  ])('should agree the title with %i meter(s)', async (count, title) => {
    await setup(count);
    expect(screen.getByRole('heading', { level: 3 }).textContent?.trim()).toBe(title);
  });

  it('should open the list of meters', async () => {
    const facade = await setup(2);
    screen.getByRole('button', { name: /Voir mes compteurs d'éclairage public/ }).click();
    expect(facade.goToMeters).toHaveBeenCalledOnce();
  });
});
