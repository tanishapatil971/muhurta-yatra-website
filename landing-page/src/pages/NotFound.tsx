import { Link } from "react-router-dom";
import { Compass, Home, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SeoHead } from "@/components/SeoHead";
import { buildWhatsAppUrl } from "@/utils/tourHelpers";

export default function NotFound() {
  return (
    <main className="min-h-[80vh] flex items-center justify-center bg-background px-4 pt-24 pb-16">
      <SeoHead
        title="Page Not Found | Muhurta Yatra"
        description="The page you are looking for could not be found."
        noIndex
      />
      <div className="glass-card max-w-lg w-full p-8 md:p-10 text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-primary mb-2">404</p>
        <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground mb-3">
          Page Not Found
        </h1>
        <p className="text-muted-foreground text-sm md:text-base mb-8">
          The page you are looking for may have moved or does not exist. Explore our tours or reach
          out on WhatsApp for help.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button variant="hero" asChild>
            <Link to="/" className="gap-2">
              <Home className="w-4 h-4" />
              Back to Home
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/places" className="gap-2">
              <Compass className="w-4 h-4" />
              Explore Places
            </Link>
          </Button>
          <Button
            variant="outline"
            className="border-[#25D366] text-[#25D366] hover:bg-[#25D366] hover:text-white"
            asChild
          >
            <a
              href={buildWhatsAppUrl("Hello, I need help finding a tour on Muhurta Yatra.")}
              target="_blank"
              rel="noopener noreferrer"
              className="gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          </Button>
        </div>
      </div>
    </main>
  );
}
