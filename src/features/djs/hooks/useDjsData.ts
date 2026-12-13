import { useEffect, useState } from "react";
import { getDjMediaPreviewUrl, listDjs, loadDjDetails } from "@/features/djs/lib/djWorkerService";
import type { DjEvent, DjMedia, DjRecord } from "../lib/types";

export function useDjsData(initialDjId?: string | null) {
  const [djs, setDjs] = useState<DjRecord[]>([]);
  const [selectedDj, setSelectedDj] = useState<DjRecord | null>(null);
  const [events, setEvents] = useState<DjEvent[]>([]);
  const [media, setMedia] = useState<DjMedia[]>([]);
  const [mediaPreviewUrls, setMediaPreviewUrls] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null);

  useEffect(() => {
    let active = true;
    async function loadDjs() {
      try {
        const records = await listDjs();
        if (!active) return;
        setDjs(records);
        setSelectedDj(records.find((dj) => dj.id === initialDjId) ?? records[0] ?? null);
      } catch (error) {
        console.error("Não foi possível carregar os DJs:", error);
        if (active) setFeedback({ text: "Não foi possível carregar os DJs.", error: true });
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void loadDjs();
    return () => {
      active = false;
    };
  }, [initialDjId]);

  useEffect(() => {
    let active = true;
    setEvents([]);
    setMedia([]);
    if (!selectedDj) return;
    void loadDjDetails(selectedDj.id)
      .then(({ events: nextEvents, media: nextMedia }) => {
        if (!active) return;
        setEvents(nextEvents);
        setMedia(nextMedia);
      })
      .catch((error) => {
        console.error("Não foi possível carregar os dados do DJ:", error);
        if (active)
          setFeedback({
            text: "Não foi possível carregar a agenda e as mídias do DJ.",
            error: true,
          });
      });
    return () => {
      active = false;
    };
  }, [selectedDj]);

  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];
    setMediaPreviewUrls({});
    if (!selectedDj || !media.length) return;
    void Promise.all(
      media.map(async (item) => {
        try {
          const url = await getDjMediaPreviewUrl(selectedDj.id, item.file_url);
          if (url.startsWith("blob:")) createdUrls.push(url);
          return [item.id, url] as const;
        } catch (error) {
          console.error("Não foi possível carregar a prévia da mídia:", error);
          return null;
        }
      }),
    ).then((entries) => {
      if (!active) {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
        return;
      }
      setMediaPreviewUrls(
        Object.fromEntries(
          entries.filter((entry): entry is readonly [string, string] => Boolean(entry)),
        ),
      );
    });
    return () => {
      active = false;
      createdUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [media, selectedDj]);

  return {
    djs,
    setDjs,
    selectedDj,
    setSelectedDj,
    events,
    setEvents,
    media,
    setMedia,
    mediaPreviewUrls,
    isLoading,
    feedback,
    setFeedback,
  };
}
