import { Observable, tap } from 'rxjs';

interface ResourceWithReload {
  reload: () => void;
}

type ObservableMethod<TArgs extends unknown[], TResult> = (
  ...args: TArgs
) => Observable<TResult>;

type ExtractResourceKeys<TInstance extends object> = {
  [Key in keyof TInstance]: TInstance[Key] extends ResourceWithReload ? Key : never;
}[keyof TInstance];

export function resourceKey<TInstance extends object>(
  resourceKey: ExtractResourceKeys<TInstance> & string,
) {
  return resourceKey;
}

export function ReloadResource<TArgs extends unknown[], TResult>(
  ...resourceKeys: string[]
) {
  return (
    target: unknown,
    propertyKey: string,
    descriptor: TypedPropertyDescriptor<ObservableMethod<TArgs, TResult>>,
  ): TypedPropertyDescriptor<ObservableMethod<TArgs, TResult>> => {
    const originalMethod = descriptor.value;

    if (!originalMethod) {
      return descriptor;
    }

    descriptor.value = function (...args: TArgs) {
      const result = originalMethod.apply(this, args);

      if (result instanceof Observable) {
        return result.pipe(
          tap(() => {
            for (const resourceKey of resourceKeys) {
              const resource: ResourceWithReload | undefined = (
                this as Record<string, ResourceWithReload>
              )[resourceKey];
              resource?.reload?.();
            }
          }),
        );
      }

      return result;
    };

    return descriptor;
  };
}
