import { useState } from "react";
import { X, Upload, Lock } from "lucide-react";
import { API_ENDPOINTS } from "../landing-page/src/config/api";

const MAX_PHOTOS = 5;

interface PhotoUploaderProps {
  photos: string[];
  onChange: (photos: string[]) => void;
  isEditing: boolean;
  isLocked: boolean;
  lockedCount?: number;
  onError: (msg: string) => void;
}

export default function PhotoUploader({
  photos,
  onChange,
  isEditing,
  isLocked,
  lockedCount = 0,
  onError,
}: PhotoUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");

  // Hide photo controls on the edit screen once photos are locked
  if (isEditing && isLocked) {
    return (
      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-3 text-slate-600 text-xs font-semibold">
        <Lock className="w-4 h-4 shrink-0 text-slate-400" />
        <span>Photos are locked after saving and cannot be changed. Text and prices remain editable.</span>
      </div>
    );
  }

  const remainingSlots = MAX_PHOTOS - photos.length;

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
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const uploadForm = new FormData();
        uploadForm.append("image", file);

        const res = await fetch(API_ENDPOINTS.upload, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("auth_token") || ""}`,
          },
          body: uploadForm,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || "Upload failed. Please check Cloudinary configuration.");
        }

        const data = await res.json();
        if (data.imageUrl) {
          uploadedUrls.push(data.imageUrl);
        }
      }

      const next = [...photos];
      for (const url of uploadedUrls) {
        if (!next.includes(url) && next.length < MAX_PHOTOS) {
          next.push(url);
        }
      }
      onChange(next);
    } catch (err: any) {
      console.error(err);
      onError(err.message || "Failed to upload image.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setUploading(false);
    }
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

  const handleRemove = (index: number) => {
    if (isEditing && index < lockedCount) return;
    onChange(photos.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
          Photos ({photos.length} / {MAX_PHOTOS})
        </label>
        {isEditing && !isLocked && (
          <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
            One-time photo addition — locks after saving
          </span>
        )}
      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {photos.map((url, idx) => {
            const canRemove = !isEditing || idx >= lockedCount;
            return (
              <div
                key={`${url}-${idx}`}
                className="relative aspect-square rounded-xl overflow-hidden border border-[#EDE6D6] bg-slate-100 group"
              >
                <img
                  src={url}
                  alt={`Preview ${idx + 1}`}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                {canRemove && (
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    aria-label={`Remove photo ${idx + 1}`}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-rose-600 text-white shadow hover:bg-rose-700 transition"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {remainingSlots > 0 && (
        <div className="flex flex-col space-y-2">
          <label className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-dashed border-[#C75B2A]/40 rounded-xl hover:border-[#C75B2A] transition-all cursor-pointer text-xs font-semibold text-[#3D3630]">
            <Upload className="w-4 h-4 text-[#C75B2A]" />
            <span>
              {uploading
                ? "☁️ Uploading securely to Cloudinary..."
                : `Upload up to ${remainingSlots} more photo${remainingSlots === 1 ? "" : "s"}`}
            </span>
            <input
              type="file"
              accept="image/*"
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
