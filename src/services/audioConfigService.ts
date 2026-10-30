import { supabase } from '../integrations/supabase/client';

export interface AudioConfig {
  id?: string;
  song_name: string;
  composer: string;
  audio_url: string;
  audio_duration?: number | null;
  trim_start?: number | null;
  trim_end?: number | null;
  volume?: number | null;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

/**
 * Busca a configuração de áudio ativa para o login
 */
export async function getActiveAudioConfig(): Promise<AudioConfig | null> {
  try {
    console.log('[DEBUG] Iniciando busca de audioConfig ativo...');

    const { data, error } = await supabase
      .from('login_audio_config')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    console.log('[DEBUG] AudioConfig ativo encontrado:', data);
    console.log('[DEBUG] Erro na busca ativa:', error);

    if (error) {
      const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
      console.error('Erro ao buscar config de áudio:', errorMessage);
      return null;
    }

    if (!data) {
      console.log('[DEBUG] Nenhuma config ativa encontrada');
      return null;
    }

    return data;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    console.error('Erro ao buscar config de áudio:', errorMessage);
    return null;
  }
}

/**
 * Busca todas as configurações de áudio
 */
export async function getAllAudioConfigs(): Promise<AudioConfig[]> {
  try {
    const { data, error } = await supabase
      .from('login_audio_config')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
      console.error('Erro ao buscar configs de áudio:', errorMessage);
      return [];
    }

    return data || [];
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    console.error('Erro ao buscar configs de áudio:', errorMessage);
    return [];
  }
}

/**
 * Cria ou atualiza uma configuração de áudio
 */
export async function saveAudioConfig(config: AudioConfig): Promise<AudioConfig | null> {
  try {
    // Se há ID, atualizar. Senão, criar
    if (config.id) {
      const { data, error } = await supabase
        .from('login_audio_config')
          .update({
          song_name: config.song_name,
          composer: config.composer,
          audio_url: config.audio_url,
          audio_duration: config.audio_duration,
          trim_start: config.trim_start,
          trim_end: config.trim_end,
          volume: config.volume,
          is_active: !!config.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', config.id)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // Desativar outras configs se esta é a ativa
      if (config.is_active) {
        await supabase
          .from('login_audio_config')
          .update({ is_active: false })
          .eq('is_active', true);
      }

      const { data, error } = await supabase
        .from('login_audio_config')
          .insert({
          song_name: config.song_name,
          composer: config.composer,
          audio_url: config.audio_url,
          audio_duration: config.audio_duration,
          trim_start: config.trim_start || 0,
          trim_end: config.trim_end || 100,
          volume: config.volume || 0.5,
          is_active: !!config.is_active,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    console.error('Erro ao salvar config de áudio:', errorMessage);
    return null;
  }
}

/**
 * Ativa uma configuração de áudio (desativa as outras)
 */
export async function activateAudioConfig(configId: string): Promise<boolean> {
  try {
    // Desativar todas as outras
    await supabase
      .from('login_audio_config')
      .update({ is_active: false })
      .neq('id', configId);

    // Ativar a selecionada
    const { error } = await supabase
      .from('login_audio_config')
      .update({ is_active: true, updated_at: new Date().toISOString() })
      .eq('id', configId);

    if (error) throw error;
    console.log('[DEBUG] Config ativada com sucesso:', configId);
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    console.error('Erro ao ativar config de áudio:', errorMessage);
    return false;
  }
}

/**
 * Deleta uma configuração de áudio
 */
export async function deleteAudioConfig(configId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('login_audio_config')
      .delete()
      .eq('id', configId);

    if (error) throw error;
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    console.error('Erro ao deletar config de áudio:', errorMessage);
    return false;
  }
}

/**
 * Upload de arquivo de áudio para storage
 */
export async function uploadAudioFile(
  file: File,
  fileName: string
): Promise<string | null> {
  try {
    const timestamp = Date.now();
    const path = `login-music/${timestamp}-${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('login-music')
      .upload(path, file, { upsert: false });

    if (uploadError) throw uploadError;

    // Obter URL pública
    const { data } = supabase.storage
      .from('login-music')
      .getPublicUrl(path);

    return data?.publicUrl || null;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    console.error('Erro ao upload de áudio:', errorMessage);
    return null;
  }
}

/**
 * Deleta arquivo de áudio do storage
 */
export async function deleteAudioFile(audioUrl: string): Promise<boolean> {
  try {
    // Extrair o path da URL pública
    const urlParts = audioUrl.split('/storage/v1/object/public/login-music/');
    if (!urlParts[1]) return false;

    const path = urlParts[1];

    const { error } = await supabase.storage
      .from('login-music')
      .remove([path]);

    if (error) throw error;
    return true;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
    console.error('Erro ao deletar arquivo de áudio:', errorMessage);
    return false;
  }
}
