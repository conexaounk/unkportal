/**
 * Utility functions for Supabase storage URLs
 */

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://ezbbifzmnghlzdcxrbqj.supabase.co';

/**
 * Generates a slug from DJ name (artist_name or full_name)
 * Example: "Suzy Prado" -> "dj-suzy-prado"
 */
export const getDJSlug = (djName: string): string => {
  if (!djName) return '';
  
  let normalized = djName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove accents
    .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
    .trim()
    .replace(/\s+/g, '-'); // Replace spaces with hyphens
  
  // Remove duplicate "dj-" prefixes and ensure single "dj-" at start
  normalized = normalized.replace(/^(dj-)+/, ''); // Remove all dj- prefixes
  return `dj-${normalized}`;
};

/**
 * Gets the avatar URL for a DJ from the avatars bucket
 * Structure: avatars/{dj-slug}/{filename}
 */
export const getDJAvatarUrl = async (djName: string): Promise<string | null> => {
  if (!djName) return null;
  
  const slug = getDJSlug(djName);
  const bucketUrl = `${SUPABASE_URL}/storage/v1/object/public/avatars/${slug}`;
  
  // Try to fetch the folder contents to find the first image
  try {
    const response = await fetch(`${SUPABASE_URL}/storage/v1/object/list/avatars`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prefix: `${slug}/`,
        limit: 1,
      }),
    });
    
    if (response.ok) {
      const files = await response.json();
      if (files && files.length > 0 && !files[0].name.startsWith('.')) {
        return `${bucketUrl}/${files[0].name}`;
      }
    }
  } catch (error) {
    console.warn('Error fetching avatar from storage:', error);
  }
  
  return null;
};

/**
 * Gets the direct URL for avatar folder (for listing files)
 */
export const getAvatarBucketPath = (djName: string): string => {
  const slug = getDJSlug(djName);
  return `${SUPABASE_URL}/storage/v1/object/public/avatars/${slug}`;
};

/**
 * Gets the presskit bucket URL for a DJ
 * Structure: dj-presskit/{dj-slug}/{category}/{filename}
 */
export const getPresskitBucketPath = (djName: string): string => {
  const slug = getDJSlug(djName);
  return `${SUPABASE_URL}/storage/v1/object/public/dj-presskit/${slug}`;
};

/**
 * Builds a full URL for a file in the avatars bucket
 */
export const buildAvatarUrl = (djName: string, fileName: string): string => {
  const slug = getDJSlug(djName);
  return `${SUPABASE_URL}/storage/v1/object/public/avatars/${slug}/${fileName}`;
};

/**
 * Builds a full URL for a file in the presskit bucket
 */
export const buildPresskitUrl = (djName: string, category: string, fileName: string): string => {
  const slug = getDJSlug(djName);
  return `${SUPABASE_URL}/storage/v1/object/public/dj-presskit/${slug}/${category}/${fileName}`;
};
