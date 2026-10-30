/**
 * Cliente Supabase público para acesso sem autenticação obrigatória
 * Usado para acessar recursos públicos como cartões de pagamento compartilhados
 * 
 * Este cliente NÃO mantém sessão de autenticação, permitindo acesso anônimo
 * a recursos que possuem políticas RLS públicas
 */

import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://ezbbifzmnghlzdcxrbqj.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6YmJpZnptbmdobHpkY3hyYnFqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQzNjk3MzgsImV4cCI6MjA3OTk0NTczOH0.C_A6Qi0rym0frkyEvJ5bEWAKmPv3-Po6yOdwH2_0kig";

/**
 * Cliente Supabase sem autenticação de sessão
 * Ideal para acessar dados públicos em contextos não-autenticados
 */
export const supabasePublic = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    // Desabilitar persistência de sessão
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
    // Configurações adicionais para melhor performance
    global: {
      headers: {
        'X-Client-Info': 'supabase-public-client/1.0.0',
      },
    },
  }
);
