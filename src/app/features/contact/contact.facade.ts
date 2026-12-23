import { Injectable } from '@angular/core';
import { ContactUtils } from '@shared/tools/contact.utils';
import { UnknownOpMailtoData, UnknownPrivateOpMailtoData } from './contact.models';

@Injectable({ providedIn: 'root' })
export class ContactFacade {
  createMailToSupportLink(): string {
    return ContactUtils.createMailToSupportLink();
  }

  getSupportFormUrl(): string {
    return ContactUtils.supportFormUrl;
  }

  createUnknownOpMailtoLink(data: UnknownOpMailtoData): string {
    return ContactUtils.createUnknownOpMailtoLink(data);
  }

  createPrivateEntityMailtoLink(data: UnknownOpMailtoData): string {
    return ContactUtils.createPrivateEntityMailtoLink(data);
  }

  createUnknownPrivateEntityMailtoLink(data: UnknownPrivateOpMailtoData): string {
    return ContactUtils.createUnknownPrivateEntityMailtoLink(data);
  }
}
