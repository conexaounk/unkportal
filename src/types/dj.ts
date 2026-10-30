import type { Tables } from "../integrations/supabase/types";

export type DjRecord = Pick<
  Tables<"djs">,
  | "id"
  | "artist_name"
  | "full_name"
  | "genre"
  | "email"
  | "whatsapp"
  | "location"
  | "base_price"
  | "avatar_url"
  | "is_active"
  | "instagram_url"
  | "soundcloud_url"
  | "created_at"
>;
export type DjMedia = Tables<"dj_media">;
export type DjEvent = Pick<
  Tables<"admin_events">,
  "id" | "event_name" | "event_date" | "location" | "cache_value" | "status"
>;
