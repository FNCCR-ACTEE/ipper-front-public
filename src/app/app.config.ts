import { createErrorHandler, TraceService } from '@sentry/angular';
import {
  ApplicationConfig,
  provideZoneChangeDetection,
  ErrorHandler,
  provideAppInitializer,
  inject,
} from '@angular/core';
import {
  PreloadAllModules,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
  Router,
} from '@angular/router';

import { provideStore } from '@ngrx/store';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideSitesAnalytics } from '@domains/sites/sites.analytics';
import { NavigationService } from './core/navigation/navigation.service';
import { EulerianService } from './core/services/eulerian.service';
import { AnalyticsService } from './core/services/analytics.service';
import { ZendeskService } from './core/services/zendesk.service';
import { AnalyticsBridge } from './core/analytics/analytics-bridge.service';
import { TooltipTracker } from './core/analytics/tooltip-tracker.service';
import { providePdlsAnalytics } from './features/pdls/pdls.analytics';
import { provideCreatePdlAnalytics } from './features/create-pdl/create-pdl.analytics';
import { provideCreateSiteAnalytics } from './features/create-site/create-site.analytics';
import { provideVehiculesAnalytics } from './features/vehicules/vehicules.analytics';
import { provideEclairagePublicAnalytics } from './features/eclairage-public/eclairage-public.analytics';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { unprocessableEntityInterceptor } from './core/interceptors/unprocessable-entity.interceptor';
import { internalServerErrorInterceptor } from './core/interceptors/internal-server-error.interceptor';
import { uiReducer } from './features/ui/reducer';
import { FeatureFlagsStore } from './domains/feature-flags/feature-flags.store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideAnimationsAsync(),
    provideRouter(routes, withComponentInputBinding(), withPreloading(PreloadAllModules)),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        authInterceptor,
        unprocessableEntityInterceptor,
        internalServerErrorInterceptor,
      ]),
    ),
    provideStore({
      ui: uiReducer,
    }),
    {
      provide: ErrorHandler,
      useValue: createErrorHandler({
        logErrors: true,
      }),
    },
    {
      provide: TraceService,
      deps: [Router],
    },
    provideSitesAnalytics(),
    provideCreateSiteAnalytics(),
    providePdlsAnalytics(),
    provideCreatePdlAnalytics(),
    provideVehiculesAnalytics(),
    provideEclairagePublicAnalytics(),
    provideAppInitializer(() => {
      inject(TraceService);
      inject(NavigationService);
      inject(EulerianService);
      inject(AnalyticsService);
      inject(AnalyticsBridge);
      inject(TooltipTracker);
      inject(ZendeskService);
      inject(FeatureFlagsStore);
    }),
  ],
};
