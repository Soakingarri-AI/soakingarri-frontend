import { useMutation, useQuery } from '@tanstack/react-query';
import { memeClient } from '@/shared/api/memeClient';
import { MEME_ENDPOINTS } from '@/shared/api/endpoints';
import type { AssetList, Meme, MemeAsset, MemeQueued, MemeRequest } from './types';

const POLL_MS = 1500;

export const memeKeys = {
  all: ['meme'] as const,
  assets: () => [...memeKeys.all, 'assets'] as const,
  meme: (id: string) => [...memeKeys.all, 'memes', id] as const,
};

export const isMemeDone = (meme?: Meme) => meme?.status === 'done';
export const isMemeFailed = (meme?: Meme) =>
  !!meme && (meme.status === 'failed' || meme.status === 'error' || (!!meme.error && meme.status !== 'done'));

/** The pictures and clips a caption can go on. */
export const useMemeAssets = () =>
  useQuery({
    queryKey: memeKeys.assets(),
    queryFn: async () => {
      const { data } = await memeClient.get<AssetList>(MEME_ENDPOINTS.ASSETS);
      return data.assets ?? [];
    },
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

/** Queues a meme. Rendering happens on the server; follow it with useMeme. */
export const useCreateMeme = () =>
  useMutation({
    mutationFn: async (req: MemeRequest) => {
      const { data } = await memeClient.post<MemeQueued>(MEME_ENDPOINTS.MEMES, req);
      return data;
    },
  });

/** A queued meme's status, polled until it is done or has failed. */
export const useMeme = (memeId: string | undefined) =>
  useQuery({
    queryKey: memeKeys.meme(memeId ?? ''),
    queryFn: async () => {
      const { data } = await memeClient.get<Meme>(MEME_ENDPOINTS.MEME(memeId!));
      return data;
    },
    enabled: !!memeId,
    retry: false,
    refetchInterval: (query) =>
      isMemeDone(query.state.data) || isMemeFailed(query.state.data) ? false : POLL_MS,
  });

/** Where to show an asset; the spec doesn't name the field, so take what's there. */
export const assetPreviewUrl = (asset: MemeAsset) =>
  asset.preview_url ?? asset.thumbnail_url ?? asset.url;

export const assetLabel = (asset: MemeAsset) => asset.name ?? asset.title ?? asset.asset_id;

const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;
export const isVideoUrl = (url: string) => VIDEO_EXT.test(url);

const EXT_BY_TYPE: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

/** "meme-when-garri-soaks.png", from the caption and the file's real type. */
export const memeFilename = (caption: string, url: string, type?: string) => {
  const slug =
    caption
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'soakingarri';
  const fromUrl = new URL(url, window.location.href).pathname.match(/\.([a-z0-9]{2,4})$/i)?.[1];
  const ext = (type && EXT_BY_TYPE[type.split(';')[0]]) || fromUrl?.toLowerCase() || 'png';
  return `meme-${slug}.${ext}`;
};

/**
 * Saves the finished meme to the user's device. The file lives on another
 * origin, where <a download> is ignored, so it is fetched as a blob first.
 * That needs the storage bucket to allow it (CORS). When it doesn't, this
 * returns 'failed' so the caller can say so: opening a tab here instead would
 * be silently eaten by the popup blocker, since the click's user gesture is
 * spent by the time the fetch fails.
 */
export const downloadMeme = async (url: string, caption: string) => {
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = memeFilename(caption, url, blob.type);
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Give the browser a tick to start the download before freeing the bytes.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    return 'downloaded' as const;
  } catch {
    return 'failed' as const;
  }
};
