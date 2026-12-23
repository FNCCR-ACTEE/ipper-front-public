import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { FeatureFlagName } from '@domains/feature-flags/feature-flags.models';
import { FeatureFlagsStore } from '@domains/feature-flags/feature-flags.store';
import { NewTagComponent } from '@shared/components/new-tag/new-tag.component';
import { NewTagFlagDirective } from './new-tag-flag.directive';

describe('NewTagFlagDirective', () => {
  const enabledFlags = signal<FeatureFlagName[]>([]);

  const setup = async (flags: FeatureFlagName[]) => {
    enabledFlags.set(flags);
    await render(`<ipper-new-tag *ipperNewTagFlag="'newTagSiteEvenementsTab'" />`, {
      imports: [NewTagFlagDirective, NewTagComponent],
      providers: [
        {
          provide: FeatureFlagsStore,
          useValue: {
            isEnabled: () => (name: FeatureFlagName) => enabledFlags().includes(name),
          },
        },
      ],
    });
  };

  it('should render its content when the flag is on', async () => {
    await setup(['newTagSiteEvenementsTab']);

    expect(screen.getByText('Nouveau')).toBeInTheDocument();
  });

  it('should render nothing when only another flag is on', async () => {
    await setup(['newTagSiteIdentiteEvenements']);

    expect(screen.queryByText('Nouveau')).not.toBeInTheDocument();
  });

  it('should follow the flag without a reload', async () => {
    // GIVEN the flag is off
    await setup([]);

    // WHEN it is switched on
    enabledFlags.set(['newTagSiteEvenementsTab']);
    TestBed.tick();

    // THEN the content appears
    expect(screen.getByText('Nouveau')).toBeInTheDocument();

    // WHEN it is switched off again
    enabledFlags.set([]);
    TestBed.tick();

    // THEN the content disappears
    expect(screen.queryByText('Nouveau')).not.toBeInTheDocument();
  });

  it('should keep the rendered content when a refresh leaves the flag on', async () => {
    // GIVEN the flag is on
    await setup(['newTagSiteEvenementsTab']);
    const tag = screen.getByText('Nouveau');

    // WHEN a refresh returns a new list that still holds the flag
    enabledFlags.set(['newTagSiteEvenementsTab', 'siteTableInlineEdit']);
    TestBed.tick();

    // THEN the same element stays in place
    expect(screen.getByText('Nouveau')).toBe(tag);
  });
});
