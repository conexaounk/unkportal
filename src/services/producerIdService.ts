import { supabase } from '@/integrations/supabase/client';

const SUPABASE_URL = 'https://vbfsvbgrpexuzmvzvlpb.supabase.co';

interface ProducerIdResponse {
  producer_id: string | null;
}

/**
 * Fetches the current user's producer ID via the producers-get-id Edge Function.
 * This function calls an RPC that evaluates auth.uid() with the user's JWT,
 * allowing the database to determine the producer ID based on the authenticated user.
 *
 * @returns The producer_id for the current user, or null if not a producer
 * @throws Error if the JWT is invalid or the function call fails
 */
export async function getProducerIdForCurrentUser(): Promise<string | null> {
  try {
    // Get the current session to obtain the JWT token
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      console.error('❌ Failed to get session:', sessionError?.message || 'No session found');
      throw new Error('User not authenticated');
    }

    const jwt = session.access_token;

    // Call the producers-get-id Edge Function
    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/producers-get-id`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwt}`,
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error('❌ Edge Function error:', errorData);
      throw new Error(errorData.error || 'Failed to get producer ID');
    }

    const data: ProducerIdResponse = await response.json();
    console.log('✅ Producer ID retrieved:', data.producer_id);

    return data.producer_id;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Error fetching producer ID:', errorMessage);
    throw error;
  }
}

/**
 * Fetches the producer ID and logs any errors without throwing.
 * Useful for operations where a missing producer ID is acceptable.
 * 
 * @returns The producer_id for the current user, or null if not available
 */
export async function getProducerIdSafely(): Promise<string | null> {
  try {
    return await getProducerIdForCurrentUser();
  } catch (error) {
    console.warn('⚠️ Could not fetch producer ID (this is okay if user is not a producer)');
    return null;
  }
}
