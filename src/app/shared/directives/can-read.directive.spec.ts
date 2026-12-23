import type { Mock } from 'vitest';
import { Component, signal } from '@angular/core';
import {
  ComponentFixture,
  ComponentFixtureAutoDetect,
  TestBed,
} from '@angular/core/testing';
import {
  PERMISSION_MODULE,
  PermissionModule,
} from '@domains/authentication/authentication.models';
import { AuthenticationStore } from '@domains/authentication/authentication.store';
import { OpStore } from '@domains/op/op.store';
import { CanReadDirective } from './can-read.directive';

@Component({
  selector: 'ipper-test-host',
  imports: [CanReadDirective],
  template: ` <div *ipperCanRead="module()" class="protected">Contenu protégé</div> `,
})
class TestHostComponent {
  readonly module = signal<PermissionModule>(PERMISSION_MODULE.GESTION_EQUIPE);
}

describe('CanReadDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hasPermissionsSpy: Mock;
  let selectedOpId: ReturnType<typeof signal<string | null>>;

  function getProtectedElement(): HTMLElement | null {
    return fixture.nativeElement.querySelector('.protected');
  }

  async function createHost(): Promise<void> {
    fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();
  }

  beforeEach(() => {
    hasPermissionsSpy = vi.fn().mockReturnValue(false);
    selectedOpId = signal<string | null>(null);

    TestBed.configureTestingModule({
      imports: [CanReadDirective, TestHostComponent],
      providers: [
        { provide: ComponentFixtureAutoDetect, useValue: true },
        {
          provide: AuthenticationStore,
          useValue: { hasPermissions: hasPermissionsSpy },
        },
        {
          provide: OpStore,
          useValue: { selectedOpId },
        },
      ],
    });
  });

  it('should render the content when hasPermissions returns true', async () => {
    hasPermissionsSpy.mockReturnValue(true);

    await createHost();

    expect(getProtectedElement()).not.toBeNull();
  });

  it('should not render the content when hasPermissions returns false', async () => {
    hasPermissionsSpy.mockReturnValue(false);

    await createHost();

    expect(getProtectedElement()).toBeNull();
  });

  it("should call hasPermissions with the 'read' action and the current opId", async () => {
    hasPermissionsSpy.mockReturnValue(true);
    selectedOpId.set('219400801');

    await createHost();

    expect(hasPermissionsSpy).toHaveBeenCalledWith(
      PERMISSION_MODULE.GESTION_EQUIPE,
      'read',
      '219400801',
    );
  });

  it('should pass null as opId when no op is selected', async () => {
    hasPermissionsSpy.mockReturnValue(true);

    await createHost();

    expect(hasPermissionsSpy).toHaveBeenCalledWith(
      PERMISSION_MODULE.GESTION_EQUIPE,
      'read',
      null,
    );
  });

  it('should re-evaluate when selectedOpId changes', async () => {
    hasPermissionsSpy.mockImplementation(
      (_module: PermissionModule, _action: string, opId: string | null) =>
        opId === 'allowed',
    );

    await createHost();
    expect(getProtectedElement()).toBeNull();

    selectedOpId.set('allowed');
    await fixture.whenStable();
    expect(getProtectedElement()).not.toBeNull();

    selectedOpId.set('denied');
    await fixture.whenStable();
    expect(getProtectedElement()).toBeNull();
  });

  it('should re-evaluate when the module input changes', async () => {
    hasPermissionsSpy.mockImplementation(
      (module: PermissionModule) => module === PERMISSION_MODULE.GESTION_EQUIPE,
    );

    await createHost();
    expect(getProtectedElement()).not.toBeNull();

    fixture.componentInstance.module.set(PERMISSION_MODULE.ADMINISTRATION);
    await fixture.whenStable();
    expect(getProtectedElement()).toBeNull();

    fixture.componentInstance.module.set(PERMISSION_MODULE.GESTION_EQUIPE);
    await fixture.whenStable();
    expect(getProtectedElement()).not.toBeNull();
  });
});
