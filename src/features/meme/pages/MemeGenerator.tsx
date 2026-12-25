import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, ExternalLink, RotateCcw } from 'lucide-react';
import { ChatBackground, useBowl } from '@/features/chat';
import { ROUTES } from '@/shared/config/routes';
import { getErrorMessage, getStatus } from '@/shared/api/errors';
import { Button, GarriBowl, NotificationsButton, PageHeader } from '@/shared/ui';
import {
  assetLabel,
  assetPreviewUrl,
  downloadMeme,
  isMemeDone,
  isMemeFailed,
  isVideoUrl,
  useCreateMeme,
  useMeme,
  useMemeAssets,
} from '../api/useMeme';
import { CAPTION_MAX_LENGTH, type AssetKind, type CaptionPosition, type MemeAsset } from '../api/types';

const POSITIONS: CaptionPosition[] = ['top', 'middle', 'bottom'];
const KIND_FILTERS: { label: string; kind?: AssetKind }[] = [
  { label: 'All' },
  { label: 'Images', kind: 'image' },
  { label: 'Clips', kind: 'clip' },
];
/** Pictures shown per page, so the grid stays readable on phones. */
const PAGE_SIZE = 10;
const CAPTIONS = ['Catching your caption', 'Picking the perfect frame', 'Stirring in the jokes', 'Letting it soak'];
/** Shown after the captions run out, for as long as the render takes. */
const SOAKING = 'Soaking';
const DOT_MS = 450;
const CAPTION_MS = 2200;
/** Give up waiting on a render after this long; the server may have dropped it. */
const GIVE_UP_MS = 3 * 60 * 1000;

const SIGN_IN_ERROR =
  "The meme service didn't accept your sign-in. Try logging out and back in; if it keeps happening, it's a known issue we're fixing.";

const describeError = (error: unknown, fallback: string) =>
  getStatus(error) === 401 ? SIGN_IN_ERROR : getErrorMessage(error, fallback);

const glass: React.CSSProperties = {
  background: 'rgba(219,252,255,0.06)',
  border: '1px solid rgba(219,252,255,0.15)',
  backdropFilter: 'blur(10px)',
};

const Media: React.FC<{ url: string; video: boolean; alt: string; className?: string }> = ({
  url,
  video,
  alt,
  className = '',
}) =>
  video ? (
    <video src={url} className={className} muted loop autoPlay playsInline aria-label={alt} />
  ) : (
    <img src={url} alt={alt} className={className} loading="lazy" />
  );

const AssetTile: React.FC<{ asset: MemeAsset; selected: boolean; onSelect: () => void }> = ({
  asset,
  selected,
  onSelect,
}) => {
  const url = assetPreviewUrl(asset);
  const label = assetLabel(asset);
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={label}
      className={`relative aspect-square rounded-xl overflow-hidden transition-all hover:brightness-110 ${
        selected ? 'ring-2 ring-gold' : ''
      }`}
      style={glass}
    >
      {url ? (
        <Media url={url} video={asset.kind === 'clip' || isVideoUrl(url)} alt="" className="w-full h-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center p-2 text-xs text-[#DBFCFF] break-all">
          {label}
        </span>
      )}
      {asset.kind === 'clip' && (
        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-semibold text-white">
          CLIP
        </span>
      )}
    </button>
  );
};

/** Mixing captions, advancing like the chat's bowl and stopping on the last. */
const MixingCaption: React.FC = () => {
  // Steps past the last caption land on "Soaking", which waits with moving dots.
  const [step, setStep] = useState(0);
  const [dots, setDots] = useState(1);
  const soaking = step >= CAPTIONS.length;

  useEffect(() => {
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, CAPTIONS.length)), CAPTION_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!soaking) return;
    const timer = setInterval(() => setDots((d) => (d % 3) + 1), DOT_MS);
    return () => clearInterval(timer);
  }, [soaking]);

  return (
    <span aria-hidden="true" className="text-sm font-medium text-gold">
      {soaking ? (
        <>
          {SOAKING}
          {/* Fixed width, so the word doesn't shift as the dots change. */}
          <span className="inline-block w-4 text-left">{'.'.repeat(dots)}</span>
        </>
      ) : (
        CAPTIONS[step]
      )}
    </span>
  );
};

export const MemeGenerator: React.FC = () => {
  const navigate = useNavigate();
  const assets = useMemeAssets();
  const createMeme = useCreateMeme();
  const { bowl, mix, pour, clear } = useBowl();

  const [kind, setKind] = useState<AssetKind | undefined>();
  const [page, setPage] = useState(0);
  const [assetId, setAssetId] = useState<string>();
  const [caption, setCaption] = useState('');
  const [position, setPosition] = useState<CaptionPosition>('bottom');
  const [memeId, setMemeId] = useState<string>();
  const [error, setError] = useState<string>();
  const [saveNote, setSaveNote] = useState<string>();
  const [startedAt, setStartedAt] = useState(0);

  const meme = useMeme(memeId);
  const done = isMemeDone(meme.data);
  const making = !!bowl || createMeme.isPending || (!!memeId && !done && !error);
  const visibleAssets = (assets.data ?? []).filter((a) => !kind || a.kind === kind);
  const pageCount = Math.max(1, Math.ceil(visibleAssets.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageAssets = visibleAssets.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);
  const selected = assets.data?.find((a) => a.asset_id === assetId);
  const trimmed = caption.trim();

  // Follow the render: pour the bowl when it's done, stop it when it fails.
  useEffect(() => {
    if (!memeId) return;
    if (done && bowl?.phase === 'mixing') pour(memeId);
    if (isMemeFailed(meme.data)) {
      clear();
      setError(meme.data?.error || "The meme couldn't be made. Please try again.");
    } else if (meme.isError) {
      clear();
      setError(describeError(meme.error, "Couldn't check on your meme. Please try again."));
    } else if (!done && Date.now() - startedAt > GIVE_UP_MS) {
      clear();
      setError('This is taking far longer than it should. Please try again.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memeId, done, meme.data, meme.isError, meme.dataUpdatedAt]);

  const generate = () => {
    if (!assetId || !trimmed || making) return;
    setError(undefined);
    setMemeId(undefined);
    setStartedAt(Date.now());
    mix(trimmed);
    createMeme.mutate(
      { asset_id: assetId, text: trimmed, position },
      {
        onSuccess: (queued) => setMemeId(queued.id),
        onError: (err) => {
          clear();
          setError(describeError(err, "Couldn't start your meme. Please try again."));
        },
      }
    );
  };

  const startOver = () => {
    clear();
    setMemeId(undefined);
    setError(undefined);
    setSaveNote(undefined);
    createMeme.reset();
  };

  const outputUrl = done ? meme.data?.output_url : undefined;

  // Saves through a fetch, so a blocked download is reported instead of failing silently.
  const saveMeme = async () => {
    if (!outputUrl) return;
    setSaveNote(undefined);
    const result = await downloadMeme(outputUrl, meme.data?.text ?? '');
    if (result === 'failed') {
      setSaveNote(
        "Your browser couldn't save it directly. Use Open full size, then press and hold the picture to save it."
      );
    }
  };

  // While the bowl is out the result waits, hidden, and is then poured in.
  const resultClass = bowl?.phase === 'pouring' ? 'answer-poured' : bowl ? 'hidden' : '';
  const selectedUrl = selected && assetPreviewUrl(selected);

  return (
    <>
      <ChatBackground />
      <PageHeader
        title="MemeGenerator"
        onBack={() => navigate(ROUTES.dashboard)}
        backLabel="Back to dashboard"
        actions={<NotificationsButton />}
      />

      <div className="relative z-10 flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar pb-24">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
          {/* Left: pick a picture, write the caption */}
          <section className="flex flex-col gap-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-semibold text-gray-300">1. Pick a picture or clip</h2>
                <div className="flex gap-1" role="group" aria-label="Filter assets">
                  {KIND_FILTERS.map((f) => (
                    <button
                      key={f.label}
                      type="button"
                      aria-pressed={kind === f.kind}
                      onClick={() => {
                        setKind(f.kind);
                        setPage(0);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-medium ${
                        kind === f.kind ? 'bg-gold text-black' : 'text-[#DBFCFF] hover:bg-white/10'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {assets.isLoading && <p className="text-sm text-gray-400">Loading pictures…</p>}
              {assets.isError && (
                <p className="text-sm text-red-400">
                  {describeError(assets.error, "Couldn't load the pictures. Please refresh the page.")}
                </p>
              )}
              {assets.isSuccess && visibleAssets.length === 0 && (
                <p className="text-sm text-gray-400">Nothing here yet.</p>
              )}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
                {pageAssets.map((asset) => (
                  <AssetTile
                    key={asset.asset_id}
                    asset={asset}
                    selected={asset.asset_id === assetId}
                    onSelect={() => setAssetId(asset.asset_id)}
                  />
                ))}
              </div>
              {visibleAssets.length > PAGE_SIZE && (
                <nav aria-label="Pictures pages" className="mt-3 flex items-center justify-between gap-2 text-xs text-[#DBFCFF]">
                  <button
                    type="button"
                    onClick={() => setPage(Math.max(0, currentPage - 1))}
                    disabled={currentPage === 0}
                    className="px-3 py-1 rounded-lg font-medium hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    Previous
                  </button>
                  <span aria-live="polite">
                    Page {currentPage + 1} of {pageCount} · {visibleAssets.length} pictures
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage(Math.min(pageCount - 1, currentPage + 1))}
                    disabled={currentPage >= pageCount - 1}
                    className="px-3 py-1 rounded-lg font-medium hover:bg-white/10 disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    Next
                  </button>
                </nav>
              )}
            </div>

            <div>
              <label htmlFor="meme-caption" className="block text-sm font-semibold text-gray-300 mb-3">
                2. Write your caption
              </label>
              <textarea
                id="meme-caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value.slice(0, CAPTION_MAX_LENGTH))}
                rows={3}
                placeholder="When the garri finally soaks just right…"
                className="w-full rounded-xl p-3 text-sm text-white placeholder:text-gray-500 resize-none outline-none focus:ring-2 focus:ring-gold"
                style={glass}
              />
              <p className="mt-1 text-right text-xs text-gray-500">
                {caption.length}/{CAPTION_MAX_LENGTH}
              </p>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-gray-300 mb-3">3. Where should it go?</h2>
              <div className="grid grid-cols-3 gap-3" role="group" aria-label="Caption position">
                {POSITIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={position === p}
                    onClick={() => setPosition(p)}
                    className={`py-2 rounded-xl text-sm font-medium capitalize ${
                      position === p ? 'ring-2 ring-gold text-gold' : 'text-[#DBFCFF] hover:brightness-110'
                    }`}
                    style={glass}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <Button variant="gold" onClick={generate} disabled={!assetId || !trimmed || making}>
              {making ? 'Making your meme…' : 'Generate meme'}
            </Button>
          </section>

          {/* Right: preview, the bowl while it renders, then the meme */}
          <section
            className="relative rounded-2xl min-h-[280px] md:min-h-[360px] flex flex-col items-center justify-center p-6 overflow-hidden"
            style={glass}
            aria-live="polite"
          >
            {bowl && (
              <div role="status" className="flex flex-col items-center">
                <span className="sr-only">Making your meme</span>
                <GarriBowl phase={bowl.phase} words={bowl.words} className="w-60 h-[200px]" />
                {bowl.phase === 'mixing' && <MixingCaption />}
              </div>
            )}

            {outputUrl && (
              <div className={`flex flex-col items-center gap-4 w-full ${resultClass}`}>
                <Media
                  url={outputUrl}
                  video={isVideoUrl(outputUrl) || selected?.kind === 'clip'}
                  alt={`Meme: ${meme.data?.text ?? ''}`}
                  className="max-h-[420px] w-auto max-w-full rounded-xl"
                />
                <div className="flex flex-wrap justify-center gap-3">
                  <Button variant="gold" onClick={saveMeme} icon={<Download size={16} />}>
                    Download
                  </Button>
                  <Button
                    variant="outline"
                    href={meme.data?.view_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    icon={<ExternalLink size={16} />}
                  >
                    Open full size
                  </Button>
                  <Button variant="outline" onClick={startOver} icon={<RotateCcw size={16} />}>
                    Make another
                  </Button>
                </div>
                {saveNote && (
                  <p role="alert" className="text-sm text-red-400 text-center max-w-sm">
                    {saveNote}
                  </p>
                )}
              </div>
            )}

            {!bowl && !outputUrl && (
              <>
                {error ? (
                  <p role="alert" className="text-sm text-red-400 text-center max-w-sm">
                    {error}
                  </p>
                ) : selectedUrl ? (
                  <div className="relative">
                    <Media
                      url={selectedUrl}
                      video={selected.kind === 'clip' || isVideoUrl(selectedUrl)}
                      alt={assetLabel(selected)}
                      className="max-h-[420px] w-auto max-w-full rounded-xl"
                    />
                    {trimmed && (
                      <span
                        className={`absolute inset-x-3 text-center font-display font-bold text-white uppercase text-lg ${
                          position === 'top' ? 'top-3' : position === 'middle' ? 'top-1/2 -translate-y-1/2' : 'bottom-3'
                        }`}
                        style={{ textShadow: '0 0 4px #000, 0 2px 6px #000' }}
                      >
                        {trimmed}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 text-center">
                    Pick a picture and write a caption to see your meme here.
                  </p>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </>
  );
};
