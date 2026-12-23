import {
  init,
  browserTracingIntegration,
  replayIntegration,
  consoleLoggingIntegration,
} from '@sentry/angular';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { loadRuntimeConfig, RuntimeConfig } from './app/core/config/runtime-config';

function initSentry(config: RuntimeConfig): void {
  if (!config.sentry.enabled || !config.sentry.dsn) return;

  init({
    dsn: config.sentry.dsn,
    environment: config.sentry.environment,
    integrations: [
      browserTracingIntegration(),
      replayIntegration(),
      consoleLoggingIntegration({ levels: ['warn', 'error'] }),
    ],
    tracesSampleRate: config.sentry.tracesSampleRate,
    replaysSessionSampleRate: config.sentry.replaysSessionSampleRate,
    replaysOnErrorSampleRate: 1.0,
    enableLogs: true,
    sendDefaultPii: config.sentry.sendDefaultPii,
  });
}

function loadGtm(gtmId: string): void {
  const gtmScript = document.createElement('script');
  gtmScript.textContent = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmId}');`;
  document.head.appendChild(gtmScript);

  // GTM noscript fallback
  const noscript = document.createElement('noscript');
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.googletagmanager.com/ns.html?id=${gtmId}`;
  iframe.height = '0';
  iframe.width = '0';
  iframe.style.display = 'none';
  iframe.style.visibility = 'hidden';
  noscript.appendChild(iframe);
  document.body.insertBefore(noscript, document.body.firstChild);
}

function initAnalytics(config: RuntimeConfig): void {
  const gtmId = config.gtmId;

  if (config.tarteaucitronUrl) {
    const script = document.createElement('script');
    script.src = config.tarteaucitronUrl;
    if (gtmId) {
      script.onload = () => loadGtm(gtmId);
      script.onerror = () => {
        console.warn('tarteaucitron failed to load, loading GTM without it');
        loadGtm(gtmId);
      };
    }
    document.head.appendChild(script);
  } else if (gtmId) {
    loadGtm(gtmId);
  }
}

async function start(): Promise<void> {
  // Sentry and GTM must initialize before Angular bootstraps.
  const config = await loadRuntimeConfig();

  initSentry(config);
  initAnalytics(config);

  await bootstrapApplication(AppComponent, appConfig);
}

start().catch((err) => console.error(err));
