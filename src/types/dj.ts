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
  | "birth_date"
  | "cpf"
  | "pix_key"
  | "portfolio_url"
  | "instagram_url"
  | "youtube_url"
  | "tiktok_url"
  | "soundcloud_url"
  | "base_price"
  | "avatar_url"
  | "background_image_url"
  | "branding_url"
  | "is_active"
  | "unkash_enabled"
  | "created_at"
  | "updated_at"
  | "visual_identity"
>;
export type DjMedia = Tables<"dj_media">;
export type DjEvent = Pick<
  Tables<"admin_events">,
  "id" | "event_name" | "event_date" | "location" | "cache_value" | "status"
>;
