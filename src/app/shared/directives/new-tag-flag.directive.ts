import {
  Directive,
  TemplateRef,
  ViewContainerRef,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { NewTagFlagName } from '@domains/feature-flags/feature-flags.models';
import { FeatureFlagsStore } from '@domains/feature-flags/feature-flags.store';

@Directive({
  selector: '[ipperNewTagFlag]',
})
export class NewTagFlagDirective {
  private readonly _templateRef = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly _viewContainerRef = inject(ViewContainerRef);
  private readonly _featureFlagsStore = inject(FeatureFlagsStore);

  readonly flagName = input.required<NewTagFlagName>({ alias: 'ipperNewTagFlag' });

  private readonly _isEnabled = computed(() =>
    this._featureFlagsStore.isEnabled()(this.flagName()),
  );

  constructor() {
    effect(() => {
      const isEnabled = this._isEnabled();
      this._viewContainerRef.clear();
      if (isEnabled) {
        this._viewContainerRef.createEmbeddedView(this._templateRef);
      }
    });
  }
}
