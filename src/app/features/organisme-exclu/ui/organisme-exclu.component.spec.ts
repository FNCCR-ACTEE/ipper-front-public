import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { signal, WritableSignal } from '@angular/core';
import { OrganismeExclu } from '@domains/authentication/authentication.models';
import { getHeading } from '@testing/test-helpers';
import { OrganismeExcluFacade } from '../organisme-exclu.facade';
import { OrganismeExcluComponent } from './organisme-exclu.component';

const ORGANISME: OrganismeExclu = {
  siren: '130005457',
  nom: 'UNIVERSITE DE STRASBOURG',
  email: 'jean.dupont@unistra.fr',
  logoutUrl: 'https://proconnect.gouv.fr/session/end?id_token_hint=abc',
  message: "Votre organisme n'a pas accès à IPPER.",
};

describe('OrganismeExcluComponent', () => {
  let fixture: ComponentFixture<OrganismeExcluComponent>;
  let nativeEl: HTMLElement;
  let organisme: WritableSignal<OrganismeExclu | null>;

  beforeEach(async () => {
    organisme = signal<OrganismeExclu | null>(ORGANISME);
    await TestBed.configureTestingModule({
      imports: [OrganismeExcluComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: OrganismeExcluFacade,
          useValue: { organisme },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OrganismeExcluComponent);
    await fixture.whenStable();
    nativeEl = fixture.nativeElement;
  });

  it('should display the IPPER logo as the page heading', () => {
    const logo = getHeading(nativeEl, 1)?.querySelector('img');

    expect(logo?.getAttribute('alt')).toBe('IPPER');
    expect(logo?.getAttribute('src')).toContain('images/logo.svg');
  });

  it('should display the title', () => {
    expect(getHeading(nativeEl, 2)?.textContent?.trim()).toBe(
      'Votre organisme n’a pas encore accès à IPPER',
    );
  });

  it('should display the detected organisme', () => {
    const badge = nativeEl.querySelector('actee-badge')?.textContent;

    expect(badge).toContain('UNIVERSITE DE STRASBOURG');
    expect(badge).toContain('SIREN 130 005 457');
  });

  it('should display only the SIREN when the organisme has no name', async () => {
    organisme.set({ ...ORGANISME, nom: null });
    await fixture.whenStable();

    const badge = nativeEl.querySelector('actee-badge');

    expect(badge?.querySelector('strong')).toBeNull();
    expect(badge?.textContent).not.toContain('•');
    expect(badge?.textContent?.trim()).toBe('SIREN 130 005 457');
  });

  it('should display the account email in the header', () => {
    expect(
      nativeEl.querySelector('.organisme-exclu-account span')?.textContent?.trim(),
    ).toBe('jean.dupont@unistra.fr');
  });

  it('should point the header logout link to the identity provider logout url', () => {
    const link = nativeEl.querySelector<HTMLAnchorElement>(
      '.organisme-exclu-account a[acteeLink]',
    );

    expect(link?.textContent?.trim()).toBe('Se déconnecter');
    expect(link?.getAttribute('href')).toBe(ORGANISME.logoutUrl);
  });

  it('should point the "another account" link to the identity provider logout url', () => {
    const link = nativeEl.querySelector<HTMLAnchorElement>('.ipper-logout a[acteeLink]');

    expect(link?.textContent?.trim()).toBe('Se connecter avec un autre compte');
    expect(link?.getAttribute('href')).toBe(ORGANISME.logoutUrl);
  });

  it('should send both links to the login page when there is no logout url', async () => {
    organisme.set({ ...ORGANISME, logoutUrl: null });
    await fixture.whenStable();

    const links = nativeEl.querySelectorAll<HTMLAnchorElement>('a[acteeLink]');

    expect(links).toHaveLength(2);
    links.forEach((link) => expect(link.getAttribute('href')).toBe('/login'));
  });
});
