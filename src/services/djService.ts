import { supabase } from '@/integrations/supabase/client';

export interface DJ {
  id: string;
  full_name: string;
  artist_name?: string | null;
  email: string;
  avatar_url?: string | null;
  background_image_url?: string | null;
  instagram_url?: string | null;
  youtube_url?: string | null;
  tiktok_url?: string | null;
  soundcloud_url?: string | null;
  created_at: string;
}

export const djService = {
  async getAllDJs(): Promise<DJ[]> {
    const { data, error } = await supabase
      .from('djs')
      .select('id, full_name, artist_name, email, avatar_url, background_image_url, instagram_url, youtube_url, tiktok_url, soundcloud_url')
      .order('artist_name', { ascending: true });

    if (error) throw error;

    return (data || []).map((dj) => ({
      id: dj.id,
      full_name: dj.full_name || dj.artist_name || dj.email,
      artist_name: dj.artist_name,
      email: dj.email,
      avatar_url: dj.avatar_url,
      background_image_url: dj.background_image_url,
      instagram_url: dj.instagram_url,
      youtube_url: dj.youtube_url,
      tiktok_url: dj.tiktok_url,
      soundcloud_url: dj.soundcloud_url,
      created_at: new Date().toISOString(),
    }));
  },

  async getDJById(id: string): Promise<DJ | null> {
    const { data, error } = await supabase
      .from('djs')
      .select('id, full_name, artist_name, email, avatar_url, background_image_url, instagram_url, youtube_url, tiktok_url, soundcloud_url')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      id: data.id,
      full_name: data.full_name || data.artist_name || data.email,
      artist_name: data.artist_name || undefined,
      email: data.email,
      avatar_url: data.avatar_url || undefined,
      background_image_url: data.background_image_url || undefined,
      instagram_url: data.instagram_url || undefined,
      youtube_url: data.youtube_url || undefined,
      tiktok_url: data.tiktok_url || undefined,
      soundcloud_url: data.soundcloud_url || undefined,
      created_at: new Date().toISOString(),
    };
  },
};
