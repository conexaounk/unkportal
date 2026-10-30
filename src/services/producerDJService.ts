import { supabase } from '@/integrations/supabase/client';

export interface ContractedDJData {
  id: string;
  artist_name: string;
  avatar_url: string | null;
  genre: string | null;
  background_image_url: string | null;
  base_price: number | null;
  instagram_url: string | null;
  eventCount: number;
  nextEventDate: string | null;
}

interface ProducerEvent {
  id: string;
  event_date: string | null;
  dj_id: string | null;
}

interface EventDJ {
  event_id: string;
  dj_id: string;
}

interface DJRecord {
  id: string;
  artist_name: string | null;
  avatar_url: string | null;
  genre: string | null;
  background_image_url: string | null;
  base_price: number | null;
  instagram_url: string | null;
}

/**
 * Busca os DJs contratados usando o ID do cadastro do produtor. Os eventos
 * existentes podem ter o vínculo salvo diretamente em admin_events.dj_id ou
 * na relação event_djs, então as duas fontes são combinadas e deduplicadas.
 */
export async function fetchProducerContractedDJs(
  producerId: string,
  producerProfileId?: string | null
): Promise<ContractedDJData[]> {
  const producerIds = [...new Set([producerId, producerProfileId].filter((id): id is string => Boolean(id)))];
  const { data: events, error: eventsError } = await supabase
    .from('admin_events')
    .select('id, event_date, dj_id')
    .in('producer_id', producerIds);

  if (eventsError) {
    console.error('Erro ao carregar eventos do produtor:', eventsError);
    throw new Error(`Não foi possível carregar os eventos do produtor: ${eventsError.message}`);
  }

  const producerEvents = (events ?? []) as ProducerEvent[];
  if (producerEvents.length === 0) return [];

  const eventIds = producerEvents.map((event) => event.id);
  const { data: eventDJs, error: eventDJsError } = await supabase
    .from('event_djs')
    .select('event_id, dj_id')
    .in('event_id', eventIds);

  if (eventDJsError) {
    console.error('Erro ao carregar DJs dos eventos do produtor:', eventDJsError);
    throw new Error(`Não foi possível carregar os DJs dos eventos: ${eventDJsError.message}`);
  }

  const associationByKey = new Map<string, EventDJ>();
  for (const event of producerEvents) {
    if (event.dj_id) {
      associationByKey.set(`${event.id}:${event.dj_id}`, { event_id: event.id, dj_id: event.dj_id });
    }
  }
  for (const association of (eventDJs ?? []) as EventDJ[]) {
    associationByKey.set(`${association.event_id}:${association.dj_id}`, association);
  }

  const associations = [...associationByKey.values()];
  const djIds = [...new Set(associations.map((association) => association.dj_id))];
  if (djIds.length === 0) return [];

  const { data: djs, error: djsError } = await supabase
    .from('djs')
    .select('id, artist_name, avatar_url, genre, background_image_url, base_price, instagram_url')
    .in('id', djIds);

  if (djsError) {
    console.error('Erro ao carregar perfis dos DJs contratados:', djsError);
    throw new Error(`Não foi possível carregar os perfis dos DJs: ${djsError.message}`);
  }

  const eventById = new Map(producerEvents.map((event) => [event.id, event]));
  const djById = new Map(((djs ?? []) as DJRecord[]).map((dj) => [dj.id, dj]));
  const contractedDJs = new Map<string, ContractedDJData>();

  for (const association of associations) {
    const dj = djById.get(association.dj_id);
    if (!dj) continue;

    const eventDate = eventById.get(association.event_id)?.event_date ?? null;
    let contractedDJ = contractedDJs.get(dj.id);
    if (!contractedDJ) {
      contractedDJ = {
        id: dj.id,
        artist_name: dj.artist_name || 'DJ',
        avatar_url: dj.avatar_url,
        genre: dj.genre,
        background_image_url: dj.background_image_url,
        base_price: dj.base_price,
        instagram_url: dj.instagram_url,
        eventCount: 0,
        nextEventDate: null,
      };
      contractedDJs.set(dj.id, contractedDJ);
    }

    contractedDJ.eventCount += 1;
    if (
      eventDate &&
      (!contractedDJ.nextEventDate || new Date(eventDate) < new Date(contractedDJ.nextEventDate))
    ) {
      contractedDJ.nextEventDate = eventDate;
    }
  }

  return [...contractedDJs.values()].sort((a, b) => {
    const dateA = a.nextEventDate ? new Date(a.nextEventDate).getTime() : Number.POSITIVE_INFINITY;
    const dateB = b.nextEventDate ? new Date(b.nextEventDate).getTime() : Number.POSITIVE_INFINITY;
    return dateA - dateB || b.eventCount - a.eventCount || a.artist_name.localeCompare(b.artist_name);
  });
}

/** Busca detalhes de um DJ específico contratado pelo produtor. */
export async function fetchProducerDJDetails(
  producerId: string,
  djId: string,
  producerProfileId?: string | null
): Promise<ContractedDJData | null> {
  const contractedDJs = await fetchProducerContractedDJs(producerId, producerProfileId);
  return contractedDJs.find((dj) => dj.id === djId) ?? null;
}

/** Busca todos os eventos de um DJ específico para um produtor. */
export async function fetchProducerDJEvents(
  producerId: string,
  djId: string,
  producerProfileId?: string | null
): Promise<
  Array<{
    id: string;
    event_name: string;
    event_date: string;
    fee: number | null;
    cache_value: number | null;
  }>
> {
  const { data: events, error: eventsError } = await supabase
    .from('admin_events')
    .select('id, event_name, event_date, dj_id, cache_value')
    .in('producer_id', [...new Set([producerId, producerProfileId].filter((id): id is string => Boolean(id)))]);

  if (eventsError) {
    console.error('Erro ao carregar eventos do produtor:', eventsError);
    throw new Error(`Não foi possível carregar os eventos do produtor: ${eventsError.message}`);
  }

  const producerEvents = events ?? [];
  if (producerEvents.length === 0) return [];

  const { data: associations, error: associationsError } = await supabase
    .from('event_djs')
    .select('event_id, dj_id, fee, cache_value')
    .eq('dj_id', djId)
    .in('event_id', producerEvents.map((event) => event.id));

  if (associationsError) {
    console.error('Erro ao carregar associação do DJ com eventos:', associationsError);
    throw new Error(`Não foi possível carregar os eventos do DJ: ${associationsError.message}`);
  }

  const associationByEventId = new Map<string, {
    event_id: string;
    dj_id: string;
    fee: number | null;
    cache_value: number | null;
  }>();
  for (const event of producerEvents) {
    if (event.dj_id === djId) {
      associationByEventId.set(event.id, {
        event_id: event.id,
        dj_id: djId,
        fee: null,
        cache_value: event.cache_value ?? null,
      });
    }
  }
  for (const association of associations ?? []) {
    associationByEventId.set(association.event_id, association);
  }

  return producerEvents
    .filter((event) => associationByEventId.has(event.id))
    .map((event) => {
      const association = associationByEventId.get(event.id)!;
      return {
        id: event.id,
        event_name: event.event_name,
        event_date: event.event_date,
        fee: association.fee ?? event.cache_value ?? null,
        cache_value: association.cache_value ?? event.cache_value ?? null,
      };
    })
    .sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());
}
