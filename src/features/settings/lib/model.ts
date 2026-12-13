import type { Tables } from "@/integrations/supabase/types";

export type ProfileSettings = Pick<
  Tables<"profiles">,
  | "id"
  | "full_name"
  | "email"
  | "artist_name"
  | "location"
  | "birth_date"
  | "pix_key"
  | "portfolio_url"
  | "instagram_url"
  | "youtube_url"
  | "avatar_url"
  | "phone"
  | "whatsapp"
  | "genre"
  | "base_price"
  | "rider_requirements"
  | "goals"
  | "program_start"
  | "bio"
  | "is_admin"
  | "role"
>;

export type ProfileForm = Omit<ProfileSettings, "id" | "is_admin" | "role" | "email">;
