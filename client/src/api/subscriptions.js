import { API_ROUTES, buildPath } from '@app/shared';
import { request } from './http';

export async function fetchSubscriptions() {
  const { items } = await request('GET', API_ROUTES.ME.SUBSCRIPTIONS);
  return items;
}

/** 409 ALREADY_SUBSCRIBED и SUBSCRIPTION_LIMIT показываются сообщением (showApiError). */
export async function createSubscription(input) {
  const { subscription } = await request('POST', API_ROUTES.ME.SUBSCRIPTIONS, input);
  return subscription;
}

export function deleteSubscription(id) {
  return request('DELETE', buildPath(API_ROUTES.ME.SUBSCRIPTION, { id }));
}
