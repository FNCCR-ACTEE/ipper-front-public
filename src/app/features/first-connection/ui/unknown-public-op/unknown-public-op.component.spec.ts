import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import { WritableSignal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { OP } from '@domains/op/op.models';
import { getHeading } from '@testing/test-helpers';
import type { Mock } from 'vitest';
import {
  buildMockFacade,
  MOCK_PUBLIC_OP_EXTERNAL,
  MockTunnelFacade,
} from '../../models/first-connection-tunnel.mock';
import { FirstConnectionTunnelFacade } from '../../first-connection-tunnel.facade';
import { UnknownPublicOpComponent } from './unknown-public-op.component';

/** Valeur affichée dans le bloc « Organisme détecté » pour le libellé donné. */
function getOpValue(element: HTMLElement, label: string): string | undefined {
  const row = Array.from(element.querySelectorAll('.op-description')).find(
    (r) => r.querySelector('.op-field')?.textContent?.trim() === label,
  );
  return row?.querySelector('.op-value')?.textContent?.trim();
}

describe('UnknownPublicOpComponent', () => {
  let fixture: ComponentFixture<UnknownPublicOpComponent>;
  let nativeEl: HTMLElement;
  let facade: MockTunnelFacade;
  let sendUnknownPublicOpRequest: Mock<() => Promise<void>>;

  beforeEach(async () => {
    facade = buildMockFacade({
      journeyType: 'public_op_external',
      op: MOCK_PUBLIC_OP_EXTERNAL,
    });
    sendUnknownPublicOpRequest = vi
      .fn<() => Promise<void>>()
      .mockResolvedValue(undefined);
    facade.sendUnknownPublicOpRequest = sendUnknownPublicOpRequest;

    await TestBed.configureTestingModule({
      imports: [UnknownPublicOpComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        { provide: FirstConnectionTunnelFacade, useValue: facade },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UnknownPublicOpComponent);
    await fixture.whenStable();
    nativeEl = fixture.nativeElement;
  });

  async function setStatus(status: 'none' | 'pending' | 'refused'): Promise<void> {
    facade.unknownPublicOpDemandeStatus.set(status);
    await fixture.whenStable();
  }

  const badgeText = (): string | undefined =>
    nativeEl.querySelector('actee-badge')?.textContent?.trim();
  const subtitleText = (): string | undefined =>
    nativeEl.querySelector('h1 + p')?.textContent?.trim();

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('content display', () => {
    it('should display the title', () => {
      expect(getHeading(nativeEl, 1)?.textContent?.trim()).toBe(
        'Votre organisme n’est pas encore référencé',
      );
    });

    it('should display the detected organization name', () => {
      expect(getOpValue(nativeEl, 'Organisation')).toBe(MOCK_PUBLIC_OP_EXTERNAL.nom);
    });
  });

  describe('demande status', () => {
    it('should invite to send a request when no request has been sent', () => {
      expect(badgeText()).toBe('Action requise');
      expect(subtitleText()).toContain(
        'Nous avons bien identifié votre organisme comme une structure publique',
      );
      expect(nativeEl.querySelector('actee-infobox')).toBeNull();

      const button = fixture.debugElement.query(By.css('button[acteeButton]'));
      expect(button.nativeElement.textContent).toContain('Envoyer une demande');
      button.triggerEventHandler('click', null);

      expect(sendUnknownPublicOpRequest).toHaveBeenCalledTimes(1);
    });

    it('should show the transmitted state without any button when the request is pending', async () => {
      await setStatus('pending');

      expect(badgeText()).toBe('En cours de traitement');
      expect(subtitleText()).toContain('Notre équipe vérifie vos informations.');
      expect(nativeEl.querySelector('actee-infobox')?.textContent).toContain(
        'Votre demande a été envoyée au support',
      );
      expect(nativeEl.querySelector('button')).toBeNull();
    });

    it('should show the refused state and resend the request', async () => {
      await setStatus('refused');

      expect(badgeText()).toBe('Demande refusée');
      expect(subtitleText()).toContain(
        'Notre équipe n’a pas pu confirmer votre mission.',
      );
      expect(nativeEl.querySelector('actee-infobox')?.textContent).toContain(
        'Votre demande a été refusée par notre équipe support.',
      );

      const button = fixture.debugElement.query(By.css('actee-infobox button'));
      expect(button.nativeElement.textContent).toContain('Renvoyer une demande');
      button.triggerEventHandler('click', null);

      expect(sendUnknownPublicOpRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe('reactivity', () => {
    it('should update when op changes', async () => {
      const updatedOp: OP = { ...MOCK_PUBLIC_OP_EXTERNAL, nom: 'NOUVEAU MINISTERE' };
      (facade.op as WritableSignal<OP | null>).set(updatedOp);
      await fixture.whenStable();

      expect(getOpValue(nativeEl, 'Organisation')).toBe('NOUVEAU MINISTERE');
    });
  });
});
