import { provideZonelessChangeDetection, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { ModalService } from '@shared/components/modal/modal.service';
import {
  RevokeApiKeyModalComponent,
  RevokeApiKeyModalData,
} from './revoke-api-key-modal.component';

async function renderModal(data: RevokeApiKeyModalData): Promise<HTMLElement> {
  const { fixture } = await render(RevokeApiKeyModalComponent, {
    providers: [
      provideZonelessChangeDetection(),
      { provide: ModalService, useValue: { close: vi.fn(), data: signal(data) } },
    ],
  });
  await fixture.whenStable();
  return screen.getByText(/Vous êtes sur le point de révoquer/, { selector: 'p' });
}

describe('RevokeApiKeyModalComponent', () => {
  it('décrit une clé interne et met le nom en gras', async () => {
    const description = await renderModal({ name: 'Lauréat' });

    expect(description).toHaveTextContent(
      "Vous êtes sur le point de révoquer l'accès à la clé Lauréat. Cette action est irréversible.",
    );
    expect(description.querySelector('strong')).toHaveTextContent('Lauréat');
  });

  it('décrit une clé de collectivité et met le nom en gras', async () => {
    const description = await renderModal({ name: 'Reporting', organisme: 'Vincennes' });

    expect(description).toHaveTextContent(
      "Vous êtes sur le point de révoquer l'accès à la clé Reporting de Vincennes. Cette action est irréversible.",
    );
    expect(description.querySelector('strong')).toHaveTextContent('Reporting');
  });
});
