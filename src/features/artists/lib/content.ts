import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export const contentStages = [
  { value: "pending", label: "Planejado" },
  { value: "idea", label: "Ideia" },
  { value: "production", label: "Em produção" },
  { value: "review", label: "Em revisão" },
  { value: "approved", label: "Aprovado" },
  { value: "scheduled", label: "Agendado" },
  { value: "published", label: "Publicado" },
] as const;
export const contentChannels = ["instagram", "tiktok", "youtube"] as const;
export type ContentPost = Omit<
  Database["public"]["Tables"]["artist_workspace_posts"]["Row"],
  "access_login" | "access_password"
> & { portal_visible?: boolean };
export const contentColumns =
  "id,intake_id,title,description,channel,status,scheduled_for,caption,script,hashtags,media_url,link,artist_feedback,approved_at,portal_visible,created_at,updated_at";
const optionalUrl = z
  .string()
  .trim()
  .refine((value) => {
    if (!value) return true;
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }, "Informe um endereço válido começando com https:// ou http://.");

export function contentDateInput(value: string | null) {
  if (!value || Number.isNaN(new Date(value).getTime())) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
  return parts.replace(" ", "T");
}
export const contentInputSchema = z
  .object({
    title: z.string().trim().min(1, "Informe o título do conteúdo."),
    description: z.string().trim(),
    channel: z.enum(contentChannels),
    status: z.enum([
      "pending",
      "idea",
      "production",
      "review",
      "approved",
      "scheduled",
      "published",
    ]),
    scheduledFor: z
      .string()
      .refine(
        (value) =>
          !value ||
          (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) &&
            !Number.isNaN(new Date(`${value}:00-03:00`).getTime()) &&
            contentDateInput(`${value}:00-03:00`) === value),
        "Informe uma data e hora válidas.",
      ),
    caption: z.string(),
    script: z.string(),
    hashtags: z.string(),
    mediaUrl: optionalUrl,
    link: optionalUrl,
    portalVisible: z.boolean(),
  })
  .superRefine((value, context) => {
    if (value.status === "scheduled" && !value.scheduledFor)
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduledFor"],
        message: "Informe a data e hora do conteúdo agendado.",
      });
  });
export type ContentInput = z.infer<typeof contentInputSchema>;
export function contentForm(post?: ContentPost): ContentInput {
  return {
    title: post?.title ?? "",
    description: post?.description ?? "",
    channel: contentChannels.find((channel) => channel === post?.channel) ?? "instagram",
    status: contentStages.find((stage) => stage.value === post?.status)?.value ?? "idea",
    scheduledFor: contentDateInput(post?.scheduled_for ?? null),
    caption: post?.caption ?? "",
    script: post?.script ?? "",
    hashtags: post?.hashtags ?? "",
    mediaUrl: post?.media_url ?? "",
    link: post?.link ?? "",
    portalVisible: post?.portal_visible ?? false,
  };
}
export function contentPayload(input: ContentInput) {
  const value = contentInputSchema.parse(input);
  return {
    title: value.title,
    description: value.description,
    channel: value.channel,
    status: value.status,
    scheduled_for: value.scheduledFor
      ? new Date(`${value.scheduledFor}:00-03:00`).toISOString()
      : null,
    caption: value.caption,
    script: value.script,
    hashtags: value.hashtags,
    media_url: value.mediaUrl || null,
    link: value.link || null,
    portal_visible: value.portalVisible,
  };
}
export function filterContent(
  posts: ContentPost[],
  search: string,
  channel: string,
  stage: string,
) {
  const term = search.trim().toLocaleLowerCase("pt-BR");
  return posts.filter(
    (post) =>
      (!channel || post.channel === channel) &&
      (!stage || post.status === stage) &&
      `${post.title} ${post.description ?? ""} ${post.caption ?? ""}`
        .toLocaleLowerCase("pt-BR")
        .includes(term),
  );
}
export const stageLabel = (value: string) =>
  contentStages.find((stage) => stage.value === value)?.label ?? value;
export function safeContentUrl(value: string | null) {
  if (!value || !optionalUrl.safeParse(value).success) return null;
  return value;
}
