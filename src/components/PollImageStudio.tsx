import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, Crop, ImagePlus, Trash2, Upload } from 'lucide-react';

interface PollImageStudioProps {
  imageUrl?: string;
  imageAlt?: string;
  isBusiness: boolean;
  onChange: (next: { imageUrl?: string; imageAlt?: string }) => void;
}

type CropRatio = '16:9' | '4:3' | '1:1';

const RATIO_NUM: Record<CropRatio, number> = {
  '16:9': 16 / 9,
  '4:3': 4 / 3,
  '1:1': 1,
};

async function processAndCompressImage(
  file: File,
  ratio: CropRatio
): Promise<{ dataUrl: string; width: number; height: number; originalBytes: number; finalBytes: number }> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image file.'));
      el.src = bitmapUrl;
    });

    const targetRatio = RATIO_NUM[ratio];
    const srcRatio = img.width / img.height;
    let sx = 0;
    let sy = 0;
    let sw = img.width;
    let sh = img.height;

    if (srcRatio > targetRatio) {
      sw = img.height * targetRatio;
      sx = (img.width - sw) / 2;
    } else {
      sh = img.width / targetRatio;
      sy = (img.height - sh) / 2;
    }

    const maxW = 1280;
    const outW = Math.min(maxW, Math.round(sw));
    const outH = Math.round(outW / targetRatio);

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas compression unavailable.');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

    // Export compact WebP/JPEG (falls back to JPEG if browser lacks WebP encode)
    let dataUrl = canvas.toDataURL('image/webp', 0.82);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.84);
    }
    const base64Len = (dataUrl.split(',')[1] || '').length;
    const finalBytes = Math.round((base64Len * 3) / 4);
    return { dataUrl, width: outW, height: outH, originalBytes: file.size, finalBytes };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export const PollImageStudio: React.FC<PollImageStudioProps> = ({
  imageUrl,
  imageAlt = '',
  isBusiness,
  onChange,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cameraRef = useRef<HTMLInputElement | null>(null);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [ratio, setRatio] = useState<CropRatio>('16:9');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<string | null>(null);

  const applyFile = async (file: File, selectedRatio: CropRatio) => {
    setError(null);
    setMeta(null);
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, JPEG, PNG, and WebP images are supported.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Source file must be smaller than 10 MB before compression.');
      return;
    }

    setBusy(true);
    try {
      const processed = await processAndCompressImage(file, selectedRatio);
      const valResp = await fetch('/api/media/validate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl: processed.dataUrl }),
      });
      const valData = await valResp.json();
      if (!valResp.ok || !valData.valid) {
        setError(valData.error || 'Image rejected by server format verification.');
        return;
      }
      setRawFile(file);
      onChange({ imageUrl: processed.dataUrl, imageAlt });
      setMeta(
        `Verified ${valData.detectedMime.replace('image/', '').toUpperCase()} · ${processed.width}×${processed.height} · ${(processed.finalBytes / 1024).toFixed(0)} KB (from ${(processed.originalBytes / 1024).toFixed(0)} KB)`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image processing failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void applyFile(file, ratio);
    e.target.value = '';
  };

  const handleRatioChange = (next: CropRatio) => {
    setRatio(next);
    if (rawFile) void applyFile(rawFile, next);
  };

  return (
    <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
          <ImagePlus className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
          Poll Image Upload (Optional)
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {isBusiness
            ? 'Product, brand, banner, or research graphics allowed.'
            : 'Non-commercial opinion images only (no product ads).'}
        </span>
      </div>

      {!imageUrl ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {busy ? 'Validating & Compressing…' : 'Upload JPG / PNG / WebP'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => cameraRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            Camera Capture
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#060E1F]">
            <img
              src={imageUrl}
              alt={imageAlt || 'Uploaded poll image preview'}
              className="w-full max-h-64 object-cover"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5">
              <Crop className="w-3.5 h-3.5 text-slate-500" />
              {(['16:9', '4:3', '1:1'] as CropRatio[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => handleRatioChange(r)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                    ratio === r
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  setRawFile(null);
                  setMeta(null);
                  onChange({ imageUrl: undefined, imageAlt: '' });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          </div>
          <input
            type="text"
            value={imageAlt}
            onChange={(e) => onChange({ imageUrl, imageAlt: e.target.value })}
            placeholder="Describe image for accessibility (alt text)…"
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
          />
        </div>
      )}

      {meta && (
        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5" /> {meta}
        </p>
      )}
      {error && (
        <p role="alert" className="text-[11px] text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileInput} className="sr-only" />
      <input ref={cameraRef} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={handleFileInput} className="sr-only" />
    </div>
  );
};
