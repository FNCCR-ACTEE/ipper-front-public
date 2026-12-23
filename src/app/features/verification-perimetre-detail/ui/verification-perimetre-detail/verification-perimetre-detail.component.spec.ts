import { provideZonelessChangeDetection, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { within } from '@testing-library/angular';
import { VERIFICATION_DETAIL_FIXTURE } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.fixture';
import { VerificationPerimetreDetail } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.models';
import { getVerificationStatutOption } from '@domains/admin/declarations-op-enfants/declarations-op-enfants.utils';
import { VerificationPerimetreDetailFacade } from '../../verification-perimetre-detail.facade';
import {
  PERIMETRE_KINDS,
  PerimetreKind,
  VerificationEnfantView,
} from '../../verification-perimetre-detail.model';
import { VerificationPerimetreDetailComponent } from './verification-perimetre-detail.component';

const ENFANTS: VerificationEnfantView[] = [
  {
    siren: '214900023',
    nom: "Commune d'Allonnes",
    label: "Commune d'Allonnes",
    diff: 'ajoute',
  },
  {
    siren: '214900015',
    nom: 'Commune de Saumur',
    label: 'Commune de Saumur',
    diff: 'conserve',
  },
];
const ENFANTS_ACTUELS: VerificationEnfantView[] = [
  {
    siren: '214900015',
    nom: 'Commune de Saumur',
    label: 'Commune de Saumur',
    diff: 'conserve',
  },
  { siren: '214900031', nom: null, label: 'SIREN non référencé', diff: 'retire' },
];

describe('VerificationPerimetreDetailComponent', () => {
  let fixture: ComponentFixture<VerificationPerimetreDetailComponent>;
  const detail = signal<VerificationPerimetreDetail | null>(VERIFICATION_DETAIL_FIXTURE);
  const isLoading = signal(false);
  const hasError = signal(false);
  const isAVerifier = signal(true);
  const canVerify = signal(true);
  const verifier = vi.fn().mockName('VerificationPerimetreDetailFacade.verifier');
  const copyPerimetre = vi
    .fn()
    .mockName('VerificationPerimetreDetailFacade.copyPerimetre');
  const exportPerimetreCsv = vi
    .fn()
    .mockName('VerificationPerimetreDetailFacade.exportPerimetreCsv');
  const enfants = signal<VerificationEnfantView[]>(ENFANTS);

  const element = (): HTMLElement => fixture.nativeElement;
  const actionButton = (): HTMLButtonElement =>
    within(element()).getByRole('button', {
      name: /^(Marquer comme vérifié|Demande vérifiée)$/,
    });
  const listItems = (regionName: RegExp): string[] =>
    within(within(element()).getByRole('region', { name: regionName }))
      .getAllByRole('listitem')
      .map((li) =>
        [
          li.className,
          ...Array.from(li.children, (child) => child.textContent?.trim()).filter(
            Boolean,
          ),
        ].join('|'),
      );

  beforeEach(async () => {
    detail.set(VERIFICATION_DETAIL_FIXTURE);
    isLoading.set(false);
    hasError.set(false);
    isAVerifier.set(true);
    canVerify.set(true);
    enfants.set(ENFANTS);
    verifier.mockClear();
    copyPerimetre.mockClear();
    exportPerimetreCsv.mockClear();

    TestBed.configureTestingModule({
      imports: [VerificationPerimetreDetailComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: VerificationPerimetreDetailFacade,
          useValue: {
            detail,
            isLoading,
            hasError,
            isVerifying: signal(false),
            opNom: signal('CA Saumur Val de Loire'),
            statut: signal(getVerificationStatutOption('a_verifier')),
            isAVerifier,
            declarant: signal('Dupont Jeanne'),
            sourceLabel: signal('Import membre'),
            enfants,
            enfantsActuels: signal(ENFANTS_ACTUELS),
            nbAjoutes: signal(1),
            nbRetires: signal(1),
            nbAjoutesLabel: signal('1 collectivité ajoutée'),
            nbRetiresLabel: signal('1 collectivité retirée'),
            canVerify,
            enfantsOf: (kind: PerimetreKind) =>
              kind === PERIMETRE_KINDS.CONFIRME ? enfants() : ENFANTS_ACTUELS,
            verifier,
            copyPerimetre,
            exportPerimetreCsv,
          },
        },
      ],
    });
    fixture = TestBed.createComponent(VerificationPerimetreDetailComponent);
    await fixture.whenStable();
  });

  it('should display the OP parent, the declarant and the status', () => {
    expect(within(element()).getByRole('heading', { level: 1 }).textContent).toBe(
      'CA Saumur Val de Loire',
    );
    expect(element().textContent).toContain('200 000 172');
    expect(element().textContent).toContain('Dupont Jeanne');
    expect(element().textContent).toContain('jeanne.dupont@saumur.fr');
    expect(element().textContent).toContain('26/10/2026');
    expect(element().textContent).toContain('Import membre');
    expect(element().textContent).toContain('À vérifier');
  });

  it('should list both perimeters with the added and removed children flagged', () => {
    expect(listItems(/^Périmètre confirmé/)).toEqual([
      "enfant enfant--ajoute|Ajoutée :|Commune d'Allonnes|214 900 023",
      'enfant enfant--conserve|Commune de Saumur|214 900 015',
    ]);
    expect(listItems(/^Périmètre précédent/)).toEqual([
      'enfant enfant--conserve|Commune de Saumur|214 900 015',
      'enfant enfant--retire|Retirée :|SIREN non référencé|214 900 031',
    ]);
    expect(element().textContent).toContain('1 collectivité ajoutée');
    expect(element().textContent).toContain('1 collectivité retirée');
  });

  it('should mark the request as verified', () => {
    const button = actionButton();

    expect(button.textContent?.trim()).toBe('Marquer comme vérifié');
    expect(button.disabled).toBe(false);
    button.click();
    expect(verifier).toHaveBeenCalledTimes(1);
  });

  it('should disable the action once verified or without permission', async () => {
    isAVerifier.set(false);
    await fixture.whenStable();
    expect(actionButton().textContent?.trim()).toBe('Demande vérifiée');
    expect(actionButton().disabled).toBe(true);

    isAVerifier.set(true);
    canVerify.set(false);
    await fixture.whenStable();
    expect(actionButton().disabled).toBe(true);
  });

  it('should copy or export each perimeter', () => {
    const confirme = within(element()).getByRole('region', {
      name: /^Périmètre confirmé/,
    });
    const precedent = within(element()).getByRole('region', {
      name: /^Périmètre précédent/,
    });

    within(confirme)
      .getByRole('button', { name: 'Copier le périmètre confirmé' })
      .click();
    expect(copyPerimetre).toHaveBeenLastCalledWith('confirme');
    within(confirme)
      .getByRole('button', { name: 'Exporter le périmètre confirmé en CSV' })
      .click();
    expect(exportPerimetreCsv).toHaveBeenLastCalledWith('confirme');

    within(precedent)
      .getByRole('button', { name: 'Copier le périmètre précédent' })
      .click();
    expect(copyPerimetre).toHaveBeenLastCalledWith('precedent');
    within(precedent)
      .getByRole('button', { name: 'Exporter le périmètre précédent en CSV' })
      .click();
    expect(exportPerimetreCsv).toHaveBeenLastCalledWith('precedent');
  });

  it('should disable the copy and export of an empty perimeter', async () => {
    enfants.set([]);
    await fixture.whenStable();
    const confirme = within(element()).getByRole('region', {
      name: /^Périmètre confirmé/,
    });
    const precedent = within(element()).getByRole('region', {
      name: /^Périmètre précédent/,
    });

    expect(
      within(confirme).getByRole<HTMLButtonElement>('button', {
        name: 'Copier le périmètre confirmé',
      }).disabled,
    ).toBe(true);
    expect(
      within(confirme).getByRole<HTMLButtonElement>('button', {
        name: 'Exporter le périmètre confirmé en CSV',
      }).disabled,
    ).toBe(true);
    expect(
      within(precedent).getByRole<HTMLButtonElement>('button', {
        name: 'Copier le périmètre précédent',
      }).disabled,
    ).toBe(false);
  });

  it('should show a spinner while loading and an error when the request is unknown', async () => {
    isLoading.set(true);
    await fixture.whenStable();
    expect(element().querySelector('actee-spinner')).not.toBeNull();

    isLoading.set(false);
    hasError.set(true);
    await fixture.whenStable();
    expect(element().textContent).toContain(
      'Impossible de charger cette demande de vérification.',
    );
  });
});
