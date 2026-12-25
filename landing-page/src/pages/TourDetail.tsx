import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Compass,
  CheckCircle2,
  XCircle,
  MessageCircle,
  Share2,
  HelpCircle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import ImageGallery from "@/components/ImageGallery";
import { SeoHead } from "@/components/SeoHead";
import { API_ENDPOINTS } from "@/config/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import {
  buildWhatsAppUrl,
  formatDepartureDate,
  getUpcomingDates,
} from "@/utils/tourHelpers";

interface TourFaq {
  question: string;
  answer: string;
}

interface TourDetailData {
  _id: string;
  slug?: string;
  destination: string;
  price: number;
  maxPeople: number;
  image?: string;
  images?: string[];
  duration?: string;
  description?: string;
  itinerary?: string[];
  transport?: string;
  tripType?: "fixed" | "custom";
  departureDates?: string[];
  pickupPoint?: string;
  inclusions?: string[];
  exclusions?: string[];
  faqs?: TourFaq[];
  status?: string;
}

export default function TourDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { token } = useAuth();
  const [tour, setTour] = useState<TourDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const fetchTour = async () => {
      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      setLoading(true);
      setNotFound(false);
      try {
        const headers: Record<string, string> = {};
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        const res = await fetch(`${API_ENDPOINTS.packages}/${encodeURIComponent(slug)}`, {
          headers,
        });
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = await res.json();
        setTour(data);
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    fetchTour();
  }, [slug, token]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share && tour) {
      try {
        await navigator.share({
          title: tour.destination,
          text: `Check out ${tour.destination} on Muhurta Yatra`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Tour link copied!");
    } catch {
      toast.info(shareUrl);
    }
  };

  if (loading) {
    return (
      <main className="pt-28 pb-20 px-4 container-wide">
        <div className="animate-pulse space-y-6 max-w-4xl mx-auto">
          <div className="h-8 w-40 bg-muted rounded-lg" />
          <div className="aspect-[16/9] bg-muted rounded-2xl" />
          <div className="h-10 w-2/3 bg-muted rounded-lg" />
          <div className="h-24 bg-muted rounded-xl" />
        </div>
      </main>
    );
  }

  if (notFound || !tour) {
    return (
      <main className="pt-32 pb-24 px-4 text-center container-wide">
        <h1 className="font-heading text-3xl font-bold text-foreground mb-3">
          Tour Not Found
        </h1>
        <p className="text-muted-foreground mb-6">
          This tour may no longer be available or the link is incorrect.
        </p>
        <Button variant="hero" asChild>
          <Link to="/">Back to Home</Link>
        </Button>
      </main>
    );
  }

  const galleryImages = Array.from(
    new Set([...(tour.images || []), tour.image || ""].filter(Boolean))
  );
  const upcomingDates = getUpcomingDates(tour.departureDates);
  const isFixed = tour.tripType === "fixed";
  const hasFutureDates = isFixed && upcomingDates.length > 0;

  const bookWhatsAppUrl = buildWhatsAppUrl(
    `Hi Muhurta Yatra, I'm interested in booking "${tour.destination}". Please share more details.`
  );
  const askNextDateUrl = buildWhatsAppUrl(
    `Hi Muhurta Yatra, when is the next departure date for "${tour.destination}"?`
  );
  const customTripUrl = buildWhatsAppUrl(
    `Hi Muhurta Yatra, I'd like to plan a custom trip for "${tour.destination}". Can you help me?`
  );

  const primaryWhatsAppUrl = isFixed && !hasFutureDates ? askNextDateUrl : bookWhatsAppUrl;
  const primaryWhatsAppLabel = isFixed && !hasFutureDates ? "Ask for next date" : "Book on WhatsApp";

  return (
    <main className="pt-24 md:pt-28 pb-28 md:pb-20 bg-background">
      <SeoHead
        title={`${tour.destination} | Muhurta Yatra`}
        description={
          tour.description
            ? tour.description.slice(0, 155)
            : `Explore ${tour.destination} with Muhurta Yatra.`
        }
        path={`/tours/${tour.slug || tour._id}`}
        image={galleryImages[0]}
        noIndex={tour.status !== "Active"}
        structuredData={
          tour.status === "Active"
            ? {
                "@context": "https://schema.org",
                "@type": "TouristTrip",
                name: tour.destination,
                description: tour.description || undefined,
                image: galleryImages[0] || undefined,
                url: `https://www.muhurtayatra.com/tours/${tour.slug || tour._id}`,
                provider: {
                  "@type": "TravelAgency",
                  name: "Muhurta Yatra",
                  url: "https://www.muhurtayatra.com",
                },
                ...(tour.price > 0
                  ? {
                      offers: {
                        "@type": "Offer",
                        price: tour.price,
                        priceCurrency: "INR",
                      },
                    }
                  : {}),
              }
            : undefined
        }
      />
      <div className="container-wide px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        {/* Top Navigation & Share */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            All Tours
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleShare}
            className="rounded-xl gap-2"
          >
            <Share2 className="w-4 h-4" />
            Share
          </Button>
        </div>

        {/* Gallery */}
        <ImageGallery
          images={galleryImages}
          alt={tour.destination}
          aspectClassName="aspect-[16/9] rounded-2xl"
          className="mb-8"
        />

        {/* Header Info */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {tour.duration && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                  <Clock className="w-3.5 h-3.5" />
                  {tour.duration}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted text-foreground text-xs font-bold uppercase tracking-wider">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                {isFixed ? "Fixed Date Tour" : "Custom Trip"}
              </span>
              {tour.status && tour.status !== "Active" && (
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase">
                  {tour.status} (Admin Preview)
                </span>
              )}
            </div>

            <h1 className="font-heading text-3xl md:text-5xl font-bold text-foreground">
              {tour.destination}
            </h1>
          </div>

          {tour.price > 0 && (
            <div className="bg-card border border-border rounded-2xl p-5 shrink-0 md:text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Starting from
              </p>
              <p className="text-3xl font-bold text-primary mt-1">
                ₹{tour.price.toLocaleString("en-IN")}
              </p>
            </div>
          )}
        </div>

        {/* Key Details Grid (only renders non-empty items) */}
        {(tour.pickupPoint || tour.transport || tour.maxPeople > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {tour.pickupPoint && (
              <div className="p-4 bg-muted/60 rounded-xl border border-border flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Pickup Point
                  </p>
                  <p className="text-sm font-semibold text-foreground mt-0.5">
                    {tour.pickupPoint}
                  </p>
                </div>
              </div>
            )}

            {tour.transport && (
              <div className="p-4 bg-muted/60 rounded-xl border border-border flex items-start gap-3">
                <Compass className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Transport
                  </p>
                  <p className="text-sm font-semibold text-foreground mt-0.5">
                    {tour.transport}
                  </p>
                </div>
              </div>
            )}

            {tour.maxPeople > 0 && (
              <div className="p-4 bg-muted/60 rounded-xl border border-border flex items-start gap-3">
                <Users className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Group Size
                  </p>
                  <p className="text-sm font-semibold text-foreground mt-0.5">
                    Up to {tour.maxPeople} Guests
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Description */}
        {tour.description && (
          <section className="mb-8">
            <p className="text-foreground/85 text-base leading-relaxed whitespace-pre-line">
              {tour.description}
            </p>
          </section>
        )}

        {/* Fixed-Date Departure Dates */}
        {isFixed && (
          <section className="glass-card p-6 mb-8">
            <h2 className="font-heading text-xl font-bold text-foreground mb-3 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Upcoming Departure Dates
            </h2>
            {hasFutureDates ? (
              <div className="flex flex-wrap gap-2.5">
                {upcomingDates.map((d) => (
                  <span
                    key={d}
                    className="px-4 py-2 rounded-xl bg-primary/10 text-primary font-semibold text-sm border border-primary/20"
                  >
                    {formatDepartureDate(d)}
                  </span>
                ))}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">
                  No upcoming fixed dates are currently scheduled.
                </p>
                <Button
                  type="button"
                  variant="hero"
                  className="bg-[#25D366] hover:bg-[#20bd5a] text-white border-none gap-2"
                  asChild
                >
                  <a href={askNextDateUrl} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="w-4 h-4" />
                    Ask for next date
                  </a>
                </Button>
              </div>
            )}
          </section>
        )}

        {/* Itinerary */}
        {Array.isArray(tour.itinerary) && tour.itinerary.length > 0 && (
          <section className="glass-card p-6 mb-8">
            <h2 className="font-heading text-xl font-bold text-foreground mb-4">
              Itinerary
            </h2>
            <ol className="space-y-3">
              {tour.itinerary.map((step, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-foreground/85">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Inclusions & Exclusions */}
        {((tour.inclusions && tour.inclusions.length > 0) ||
          (tour.exclusions && tour.exclusions.length > 0)) && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {tour.inclusions && tour.inclusions.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="font-heading text-xl font-bold text-foreground mb-4">
                  Inclusions
                </h2>
                <ul className="space-y-2.5">
                  {tour.inclusions.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/85">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tour.exclusions && tour.exclusions.length > 0 && (
              <div className="glass-card p-6">
                <h2 className="font-heading text-xl font-bold text-foreground mb-4">
                  Exclusions
                </h2>
                <ul className="space-y-2.5">
                  {tour.exclusions.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/85">
                      <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        {/* Common Questions (FAQs) */}
        {Array.isArray(tour.faqs) && tour.faqs.length > 0 && (
          <section className="glass-card p-6 mb-10">
            <h2 className="font-heading text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              Common Questions
            </h2>
            <div className="space-y-4">
              {tour.faqs.map((faq, i) => (
                <div key={i} className="border-b border-border last:border-none pb-4 last:pb-0">
                  <h3 className="font-semibold text-foreground text-sm md:text-base">
                    {faq.question}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Desktop & Tablet Action Box */}
        <section className="bg-primary/5 border border-primary/20 rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-2xl font-bold text-foreground">
              Ready for {tour.destination}?
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Message us on WhatsApp to book or customize this journey.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            <Button
              type="button"
              variant="hero"
              size="lg"
              className="flex-1 sm:flex-none bg-[#25D366] hover:bg-[#20bd5a] text-white border-none gap-2 rounded-xl"
              asChild
            >
              <a href={primaryWhatsAppUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="w-4 h-4" />
                {primaryWhatsAppLabel}
              </a>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="flex-1 sm:flex-none rounded-xl gap-2"
              asChild
            >
              <a href={customTripUrl} target="_blank" rel="noopener noreferrer">
                Plan a custom trip
              </a>
            </Button>
          </div>
        </section>
      </div>

      {/* Mobile Sticky Bottom WhatsApp Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-md border-t border-border p-3 shadow-lg flex gap-2">
        <Button
          type="button"
          variant="hero"
          className="flex-1 bg-[#25D366] hover:bg-[#20bd5a] text-white border-none gap-1.5 rounded-xl text-xs"
          asChild
        >
          <a href={primaryWhatsAppUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="w-4 h-4" />
            {primaryWhatsAppLabel}
          </a>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="rounded-xl text-xs px-3"
          asChild
        >
          <a href={customTripUrl} target="_blank" rel="noopener noreferrer">
            Custom Trip
          </a>
        </Button>
      </div>
    </main>
  );
}
