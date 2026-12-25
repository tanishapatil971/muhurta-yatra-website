import { useState } from "react";
import { X, Upload, ArrowLeft, ArrowRight, RefreshCw } from "lucide-react";
import { API_ENDPOINTS } from "../landing-page/src/config/api";
import { compressImageForUpload } from "../landing-page/src/utils/imageCompression";

const MAX_PHOTOS = 5;

interface PhotoManagerProps {
  photos: string[];
  onChange: (photos: string[]) => void;
  onError: (msg: string) => void;
}

export default function PhotoManager({ photos, onChange, onError }: PhotoManagerProps) {
  const [uploading, setUploading] = useState(false);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [urlInput, setUrlInput] = useState("");

  const remainingSlots = MAX_PHOTOS - photos.length;

  const uploadSingleFile = async (file: File): Promise<string> => {
    const compressedFile = await compressImageForUpload(file);
    const uploadForm = new FormData();
    uploadForm.append("image", compressedFile);

    const res = await fetch(API_ENDPOINTS.upload, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("auth_token") || ""}`,
      },
      body: uploadForm,
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || "Upload failed.");
    }

    const data = await res.json();
    if (!data.imageUrl) throw new Error("Upload did not return an image URL.");
    return data.imageUrl;
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    if (files.length > remainingSlots) {
      onError(`You can upload at most ${MAX_PHOTOS} photos (${remainingSlots} slot${remainingSlots === 1 ? "" : "s"} left).`);
      return;
    }

    setUploading(true);
    onError("");

    try {
      const next = [...photos];
      for (const file of files) {
        const url = await uploadSingleFile(file);
        if (!next.includes(url) && next.length < MAX_PHOTOS) {
          next.push(url);
        }
      }
      onChange(next);
    } catch (err: any) {
      onError(err.message || "Failed to upload image.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setUploading(false);
    }
  };

  const handleReplaceFile = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setReplacingIndex(index);
    onError("");

    try {
      const url = await uploadSingleFile(file);
      const next = [...photos];
      next[index] = url;
      onChange(next);
    } catch (err: any) {
      onError(err.message || "Failed to replace image.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setReplacingIndex(null);
    }
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    const next = [...photos];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(photos.filter((_, i) => i !== index));
  };

  const handleAddUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (photos.length >= MAX_PHOTOS) {
      onError(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }
    if (!photos.includes(trimmed)) {
      onChange([...photos, trimmed]);
    }
    setUrlInput("");
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
          Photos ({photos.length} / {MAX_PHOTOS})
        </label>
        <span className="text-[11px] text-slate-500">
          First photo is the cover image
        </span>
      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {photos.map((url, idx) => (
            <div
              key={`${url}-${idx}`}
              className="relative aspect-square rounded-xl overflow-hidden border border-[#EDE6D6] bg-slate-100 group"
            >
              <img
                src={url}
                alt={`Preview ${idx + 1}`}
                className="w-full h-full object-cover"
              />

              {idx === 0 && (
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-bold uppercase">
                  Cover
                </span>
              )}

              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove photo ${idx + 1}`}
                className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-600 text-white shadow hover:bg-rose-700 transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              {/* Reorder & Replace bar */}
              <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 bg-black/65 rounded-lg px-1.5 py-1 text-white">
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move photo left"
                  className="p-1 hover:bg-white/20 rounded disabled:opacity-30"
                >
                  <ArrowLeft className="w-3 h-3" />
                </button>

                <label
                  className="p-1 hover:bg-white/20 rounded cursor-pointer"
                  title="Replace photo"
                >
                  <RefreshCw className={`w-3 h-3 ${replacingIndex === idx ? "animate-spin" : ""}`} />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleReplaceFile(idx, e)}
                    disabled={replacingIndex !== null}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === photos.length - 1}
                  aria-label="Move photo right"
                  className="p-1 hover:bg-white/20 rounded disabled:opacity-30"
                >
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {remainingSlots > 0 && (
        <div className="flex flex-col space-y-2">
          <label className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-dashed border-[#C75B2A]/40 rounded-xl hover:border-[#C75B2A] transition-all cursor-pointer text-xs font-semibold text-[#3D3630]">
            <Upload className="w-4 h-4 text-[#C75B2A]" />
            <span>
              {uploading
                ? "☁️ Compressing & uploading to Supabase Storage..."
                : `Upload up to ${remainingSlots} photo${remainingSlots === 1 ? "" : "s"} (JPG, PNG, WebP)`}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFilesSelected}
              disabled={uploading}
              className="hidden"
            />
          </label>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste an image URL"
              className="flex-1 px-3 py-2 text-xs bg-white border border-[#EDE6D6] rounded-lg outline-none focus:border-gray-400 transition-all"
            />
            <button
              type="button"
              onClick={handleAddUrl}
              className="px-3 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
            >
              Add URL
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
