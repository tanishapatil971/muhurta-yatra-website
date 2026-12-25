import { CONTACT } from "@/config/contact";

export function getTodayIST(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function getUpcomingDates(dates?: string[]): string[] {
  if (!Array.isArray(dates) || dates.length === 0) return [];
  const todayIST = getTodayIST();
  return Array.from(new Set(dates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= todayIST))).sort();
}

export function formatDepartureDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  return dateObj.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function buildWhatsAppUrl(message: string): string {
  const phoneNumber = `91${CONTACT.phone.replace(/\s+/g, "")}`;
  return `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
}
