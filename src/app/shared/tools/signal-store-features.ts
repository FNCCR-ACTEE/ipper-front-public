import { computed, ResourceRef, Signal } from '@angular/core';
import {
  EmptyFeatureResult,
  SignalStoreFeature,
  signalStoreFeature,
  withComputed,
  withMethods,
  withProps,
} from '@ngrx/signals';

// Types pour les signaux computed exposés par la resource
export interface ResourceSignals<T> {
  value: Signal<T | undefined>;
  isLoading: Signal<boolean>;
  error: Signal<Error | undefined>;
}

export type NamedResourceSignals<Name extends string, T> = {
  [
    K in keyof ResourceSignals<T> as `${Name}${Capitalize<string & K>}`
  ]: ResourceSignals<T>[K];
};

// Types pour les méthodes exposées
export interface ResourceMethods {
  reload: () => boolean;
}

export type NamedResourceMethods<Name extends string> = {
  [K in keyof ResourceMethods as `${Name}${Capitalize<string & K>}`]: ResourceMethods[K];
};

// Fonction helper pour générer les clés dynamiques
function getResourceKeys<Name extends string>(name: Name) {
  return {
    valueKey: `${name}Value`,
    isLoadingKey: `${name}IsLoading`,
    errorKey: `${name}Error`,
    reloadKey: `${name}Reload`,
    resourceKey: `_${name}Resource`,
  };
}

// Overload signature - fournit les types pour les consommateurs
export function withResource<Name extends string, T>(
  resourceFactory: () => ResourceRef<T>,
  config: { name: Name },
): SignalStoreFeature<
  EmptyFeatureResult,
  EmptyFeatureResult & {
    props: NamedResourceSignals<Name, T> & Record<`_${Name}Resource`, ResourceRef<T>>;
    methods: NamedResourceMethods<Name>;
  }
>;

// Implementation - vue interne avec SignalStoreFeature sans type params
export function withResource<Name extends string, T>(
  resourceFactory: () => ResourceRef<T>,
  config: { name: Name },
): SignalStoreFeature {
  const { valueKey, isLoadingKey, errorKey, reloadKey, resourceKey } = getResourceKeys(
    config.name,
  );

  return signalStoreFeature(
    withProps(() => {
      const resource = resourceFactory();
      return {
        [resourceKey]: resource,
      };
    }),
    withComputed((state: Record<string, unknown>) => {
      const resource = state[resourceKey] as ResourceRef<T>;
      return {
        [valueKey]: computed(() => (resource.hasValue() ? resource.value() : undefined)),
        [isLoadingKey]: computed(() => resource.isLoading()),
        [errorKey]: computed(() => resource.error()),
      };
    }),
    withMethods((state: Record<string, unknown>) => {
      const resource = state[resourceKey] as ResourceRef<T>;
      return {
        [reloadKey]: resource.reload.bind(resource),
      };
    }),
  );
}
