import { artistWorkerRequest } from "@/features/artists/lib/workerApi";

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

type Collection<T> = { data: T[] };
type Event = {
  id: string;
  event_name: string;
  event_date: string;
  dj_id: string | null;
  cache_value: number | null;
};
type Association = {
  event_id: string;
  dj_id: string;
  fee: number | null;
  cache_value: number | null;
};
type DJ = Omit<ContractedDJData, "eventCount" | "nextEventDate">;

async function producerEvents(
  producerId: string,
  producerProfileId?: string | null,
): Promise<Event[]> {
  const ids = [
    ...new Set([producerId, producerProfileId].filter((id): id is string => Boolean(id))),
  ];
  const responses = await Promise.all(
    ids.map((id) =>
      artistWorkerRequest<Collection<Event>>(
        `/api/app/admin-events?producer_id=${encodeURIComponent(id)}&limit=500`,
      ),
    ),
  );
  return [
    ...new Map(
      responses.flatMap((response) => response.data).map((event) => [event.id, event]),
    ).values(),
  ];
}

export async function fetchProducerContractedDJs(
  producerId: string,
  producerProfileId?: string | null,
): Promise<ContractedDJData[]> {
  const events = await producerEvents(producerId, producerProfileId);
  if (!events.length) return [];
  const associations = (
    await artistWorkerRequest<Collection<Association>>("/api/app/event-djs?limit=500")
  ).data;
  const eventIds = new Set(events.map((event) => event.id));
  const pairs = new Map<string, string>();
  for (const event of events) if (event.dj_id) pairs.set(`${event.id}:${event.dj_id}`, event.dj_id);
  for (const association of associations)
    if (eventIds.has(association.event_id))
      pairs.set(`${association.event_id}:${association.dj_id}`, association.dj_id);
  const djIds = [...new Set(pairs.values())];
  const djs = (await artistWorkerRequest<Collection<DJ>>("/api/app/djs?limit=500")).data.filter(
    (dj) => djIds.includes(dj.id),
  );
  const eventsByDj = new Map<string, Event[]>();
  for (const [key, djId] of pairs) {
    const event = events.find((item) => `${item.id}:${djId}` === key);
    if (event) eventsByDj.set(djId, [...(eventsByDj.get(djId) ?? []), event]);
  }
  return djs
    .map((dj) => {
      const djEvents = eventsByDj.get(dj.id) ?? [];
      const dates = djEvents
        .map((event) => event.event_date)
        .filter(Boolean)
        .sort();
      return { ...dj, eventCount: djEvents.length, nextEventDate: dates[0] ?? null };
    })
    .sort(
      (a, b) =>
        (a.nextEventDate ?? "9999").localeCompare(b.nextEventDate ?? "9999") ||
        b.eventCount - a.eventCount ||
        a.artist_name.localeCompare(b.artist_name),
    );
}

export async function fetchProducerDJDetails(
  producerId: string,
  djId: string,
  producerProfileId?: string | null,
): Promise<ContractedDJData | null> {
  return (
    (await fetchProducerContractedDJs(producerId, producerProfileId)).find(
      (dj) => dj.id === djId,
    ) ?? null
  );
}

export async function fetchProducerDJEvents(
  producerId: string,
  djId: string,
  producerProfileId?: string | null,
): Promise<
  Array<{
    id: string;
    event_name: string;
    event_date: string;
    fee: number | null;
    cache_value: number | null;
  }>
> {
  const events = await producerEvents(producerId, producerProfileId);
  const associations = (
    await artistWorkerRequest<Collection<Association>>(
      `/api/app/event-djs?dj_id=${encodeURIComponent(djId)}&limit=500`,
    )
  ).data;
  const associationByEvent = new Map(
    associations.map((association) => [association.event_id, association]),
  );
  return events
    .filter((event) => event.dj_id === djId || associationByEvent.has(event.id))
    .map((event) => {
      const association = associationByEvent.get(event.id);
      return {
        id: event.id,
        event_name: event.event_name,
        event_date: event.event_date,
        fee: association?.fee ?? event.cache_value ?? null,
        cache_value: association?.cache_value ?? event.cache_value ?? null,
      };
    })
    .sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());
}
