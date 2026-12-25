// Shapes from the meme API's OpenAPI spec (memeapi.soakingarri.com/docs).
// The spec types most responses as free-form objects, so fields it doesn't
// promise are optional here and read defensively.

export type AssetKind = 'image' | 'clip';
export type CaptionPosition = 'top' | 'middle' | 'bottom';

export interface MemeAsset {
  asset_id: string;
  kind: AssetKind;
  tags?: Record<string, string[]>;
  name?: string;
  title?: string;
  url?: string;
  preview_url?: string;
  thumbnail_url?: string;
}

export interface AssetList {
  count: number;
  assets: MemeAsset[];
}

export interface MemeRequest {
  asset_id: string;
  /** 1 to 200 characters. */
  text: string;
  position?: CaptionPosition;
}

export interface MemeQueued {
  id: string;
  status: string;
  status_url: string;
}

export interface Meme {
  id: string;
  asset_id: string;
  text: string;
  position: CaptionPosition;
  /** "queued" on creation, "done" when rendered; anything else is in progress or failed. */
  status: string;
  error: string | null;
  /** Present once status is "done". */
  output_url?: string;
  view_url?: string;
}

export const CAPTION_MAX_LENGTH = 200;
