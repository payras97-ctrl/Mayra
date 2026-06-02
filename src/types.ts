/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ConnectionState = 'disconnected' | 'connecting' | 'idle' | 'listening' | 'speaking' | 'error';

export interface WebsiteAction {
  id: string;
  url: string;
  siteName: string;
}

export interface WebhookResponse {
  output: string;
}
