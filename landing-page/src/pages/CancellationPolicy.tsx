import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { SeoHead } from "@/components/SeoHead";
import { CONTACT } from "@/config/contact";

export default function CancellationPolicy() {
  return (
    <main className="pt-28 pb-20 px-4 bg-background min-h-[75vh]">
      <SeoHead
        title="Cancellation Policy | Muhurta Yatra"
        description="Cancellation Policy for Muhurta Yatra."
        path="/cancellation-policy"
        noIndex
      />
      <div className="container-wide max-w-3xl mx-auto">
        <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground mb-4">
          Cancellation Policy
        </h1>
        <p className="text-muted-foreground leading-relaxed mb-6">
          Our Cancellation Policy is currently being finalized. For trip-specific cancellation
          terms, please reach out to us at{" "}
          <a
            href={`mailto:${CONTACT.businessEmail}`}
            className="text-primary underline underline-offset-4"
          >
            {CONTACT.businessEmail}
          </a>
          .
        </p>
        <Button variant="outline" asChild>
          <Link to="/">Back to Home</Link>
        </Button>
      </div>
    </main>
  );
}
