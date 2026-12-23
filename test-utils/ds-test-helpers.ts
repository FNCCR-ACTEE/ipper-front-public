import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, ComponentFixtureAutoDetect } from '@angular/core/testing';

/**
 * Common providers for zoneless testing with auto-detect.
 * Use this in your TestBed configuration:
 *
 * ```typescript
 * TestBed.configureTestingModule({
 *   imports: [MyComponent],
 *   providers: [...testProviders],
 * });
 * ```
 */
export const testProviders = [
  provideZonelessChangeDetection(),
  { provide: ComponentFixtureAutoDetect, useValue: true },
];

// ============================================================================
// Sélecteurs orientés accessibilité
// ============================================================================

/**
 * Sélectionne un élément par son attribut `role`.
 * Retourne null si l'élément n'existe pas.
 */
export function getByRole<T extends HTMLElement>(fixture: ComponentFixture<unknown>, role: string): T | null {
  return fixture.nativeElement.querySelector(`[role="${role}"]`);
}

/**
 * Sélectionne un élément par son attribut `role`.
 * Throw une erreur explicite si l'élément n'existe pas.
 *
 * @example
 * const nav = getByRoleOrFail<HTMLElement>(fixture, 'navigation');
 */
export function getByRoleOrFail<T extends HTMLElement>(fixture: ComponentFixture<unknown>, role: string): T {
  const element = getByRole<T>(fixture, role);
  if (!element) {
    throw new Error(`Expected element with role="${role}" to exist but it was not found`);
  }
  return element;
}

/**
 * Sélectionne tous les éléments avec un attribut `role` donné.
 *
 * @example
 * const buttons = getAllByRole<HTMLButtonElement>(fixture, 'button');
 */
export function getAllByRole<T extends HTMLElement>(fixture: ComponentFixture<unknown>, role: string): T[] {
  return Array.from(fixture.nativeElement.querySelectorAll(`[role="${role}"]`));
}

/**
 * Sélectionne un élément par son attribut `aria-label`.
 * Retourne null si l'élément n'existe pas.
 */
export function getByAriaLabel<T extends HTMLElement>(fixture: ComponentFixture<unknown>, label: string): T | null {
  return fixture.nativeElement.querySelector(`[aria-label="${label}"]`);
}

/**
 * Sélectionne un élément par son attribut `aria-label`.
 * Throw une erreur explicite si l'élément n'existe pas.
 *
 * @example
 * const closeBtn = getByAriaLabelOrFail<HTMLButtonElement>(fixture, 'Fermer');
 */
export function getByAriaLabelOrFail<T extends HTMLElement>(fixture: ComponentFixture<unknown>, label: string): T {
  const element = getByAriaLabel<T>(fixture, label);
  if (!element) {
    throw new Error(`Expected element with aria-label="${label}" to exist but it was not found`);
  }
  return element;
}

// ============================================================================
// Sélecteurs courants
// ============================================================================

/**
 * Sélectionne le premier bouton de type "button".
 * Retourne null si l'élément n'existe pas.
 */
export function getButton(fixture: ComponentFixture<unknown>): HTMLButtonElement | null {
  return fixture.nativeElement.querySelector('button[type="button"]');
}

/**
 * Sélectionne le premier bouton de type "button".
 * Throw une erreur explicite si l'élément n'existe pas.
 *
 * @example
 * const button = getButtonOrFail(fixture);
 * button.click();
 */
export function getButtonOrFail(fixture: ComponentFixture<unknown>): HTMLButtonElement {
  const element = getButton(fixture);
  if (!element) {
    throw new Error('Expected button[type="button"] to exist but it was not found');
  }
  return element;
}

/**
 * Sélectionne le premier élément input.
 * Retourne null si l'élément n'existe pas.
 */
export function getInput(fixture: ComponentFixture<unknown>): HTMLInputElement | null {
  return fixture.nativeElement.querySelector('input');
}

/**
 * Sélectionne le premier élément input.
 * Throw une erreur explicite si l'élément n'existe pas.
 *
 * @example
 * const input = getInputOrFail(fixture);
 * input.focus();
 */
export function getInputOrFail(fixture: ComponentFixture<unknown>): HTMLInputElement {
  const element = getInput(fixture);
  if (!element) {
    throw new Error('Expected input to exist but it was not found');
  }
  return element;
}

/**
 * Sélectionne le premier élément textarea.
 * Retourne null si l'élément n'existe pas.
 */
export function getTextarea(fixture: ComponentFixture<unknown>): HTMLTextAreaElement | null {
  return fixture.nativeElement.querySelector('textarea');
}

/**
 * Sélectionne le premier élément textarea.
 * Throw une erreur explicite si l'élément n'existe pas.
 *
 * @example
 * const textarea = getTextareaOrFail(fixture);
 * textarea.focus();
 */
export function getTextareaOrFail(fixture: ComponentFixture<unknown>): HTMLTextAreaElement {
  const element = getTextarea(fixture);
  if (!element) {
    throw new Error('Expected textarea to exist but it was not found');
  }
  return element;
}

/**
 * Sélectionne l'élément contenant le texte projeté (.text-content).
 * Retourne null si l'élément n'existe pas.
 */
export function getTextContent(fixture: ComponentFixture<unknown>): HTMLElement | null {
  return fixture.nativeElement.querySelector('.text-content');
}

/**
 * Sélectionne l'élément contenant le texte projeté (.text-content).
 * Throw une erreur explicite si l'élément n'existe pas.
 *
 * @example
 * const text = getTextContentOrFail(fixture);
 * expect(text.textContent?.trim()).toBe('Mon texte');
 */
export function getTextContentOrFail(fixture: ComponentFixture<unknown>): HTMLElement {
  const element = getTextContent(fixture);
  if (!element) {
    throw new Error('Expected .text-content to exist but it was not found');
  }
  return element;
}
