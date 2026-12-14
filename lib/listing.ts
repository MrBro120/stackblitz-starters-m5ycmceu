import { supabase } from "./supabase";

// Shared helpers for rent / sale listings and video links.

export type ListingType = "rent" | "sale";

export const LAND_TITLES = ["Private Mailo", "Mailo", "Freehold", "Leasehold", "Customary"];

export function isSale(p: { listing_type?: string | null }): boolean {
  return p.listing_type === "sale";
}

// Returns a safe https link, or null if the text is not a valid web link.
export function safeVideoUrl(raw?: string | null): string | null {
  if (!raw) return null;
  let value = raw.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = "https://" + value;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname.includes(".")) return null;
    return url.toString();
  } catch {
    return null;
  }
}

// Friendly name of where the video lives, for the button text.
export function videoPlatform(url: string): string {
  let host = "";
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return "the video";
  }
  if (host.includes("tiktok")) return "TikTok";
  if (host.includes("facebook") || host.includes("fb.watch") || host.includes("fb.com")) return "Facebook";
  if (host.includes("youtube") || host.includes("youtu.be")) return "YouTube";
  if (host.includes("instagram")) return "Instagram";
  if (host.includes("drive.google")) return "Google Drive";
  if (host.includes("wa.me") || host.includes("whatsapp")) return "WhatsApp";
  return host.replace(/^www\./, "");
}

// Home page query. The newer columns (listing_type, video_url ...) are added to
// the database with the supplied SQL. If they are not there yet, we fall back to
// the old column list so the site never goes blank.
export async function loadApprovedProperties(): Promise<{
  data: Record<string, unknown>[] | null;
  error: unknown;
}> {
  const base =
    "id, title, location, property_type, monthly_rent, bedrooms, description, status, created_at";
  const full = base + ", listing_type, video_url, land_size, land_title, negotiable";

  const first = await supabase
    .from("properties")
    .select(full)
    .eq("status", "Approved")
    .order("created_at", { ascending: false });

  if (!first.error) {
    return { data: first.data as unknown as Record<string, unknown>[], error: null };
  }

  const second = await supabase
    .from("properties")
    .select(base)
    .eq("status", "Approved")
    .order("created_at", { ascending: false });

  return {
    data: (second.data as unknown as Record<string, unknown>[]) ?? null,
    error: second.error,
  };
}
