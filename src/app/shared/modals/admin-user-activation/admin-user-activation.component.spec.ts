import { provideZonelessChangeDetection } from '@angular/core';
import { render, screen } from '@testing-library/angular';

import { ModalService } from '@shared/components/modal/modal.service';
import {
  AdminUserActivationComponent,
  AdminUserActivationData,
} from './admin-user-activation.component';

describe('AdminUserActivationComponent', () => {
  const CGU_WARNING = "Attention, ce membre n'a pas encore accepté de CGU";

  async function renderModal(data: AdminUserActivationData): Promise<void> {
    const modalService = new ModalService();
    modalService.data.set(data);
    const { fixture } = await render(AdminUserActivationComponent, {
      providers: [
        provideZonelessChangeDetection(),
        { provide: ModalService, useValue: modalService },
      ],
    });
    await fixture.whenStable();
  }

  it('should warn that the user has not accepted the CGU yet', async () => {
    // GIVEN a user who has not accepted the CGU
    await renderModal({ hasAcceptedCgu: false });

    // WHEN reading the confirmation modal
    // THEN the CGU warning is displayed
    expect(screen.getByText(CGU_WARNING)).toBeInTheDocument();
  });

  it('should not warn when the user has accepted the CGU', async () => {
    // GIVEN a user who has accepted the CGU
    await renderModal({ hasAcceptedCgu: true });

    // WHEN reading the confirmation modal
    // THEN no CGU warning is displayed
    expect(screen.queryByText(CGU_WARNING)).not.toBeInTheDocument();
  });
});
