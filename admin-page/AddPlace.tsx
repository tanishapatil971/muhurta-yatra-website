import { useState, useEffect } from "react";
import { API_ENDPOINTS } from "../landing-page/src/config/api";
import { compressImageForUpload } from "../landing-page/src/utils/imageCompression";

type Place = {
  _id: string;
  idKey: string;
  categoryKey: string;
  name: string;
  img: string;
  desc: string;
  highlights: string[];
  bestTime: string;
  distance: string;
  itinerary: string[];
  food: string;
  maxCapacity: number;
  pricePerPerson: number;
  departureInfo: string;
  travelDetails: string;
};

interface AddPlaceProps {
  isEditing?: boolean;
  editData?: Place | null;
  onDone?: () => void;
}

export default function AddPlace({ 
  isEditing = false, 
  editData = null, 
  onDone = () => {} 
}: AddPlaceProps) {
  const [formData, setFormData] = useState({
    idKey: "",
    categoryKey: "forts",
    name: "",
    img: "",
    desc: "",
    highlights: "",
    bestTime: "",
    distance: "",
    itinerary: "",
    food: "",
    maxCapacity: "",
    pricePerPerson: "",
    departureInfo: "",
    travelDetails: ""
  });

  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [removeImage, setRemoveImage] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (isEditing && editData) {
      setFormData({
        idKey: editData.idKey || "",
        categoryKey: editData.categoryKey || "forts",
        name: editData.name || "",
        img: editData.img || "",
        desc: editData.desc || "",
        highlights: Array.isArray(editData.highlights) ? editData.highlights.join(", ") : "",
        bestTime: editData.bestTime || "",
        distance: editData.distance || "",
        itinerary: Array.isArray(editData.itinerary) ? editData.itinerary.join("\n") : "",
        food: editData.food || "",
        maxCapacity: String(editData.maxCapacity || ""),
        pricePerPerson: String(editData.pricePerPerson || ""),
        departureInfo: editData.departureInfo || "",
        travelDetails: editData.travelDetails || ""
      });
      setRemoveImage(false);
    }
  }, [isEditing, editData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (name === "img" && value) setRemoveImage(false);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError("");

    try {
      const compressedFile = await compressImageForUpload(file);
      const uploadForm = new FormData();
      uploadForm.append("image", compressedFile);
      if (formData.img) {
        uploadForm.append("oldImageUrl", formData.img);
      }

      const uploadUrl = API_ENDPOINTS.upload;

      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("auth_token") || ""}`
        },
        body: uploadForm
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || "Upload failed.");
      }

      const data = await res.json();
      setFormData(prev => ({ ...prev, img: data.imageUrl }));
      setRemoveImage(false);
    } catch (err: any) {
      setError(err.message || "Failed to upload image.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(false);
    setError("");

    try {
      const url = isEditing && editData?._id 
        ? `${API_ENDPOINTS.places}/${editData._id}` 
        : API_ENDPOINTS.places;
      
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method: method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("auth_token") || ""}`
        },
        body: JSON.stringify({
          ...formData,
          pricePerPerson: Number(formData.pricePerPerson) || 0,
          maxCapacity: Number(formData.maxCapacity) || 0,
          highlights: formData.highlights.split(",").map(s => s.trim()).filter(Boolean),
          itinerary: formData.itinerary.split("\n").map(s => s.trim()).filter(Boolean),
          removeImage
        })
      });

      if (res.ok) {
        setSuccess(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => {
          setSuccess(false);
          onDone();
        }, 1500);
      } else {
        const data = await res.json();
        setError(data.message || "Failed to save destination.");
      }
    } catch (err) {
      setError("Network error. Please try again.");
    }
  };

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-serif font-semibold text-[#1A1714]">
            {isEditing ? "Edit Destination" : "Add New Destination"}
          </h2>
          <p className="mt-1 text-sm text-[#8A7E74]">Manage core destination details, logistics, and itineraries.</p>
        </div>
        <button onClick={onDone} className="text-sm font-bold text-[#8A7E74] uppercase tracking-wider hover:text-[#1A1714]">
          Cancel
        </button>
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl font-bold text-sm uppercase tracking-wide">
          ✅ Destination saved successfully!
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-bold text-sm uppercase tracking-wide">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-8 bg-white border border-black/5 rounded-2xl shadow-sm space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Destination Name</label>
            <input name="name" value={formData.name} onChange={handleChange} required className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium" placeholder="e.g. Sinhagad Fort" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">URL Slug / ID Key</label>
            <input name="idKey" value={formData.idKey} onChange={handleChange} required className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium" placeholder="e.g. sinhagad-fort" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Category</label>
            <select name="categoryKey" value={formData.categoryKey} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium">
              <option value="forts">Forts</option>
              <option value="hills">Hill Stations</option>
              <option value="beaches">Beaches</option>
              <option value="pilgrim">Pilgrim Sites</option>
            </select>
          </div>
          <div className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Image URL</label>
            
            {(formData.img || (isEditing && editData?.img && !removeImage)) && (
              <div className="relative w-full h-32 rounded-xl overflow-hidden border border-slate-200 group mt-2">
                <img 
                  src={formData.img || editData?.img} 
                  alt="Place Preview" 
                  className="w-full h-full object-cover"
                  onError={(e) => (e.currentTarget.style.display = 'none')}
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <button 
                    type="button"
                    onClick={async () => {
                      const urlToDelete = formData.img || editData?.img;
                      if (urlToDelete) {
                        await fetch(API_ENDPOINTS.upload, {
                          method: "DELETE",
                          headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${localStorage.getItem("auth_token") || ""}`
                          },
                          body: JSON.stringify({ imageUrl: urlToDelete })
                        }).catch(() => {});
                      }
                      setRemoveImage(true);
                      setFormData(prev => ({ ...prev, img: "" }));
                    }}
                    className="px-4 py-2 bg-rose-600 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-lg hover:bg-rose-700 transition"
                  >
                    Remove Image
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col space-y-2 mt-2">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileUpload}
                disabled={uploading}
                className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-white hover:file:bg-primary/90 cursor-pointer"
              />
              
              {uploading && (
                <p className="text-xs text-primary font-bold animate-pulse mt-1 tracking-wider">
                  ☁️ Compressing & uploading to Supabase Storage...
                </p>
              )}

              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-gray-400 font-medium">Or</span>
                <input
                  type="text"
                  name="img"
                  value={formData.img}
                  onChange={handleChange}
                  required={!isEditing && !formData.img}
                  placeholder="paste a URL directly as a fallback"
                  className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-gray-400 transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Description</label>
          <textarea name="desc" value={formData.desc} onChange={handleChange} rows={3} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all resize-none font-medium" placeholder="Tell the story of this place..." />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Price Per Person (₹)</label>
            <input name="pricePerPerson" type="number" value={formData.pricePerPerson} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Max Capacity</label>
            <input name="maxCapacity" type="number" value={formData.maxCapacity} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Best Time to Visit</label>
            <input name="bestTime" value={formData.bestTime} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium" placeholder="e.g. July - Sept" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Distance from City</label>
            <input name="distance" value={formData.distance} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium" placeholder="e.g. 50km from Pune" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Departure Point</label>
            <input name="departureInfo" value={formData.departureInfo} onChange={handleChange} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all font-medium" placeholder="Pickup point" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Highlights (comma separated)</label>
            <textarea name="highlights" value={formData.highlights} onChange={handleChange} rows={4} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all resize-none font-medium" placeholder="Feature 1, Feature 2..." />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Itinerary (one per line)</label>
            <textarea name="itinerary" value={formData.itinerary} onChange={handleChange} rows={4} className="w-full px-4 py-3 bg-slate-50 border rounded-xl outline-none focus:ring-4 focus:ring-primary/10 transition-all resize-none font-medium" placeholder="Day 1: ...&#10;Day 2: ..." />
          </div>
        </div>

        <button type="submit" className="w-full py-4 bg-primary text-white font-black uppercase tracking-widest rounded-xl hover:bg-primary/90 transition-all shadow-xl shadow-primary/20">
          {isEditing ? "🚀 Update Destination" : "✨ Save Destination"}
        </button>
      </form>
    </div>
  );
}
