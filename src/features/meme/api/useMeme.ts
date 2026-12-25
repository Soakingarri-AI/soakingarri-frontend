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
