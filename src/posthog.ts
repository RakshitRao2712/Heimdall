import type { PostHog } from 'posthog-js';

const projectToken = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN?.trim();
const host = import.meta.env.VITE_POSTHOG_REGION === 'eu'
  ? 'https://eu.i.posthog.com'
  : 'https://us.i.posthog.com';

export const posthogConfigured = Boolean(projectToken?.startsWith('phc_'));

let client: PostHog | undefined;
let loading: Promise<PostHog | undefined> | undefined;
let allowed = false;

function safeUrl(value: unknown, originOnly = false) {
  if (typeof value !== 'string') return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    return originOnly ? url.origin : url.origin + url.pathname;
  } catch {
    return undefined;
  }
}

export function setPostHogConsent(consent: boolean) {
  allowed = consent && posthogConfigured;
  if (!allowed) {
    client?.opt_out_capturing();
    return;
  }
  if (client?.has_opted_out_capturing()) client.opt_in_capturing({ captureEventName: false });
  loading ??= import('posthog-js/full/no-external').then(({ default: sdk }) => {
    if (!allowed || !projectToken) {
      loading = undefined;
      return undefined;
    }
    sdk.init(projectToken, {
      api_host: host,
      autocapture: false,
      capture_pageview: 'history_change',
      capture_pageleave: true,
      person_profiles: 'never',
      disable_surveys: true,
      advanced_disable_feature_flags: true,
      disable_external_dependency_loading: true,
      enable_recording_console_log: false,
      capture_performance: false,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '*',
        maskAllElementAttributes: true,
        blockSelector: 'input[type=file], [data-private]',
        maskCapturedNetworkRequestFn: () => null,
      },
      mask_personal_data_properties: true,
      before_send: event => {
        if (!allowed || !event) return null;
        const properties = event.properties;
        if (properties) {
          for (const key of ['$current_url', '$prev_pageview_pathname', '$referrer', '$initial_referrer', '$initial_current_url']) {
            if (key in properties) properties[key] = safeUrl(properties[key], key.includes('referrer'));
          }
          for (const key of Object.keys(properties)) {
            if (key.startsWith('$utm_') || key.startsWith('utm_') || key.startsWith('$session_entry_')) delete properties[key];
          }
        }
        return event;
      },
    });
    if (sdk.has_opted_out_capturing()) sdk.opt_in_capturing({ captureEventName: false });
    client = sdk;
    return sdk;
  }).catch(() => {
    loading = undefined;
    return undefined;
  });
}

export function captureProductEvent(name: string, provider?: string) {
  if (!allowed) return;
  void loading?.then(sdk => {
    if (allowed) sdk?.capture(name, provider ? { discovery_provider: provider } : undefined);
  });
}
