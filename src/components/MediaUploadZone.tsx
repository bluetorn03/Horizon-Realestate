import React, { useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Video,
  Link2,
  Clipboard,
  X,
  ArrowUp,
  AlertCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { MediaLimits } from '../types';
import { uploadPropertyImages, uploadPropertyVideo } from '../lib/api';
import { compressImageToWebp } from '../lib/webpClient';

interface MediaUploadZoneProps {
  images: string[];
  videos: string[];
  limits: MediaLimits;
  onChangeImages: (next: string[]) => void;
  onChangeVideos: (next: string[]) => void;
}

const LUXURY_WEBP_PRESETS = [
  { label: 'Modern Villa', url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80&fm=webp' },
  { label: 'Coastal Residence', url: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80&fm=webp' },
  { label: 'Sky Penthouse', url: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=80&fm=webp' },
  { label: 'Corporate Suite', url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80&fm=webp' },
  { label: 'Scenic Acreage', url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=80&fm=webp' },
  { label: 'Minimalist Estate', url: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80&fm=webp' },
];

function isValidHttpUrl(str: string): boolean {
  try {
    const u = new URL(str.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export const MediaUploadZone: React.FC<MediaUploadZoneProps> = ({
  images,
  videos,
  limits,
  onChangeImages,
  onChangeVideos,
}) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const [draggingImages, setDraggingImages] = useState(false);
  const [draggingVideos, setDraggingVideos] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingVid, setUploadingVid] = useState(false);
  const [imgUrlInput, setImgUrlInput] = useState('');
  const [vidUrlInput, setVidUrlInput] = useState('');
  const [mediaError, setMediaError] = useState<string | null>(null);

  const uploadedVideoCount = videos.filter((v) => v.startsWith('/uploads/videos/')).length;

  const processImageFiles = async (rawFiles: File[]) => {
    setMediaError(null);
    const validFiles = rawFiles.filter((f) => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      setMediaError('Please drop or paste valid image files (JPG, PNG, WebP).');
      return;
    }

    const remainingSlots = limits.maxImagesPerProperty - images.length;
    if (remainingSlots <= 0) {
      setMediaError(`Maximum ${limits.maxImagesPerProperty} photos reached per property.`);
      return;
    }

    const batch = validFiles.slice(0, remainingSlots);
    setUploadingImg(true);
    try {
      const compressed = await Promise.all(
        batch.map((f) => compressImageToWebp(f, limits.maxImageDimension, limits.webpQuality / 100))
      );

      for (const f of compressed) {
        if (f.size > limits.maxImageBytes) {
          throw new Error(`"${f.name}" exceeds max ${limits.maxImageSizeMb} MB limit.`);
        }
      }

      const uploadedUrls = await uploadPropertyImages(compressed);
      onChangeImages([...images, ...uploadedUrls].slice(0, limits.maxImagesPerProperty));
    } catch (err: any) {
      setMediaError(err?.message || 'Image upload failed.');
    } finally {
      setUploadingImg(false);
    }
  };

  const processVideoFiles = async (rawFiles: File[]) => {
    setMediaError(null);
    const file = rawFiles.find((f) => f.type.startsWith('video/'));
    if (!file) {
      setMediaError('Please select a valid MP4 or WebM video file.');
      return;
    }

    if (videos.length >= limits.maxVideosPerProperty) {
      setMediaError(`Maximum ${limits.maxVideosPerProperty} videos allowed per property.`);
      return;
    }
    if (uploadedVideoCount >= limits.maxUploadedVideosPerProperty) {
      setMediaError(
        `Maximum ${limits.maxUploadedVideosPerProperty} direct video uploads allowed per property. Add a YouTube/Vimeo link instead.`
      );
      return;
    }
    if (file.size > limits.maxVideoBytes) {
      setMediaError(
        `Video "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB — max upload size is ${limits.maxVideoSizeMb} MB. Paste a YouTube/Vimeo link for larger videos.`
      );
      return;
    }

    setUploadingVid(true);
    try {
      const url = await uploadPropertyVideo(file);
      onChangeVideos([...videos, url]);
    } catch (err: any) {
      setMediaError(err?.message || 'Video upload failed.');
    } finally {
      setUploadingVid(false);
    }
  };

  const handlePasteZone = async (e: React.ClipboardEvent, target: 'image' | 'video') => {
    const items = Array.from(e.clipboardData?.items || []) as DataTransferItem[];
    const files: File[] = [];
    for (const item of items) {
      if (item.kind === 'file') {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }

    if (files.length > 0) {
      e.preventDefault();
      if (target === 'video' && files.some((f) => f.type.startsWith('video/'))) {
        await processVideoFiles(files);
      } else {
        await processImageFiles(files);
      }
      return;
    }

    const pastedText = e.clipboardData?.getData('text/plain')?.trim() || '';
    if (pastedText && isValidHttpUrl(pastedText)) {
      e.preventDefault();
      if (target === 'video') {
        addVideoUrl(pastedText);
      } else {
        addImageUrl(pastedText);
      }
    }
  };

  const addImageUrl = (rawUrl?: string) => {
    const target = (rawUrl ?? imgUrlInput).trim();
    setMediaError(null);
    if (!target) return;
    if (!isValidHttpUrl(target)) {
      setMediaError('Enter a valid http:// or https:// image URL.');
      return;
    }
    if (images.length >= limits.maxImagesPerProperty) {
      setMediaError(`Maximum ${limits.maxImagesPerProperty} photos allowed.`);
      return;
    }
    if (!images.includes(target)) {
      onChangeImages([...images, target]);
    }
    if (!rawUrl) setImgUrlInput('');
  };

  const addVideoUrl = (rawUrl?: string) => {
    const target = (rawUrl ?? vidUrlInput).trim();
    setMediaError(null);
    if (!target) return;
    if (!isValidHttpUrl(target)) {
      setMediaError('Enter a valid YouTube, Vimeo, or direct MP4/WebM video URL.');
      return;
    }
    if (videos.length >= limits.maxVideosPerProperty) {
      setMediaError(`Maximum ${limits.maxVideosPerProperty} videos allowed per property.`);
      return;
    }
    if (!videos.includes(target)) {
      onChangeVideos([...videos, target]);
    }
    if (!rawUrl) setVidUrlInput('');
  };

  const makePrimaryImage = (idx: number) => {
    if (idx === 0) return;
    const copy = [...images];
    const [picked] = copy.splice(idx, 1);
    onChangeImages([picked, ...copy]);
  };

  return (
    <div className="space-y-6">
      {mediaError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 font-medium flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{mediaError}</span>
        </div>
      )}

      {/* PHOTOS SECTION */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-bold uppercase text-slate-800">
              Property Photos ({images.length}/{limits.maxImagesPerProperty})
            </span>
          </div>
          <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
            Auto-converts uploads to .WebP (max {limits.maxImageSizeMb} MB each)
          </span>
        </div>

        {/* Drag & Drop + Click + Ctrl+V Zone */}
        <div
          tabIndex={0}
          onPaste={(e) => handlePasteZone(e, 'image')}
          onDragOver={(e) => {
            e.preventDefault();
            setDraggingImages(true);
          }}
          onDragLeave={() => setDraggingImages(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setDraggingImages(false);
            const droppedFiles = Array.from(e.dataTransfer.files || []) as File[];
            if (droppedFiles.length > 0) {
              await processImageFiles(droppedFiles);
              return;
            }
            const droppedText = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
            if (droppedText && isValidHttpUrl(droppedText)) {
              addImageUrl(droppedText);
            }
          }}
          className={`rounded-xl border-2 border-dashed p-5 text-center transition-all outline-none cursor-pointer ${
            draggingImages
              ? 'border-amber-500 bg-amber-50/70'
              : 'border-stone-300 bg-stone-50/60 hover:border-amber-400 focus:border-amber-500'
          }`}
          onClick={() => imageInputRef.current?.click()}
        >
          <input
            ref={imageInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const chosen = Array.from(e.target.files || []) as File[];
              if (chosen.length > 0) processImageFiles(chosen);
              e.target.value = '';
            }}
          />

          <div className="flex flex-col items-center gap-1.5">
            {uploadingImg ? (
              <>
                <Loader2 className="w-7 h-7 text-amber-600 animate-spin" />
                <p className="text-xs font-bold text-slate-800">Optimizing &amp; uploading .WebP images...</p>
              </>
            ) : (
              <>
                <Upload className="w-6 h-6 text-amber-600" />
                <p className="text-xs font-bold text-slate-800">
                  Drag &amp; drop photos, click to upload, or press <kbd className="px-1.5 py-0.5 rounded bg-white border border-stone-300 text-[10px]">Ctrl+V</kbd> to paste screenshot/URL
                </p>
                <p className="text-[11px] text-slate-500">
                  First photo becomes the main cover image automatically.
                </p>
              </>
            )}
          </div>
        </div>

        {/* External URL Paste Bar */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="url"
              value={imgUrlInput}
              onChange={(e) => setImgUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addImageUrl();
                }
              }}
              placeholder="Or paste external .webp / image URL (https://...)"
              className="w-full bg-stone-50 border border-stone-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
          <button
            type="button"
            onClick={() => addImageUrl()}
            className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-black shrink-0"
          >
            Add Photo URL
          </button>
        </div>

        {/* Thumbnails Preview with Cover Promote + Remove */}
        {images.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-1">
            {images.map((img, i) => (
              <div
                key={`${img}-${i}`}
                className={`relative rounded-lg overflow-hidden border-2 aspect-[4/3] group bg-stone-100 ${
                  i === 0 ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-stone-200'
                }`}
              >
                <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                {i === 0 ? (
                  <span className="absolute bottom-1 left-1 bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                    COVER
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makePrimaryImage(i)}
                    title="Set as Cover Image"
                    className="absolute bottom-1 left-1 bg-black/70 hover:bg-amber-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 opacity-90"
                  >
                    <ArrowUp className="w-2.5 h-2.5" /> Cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onChangeImages(images.filter((_, idx) => idx !== i))}
                  className="absolute top-1 right-1 bg-rose-600 hover:bg-rose-700 text-white rounded-full w-5 h-5 flex items-center justify-center shadow"
                  aria-label="Remove photo"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Curated Luxury Presets */}
        <div>
          <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1 mb-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Quick-add curated luxury .WebP photos:
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {LUXURY_WEBP_PRESETS.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => addImageUrl(preset.url)}
                className="relative rounded-lg overflow-hidden border border-stone-200 aspect-video group text-left hover:border-amber-500 transition-all"
              >
                <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-black/45 flex items-end p-1 text-[9px] font-bold text-white leading-tight">
                  {preset.label}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* VIDEOS SECTION */}
      <div className="space-y-3 pt-4 border-t border-stone-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-amber-600" />
            <span className="text-xs font-bold uppercase text-slate-800">
              Property Videos ({videos.length}/{limits.maxVideosPerProperty})
            </span>
          </div>
          <span className="text-[11px] font-medium text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
            Max {limits.maxUploadedVideosPerProperty} direct uploads (&le; {limits.maxVideoSizeMb} MB MP4/WebM) or unlimited speed via YouTube/Vimeo
          </span>
        </div>

        <div
          tabIndex={0}
          onPaste={(e) => handlePasteZone(e, 'video')}
          onDragOver={(e) => {
            e.preventDefault();
            setDraggingVideos(true);
          }}
          onDragLeave={() => setDraggingVideos(false)}
          onDrop={async (e) => {
            e.preventDefault();
            setDraggingVideos(false);
            const droppedFiles = Array.from(e.dataTransfer.files || []) as File[];
            if (droppedFiles.length > 0) {
              await processVideoFiles(droppedFiles);
              return;
            }
            const droppedText = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
            if (droppedText && isValidHttpUrl(droppedText)) {
              addVideoUrl(droppedText);
            }
          }}
          onClick={() => videoInputRef.current?.click()}
          className={`rounded-xl border-2 border-dashed p-4 text-center transition-all outline-none cursor-pointer ${
            draggingVideos
              ? 'border-amber-500 bg-amber-50/70'
              : 'border-stone-300 bg-stone-50/60 hover:border-amber-400 focus:border-amber-500'
          }`}
        >
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const chosen = Array.from(e.target.files || []) as File[];
              if (chosen.length > 0) processVideoFiles(chosen);
              e.target.value = '';
            }}
          />

          <div className="flex flex-col items-center gap-1">
            {uploadingVid ? (
              <>
                <Loader2 className="w-6 h-6 text-amber-600 animate-spin" />
                <p className="text-xs font-bold text-slate-800">Uploading walkthrough video...</p>
              </>
            ) : (
              <>
                <Clipboard className="w-5 h-5 text-amber-600" />
                <p className="text-xs font-semibold text-slate-800">
                  Drag &amp; drop MP4/WebM video, click to upload, or paste YouTube / Vimeo link here
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="url"
              value={vidUrlInput}
              onChange={(e) => setVidUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addVideoUrl();
                }
              }}
              placeholder="Paste YouTube, Vimeo, or direct .mp4 video URL..."
              className="w-full bg-stone-50 border border-stone-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
          <button
            type="button"
            onClick={() => addVideoUrl()}
            className="px-3.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-black shrink-0"
          >
            Add Video URL
          </button>
        </div>

        {videos.length > 0 && (
          <div className="space-y-2">
            {videos.map((vid, idx) => (
              <div
                key={`${vid}-${idx}`}
                className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-stone-50 border border-stone-200 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Video className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="truncate font-mono text-[11px] text-slate-700">{vid}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeVideos(videos.filter((_, i) => i !== idx))}
                  className="text-rose-600 hover:text-rose-700 font-bold text-xs shrink-0 px-2 py-0.5 rounded hover:bg-rose-50"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
