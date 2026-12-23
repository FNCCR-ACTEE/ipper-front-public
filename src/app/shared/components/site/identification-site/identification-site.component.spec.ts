import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { inputBinding, signal } from '@angular/core';
import { FieldTree, form } from '@angular/forms/signals';

import type { Usage } from '@shared/tools/usages.utils';
import { Usages } from '@shared/tools/usages.utils';
import { SiteFormModel } from '@domains/sites/site-creation.models';
import { INITIAL_SITE_MODEL } from '@domains/sites/site-creation.schema';
import { IdentificationSiteComponent } from './identification-site.component';

describe('IdentificationSiteComponent', () => {
  let component: IdentificationSiteComponent;
  let fixture: ComponentFixture<IdentificationSiteComponent>;
  let siteForm: FieldTree<SiteFormModel>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IdentificationSiteComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
      ],
    }).compileComponents();

    siteForm = TestBed.runInInjectionContext(() =>
      form(
        signal<SiteFormModel>({ ...INITIAL_SITE_MODEL, parcelles: ['940800000C0051'] }),
      ),
    );
    fixture = TestBed.createComponent(IdentificationSiteComponent, {
      bindings: [
        inputBinding('form', () => siteForm),
        inputBinding('adresseOptions', () => []),
      ],
    });
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('parcelles property', () => {
    it('should expose the parcelles of the form', () => {
      expect(component['parcelles']()).toEqual(['940800000C0051']);
    });
  });

  describe('form fields', () => {
    it('should reflect form changes', () => {
      // Arrange
      const testNom = 'Site de test';
      const testUsage: Usage = 'ecole';

      // Act
      siteForm.nom().value.set(testNom);
      siteForm.usagePrincipal().value.set(testUsage);

      // Assert
      expect(component.form().nom().value()).toBe(testNom);
      expect(component.form().usagePrincipal().value()).toBe(testUsage);
    });
  });

  describe('usageOptions', () => {
    it('should expose the usage options', () => {
      const labels = component['usageOptions'].map((option) => option.label);
      expect(labels).toContain(Usages.mairie);
      expect(labels).toContain(Usages.ecole);
      expect(labels).toContain(Usages.lycee);
    });
  });

  describe('gotToDefinitonParcelles', () => {
    it('should emit goBack event', () => {
      // Arrange
      let emitted = false;
      const subscription = component.goBack.subscribe(() => {
        emitted = true;
      });

      // Act
      component.gotToDefinitonParcelles();

      // Assert
      expect(emitted).toBe(true);

      // Cleanup
      subscription.unsubscribe();
    });
  });

  describe('adresseUpdateRequired', () => {
    const selector = '[data-test="adresse-update-required"]';

    it('should not display the update message by default', async () => {
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector(selector)).toBeNull();
    });

    it('should display the update message when the address must be reselected', async () => {
      // Act
      const updateFixture = TestBed.createComponent(IdentificationSiteComponent, {
        bindings: [
          inputBinding('form', () => siteForm),
          inputBinding('adresseOptions', () => []),
          inputBinding('adresseUpdateRequired', () => true),
        ],
      });
      await updateFixture.whenStable();

      // Assert
      expect(updateFixture.nativeElement.querySelector(selector)?.textContent).toContain(
        "Suite aux modifications, l'adresse principale de votre site",
      );
    });
  });
});
