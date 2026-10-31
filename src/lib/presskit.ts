import { supabase } from '@/integrations/supabase/client'
export const PRESSKIT_ORIGIN = 'https://portal.sejaunk.app'
export function getArtistSlug(name: string) {
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}
export function buildPresskitUrl(identifier: string) {
  return `${PRESSKIT_ORIGIN}?shared=${encodeURIComponent(identifier)}`
}
// Adaptador isolado até regenerar os tipos do Supabase após a migration.
// Não usa any nem exige desabilitar a checagem de tipos do restante do aplicativo.
interface RpcClient {
  rpc(name: 'create_presskit_link' | 'get_presskit_status' | 'unlock_presskit', args: Record<string, unknown>):
    PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>
}
export async function presskitRpc<T>(name: Parameters<RpcClient['rpc']>[0], args: Record<string, unknown>): Promise<T> {
  const { data, error } = await (supabase as unknown as RpcClient).rpc(name, args)
  if (error) {
    if (error.code === '23505') throw new Error('Este nome artístico já está em uso em outro link. O endereço do presskit precisa ser exclusivo.')
    throw new Error(error.message)
  }
  if (!data || typeof data !== 'object') throw new Error('Resposta inválida do servidor.')
  return data as T
}
