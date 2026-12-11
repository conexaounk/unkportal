export type DjRecord = {
  id: string;
  artist_name: string | null;
  full_name: string;
  genre: string | null;
  email: string;
  whatsapp: number | string | null;
  location: string | null;
  birth_date: string | null;
  cpf: string | null;
  pix_key: string | null;
  portfolio_url: string | null;
  instagram_url: string | null;
  youtube_url: string | null;
  tiktok_url: string | null;
  soundcloud_url: string | null;
  branding_url: string | null;
  base_price: number | null;
  avatar_url: string | null;
  background_image_url: string | null;
  is_active: boolean | null;
  unkash_enabled: boolean | null;
  created_at: string | null;
};

export type DjMedia = {
  id: string;
  dj_id: string;
  file_name: string;
  file_url: string;
  file_type: string;
  category: string;
  file_size: number | null;
  created_at: string;
  updated_at: string;
  description?: string | null;
};

export type DjEvent = {
  id: string;
  event_name: string;
  event_date: string;
  location: string | null;
  cache_value: number | null;
  status: string | null;
};
