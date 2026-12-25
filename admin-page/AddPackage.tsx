import { useState, useEffect } from "react";
import { Plus, Trash2, Calendar, X } from "lucide-react";
import { API_ENDPOINTS } from "../landing-page/src/config/api";
import { TravelPackage, TourFaq } from "./AdminPage";
import PhotoManager from "./PhotoManager";

interface AddPackageProps {
  isEditing?: boolean;
  editData?: TravelPackage | null;
  onDone?: () => void;
}

export default function AddPackage({
  isEditing = false,
  editData = null,
  onDone = () => {},
}: AddPackageProps) {
  const [formData, setFormData] = useState({
    destination: "",
    price: "",
    maxPeople: "",
    duration: "",
    transport: "",
    pickupPoint: "",
    tripType: "custom" as "fixed" | "custom",
    status: "Active",
    description: "",
    itinerary: "",
    inclusions: "",
    exclusions: "",
  });

  const [photos, setPhotos] = useState<string[]>([]);
  const [departureDates, setDepartureDates] = useState<string[]>([]);
  const [dateInput, setDateInput] = useState("");
  const [faqs, setFaqs] = useState<TourFaq[]>([]);

  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isEditing && editData) {
      const existingPhotos = Array.from(
        new Set(
          [
            ...(Array.isArray(editData.images) ? editData.images : []),
            editData.image || "",
          ].filter(Boolean)
        )
      );
      setFormData({
        destination: editData.destination || "",
        price: String(editData.price ?? ""),
        maxPeople: String(editData.maxPeople ?? ""),
        duration: editData.duration || "",
        transport: editData.transport || "",
        pickupPoint: editData.pickupPoint || "",
        tripType: editData.tripType === "fixed" ? "fixed" : "custom",
        status: editData.status || "Active",
        description: editData.description || "",
        itinerary: Array.isArray(editData.itinerary) ? editData.itinerary.join("\n") : "",
        inclusions: Array.isArray(editData.inclusions) ? editData.inclusions.join("\n") : "",
        exclusions: Array.isArray(editData.exclusions) ? editData.exclusions.join("\n") : "",
      });
      setPhotos(existingPhotos);
      setDepartureDates(Array.isArray(editData.departureDates) ? [...editData.departureDates].sort() : []);
      setFaqs(Array.isArray(editData.faqs) ? editData.faqs : []);
    } else {
      setFormData({
        destination: "",
        price: "",
        maxPeople: "",
        duration: "",
        transport: "",
        pickupPoint: "",
        tripType: "custom",
        status: "Active",
        description: "",
        itinerary: "",
        inclusions: "",
        exclusions: "",
      });
      setPhotos([]);
      setDepartureDates([]);
      setFaqs([]);
    }
  }, [isEditing, editData]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddDate = () => {
    if (!dateInput) return;
    if (!departureDates.includes(dateInput)) {
      setDepartureDates((prev) => [...prev, dateInput].sort());
    }
    setDateInput("");
  };

  const handleRemoveDate = (date: string) => {
    setDepartureDates((prev) => prev.filter((d) => d !== date));
  };

  const handleAddFaq = () => {
    setFaqs((prev) => [...prev, { question: "", answer: "" }]);
  };

  const handleFaqChange = (index: number, field: "question" | "answer", value: string) => {
    setFaqs((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  };

  const handleRemoveFaq = (index: number) => {
    setFaqs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccess(false);
    setError("");

    try {
      const url =
        isEditing && editData?._id
          ? `${API_ENDPOINTS.packages}/${editData._id}`
          : API_ENDPOINTS.packages;

      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("auth_token") || ""}`,
        },
        body: JSON.stringify({
          destination: formData.destination,
          price: Number(formData.price) || 0,
          maxPeople: Number(formData.maxPeople) || 1,
          duration: formData.duration,
          transport: formData.transport,
          pickupPoint: formData.pickupPoint,
          tripType: formData.tripType,
          departureDates: formData.tripType === "fixed" ? departureDates : [],
          status: formData.status,
          description: formData.description,
          itinerary: formData.itinerary.split("\n").map((l) => l.trim()).filter(Boolean),
          inclusions: formData.inclusions.split("\n").map((l) => l.trim()).filter(Boolean),
          exclusions: formData.exclusions.split("\n").map((l) => l.trim()).filter(Boolean),
          faqs: faqs.filter((f) => f.question.trim() && f.answer.trim()),
          images: photos,
          image: photos[0] || "",
        }),
      });

      if (res.ok) {
        setSuccess(true);
        if (!isEditing) {
          setFormData({
            destination: "",
            price: "",
            maxPeople: "",
            duration: "",
            transport: "",
            pickupPoint: "",
            tripType: "custom",
            status: "Active",
            description: "",
            itinerary: "",
            inclusions: "",
            exclusions: "",
          });
          setPhotos([]);
          setDepartureDates([]);
          setFaqs([]);
        }

        setTimeout(() => {
          setSuccess(false);
          if (isEditing) onDone();
        }, 1200);

        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const errorData = await res.json().catch(() => ({}));
        setError(errorData.message || "Failed to save package.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-serif font-semibold text-[#1A1714]">
            {isEditing ? "Edit Package" : "Add Package"}
          </h2>
          <p className="mt-1 text-sm text-[#8A7E74]">
            {isEditing
              ? "Update package details. The shareable tour link stays unchanged."
              : "Fill in the details below to list a new travel package."}
          </p>
        </div>
        {isEditing && (
          <button
            onClick={onDone}
            className="px-4 py-2 text-sm font-bold text-[#8A7E74] uppercase tracking-wider hover:text-[#1A1714] transition-colors"
          >
            Cancel
          </button>
        )}
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl font-semibold text-sm">
          ✅ Package {isEditing ? "updated" : "added"} successfully!
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl font-semibold text-sm">
          ⚠️ {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-8 bg-[#FFFCF7] border border-black/5 rounded-2xl shadow-sm space-y-8">
        {/* Basic Info */}
        <div>
          <h3 className="flex items-center gap-2 pb-2 mb-6 text-lg font-serif font-bold border-b-2 border-[#EDE6D6]">
            <span>📍</span> Basic Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Tour / Destination Name
              </label>
              <input
                type="text"
                name="destination"
                value={formData.destination}
                onChange={handleChange}
                placeholder="e.g. Manali, Himachal Pradesh"
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A]"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Base Price (₹)
              </label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="e.g. 12000"
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A]"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Max People
              </label>
              <input
                type="number"
                name="maxPeople"
                value={formData.maxPeople}
                onChange={handleChange}
                placeholder="e.g. 10"
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A]"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Trip Type
              </label>
              <select
                name="tripType"
                value={formData.tripType}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A]"
              >
                <option value="custom">Custom Trip</option>
                <option value="fixed">Fixed Date Tour</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Visibility Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A]"
              >
                <option value="Active">Active (Visible to Public)</option>
                <option value="Draft">Draft (Admin Only)</option>
                <option value="Inactive">Inactive (Admin Only)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Fixed-Date Departure Picker */}
        {formData.tripType === "fixed" && (
          <div className="p-5 bg-[#F5F0E8]/60 border border-[#EDE6D6] rounded-xl space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#3D3630] uppercase tracking-wider">
              <Calendar className="w-4 h-4 text-[#C75B2A]" />
              Departure Dates
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="px-4 py-2.5 bg-white border border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A] text-sm"
              />
              <button
                type="button"
                onClick={handleAddDate}
                className="px-4 py-2.5 bg-[#C75B2A] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#B54E22] transition"
              >
                + Add Date
              </button>
            </div>

            {departureDates.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {departureDates.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#EDE6D6] text-xs font-semibold text-[#3D3630]"
                  >
                    {d}
                    <button
                      type="button"
                      onClick={() => handleRemoveDate(d)}
                      aria-label={`Remove date ${d}`}
                      className="text-rose-600 hover:text-rose-800"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Photos & Details */}
        <div className="space-y-6">
          <h3 className="flex items-center gap-2 pb-2 text-lg font-serif font-bold border-b-2 border-[#EDE6D6]">
            <span>✨</span> Photos &amp; Tour Details
          </h3>

          <PhotoManager photos={photos} onChange={setPhotos} onError={setError} />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Duration
              </label>
              <input
                type="text"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                placeholder="e.g. 5 Days / 4 Nights"
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Transport
              </label>
              <input
                type="text"
                name="transport"
                value={formData.transport}
                onChange={handleChange}
                placeholder="e.g. AC Tempo Traveller"
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Pickup Point
              </label>
              <input
                type="text"
                name="pickupPoint"
                value={formData.pickupPoint}
                onChange={handleChange}
                placeholder="e.g. Dadar / Pune Station"
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              placeholder="Brief summary of the package..."
              className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A] resize-none"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
              Itinerary (One day per line)
            </label>
            <textarea
              name="itinerary"
              value={formData.itinerary}
              onChange={handleChange}
              rows={4}
              placeholder="Day 1: Arrival & Sightseeing&#10;Day 2: Full day tour..."
              className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Inclusions (One per line)
              </label>
              <textarea
                name="inclusions"
                value={formData.inclusions}
                onChange={handleChange}
                rows={4}
                placeholder="Breakfast & Dinner&#10;AC Transport&#10;Entry tickets"
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A] resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Exclusions (One per line)
              </label>
              <textarea
                name="exclusions"
                value={formData.exclusions}
                onChange={handleChange}
                rows={4}
                placeholder="Personal expenses&#10;Travel insurance"
                className="w-full px-4 py-3 bg-[#F5F0E8] border-[1.5px] border-[#EDE6D6] rounded-xl outline-none focus:border-[#C75B2A] resize-none"
              />
            </div>
          </div>

          {/* Common Questions (FAQs) */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold tracking-wider text-[#3D3630] uppercase">
                Common Questions (FAQs)
              </label>
              <button
                type="button"
                onClick={handleAddFaq}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-[#F5F0E8] hover:bg-[#EDE6D6] text-[#3D3630] rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            </div>

            {faqs.map((faq, idx) => (
              <div key={idx} className="p-4 bg-[#F5F0E8]/60 border border-[#EDE6D6] rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => handleFaqChange(idx, "question", e.target.value)}
                    placeholder="Question"
                    className="flex-1 px-3 py-2 text-sm bg-white border border-[#EDE6D6] rounded-lg outline-none focus:border-[#C75B2A]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFaq(idx)}
                    aria-label="Remove question"
                    className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  value={faq.answer}
                  onChange={(e) => handleFaqChange(idx, "answer", e.target.value)}
                  rows={2}
                  placeholder="Answer"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#EDE6D6] rounded-lg outline-none focus:border-[#C75B2A] resize-none"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 font-bold tracking-wide text-white uppercase transition-all bg-[#C75B2A] rounded-xl hover:bg-[#B54E22] text-sm"
          >
            {isEditing ? "🚀 Update Package" : "✈️ Add Package"}
          </button>

          {isEditing && (
            <button
              type="button"
              onClick={onDone}
              className="px-6 py-3 font-bold tracking-wide text-[#8A7E74] uppercase border-[1.5px] border-[#EDE6D6] rounded-xl hover:bg-[#EDE6D6] transition-all text-sm"
            >
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
