import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import { managedIntakeSchema } from "./managedIntake";

export const saveManagedIntake = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => managedIntakeSchema.parse(input))
  .handler(async ({ data, context }) => {
    const client = context.supabase;
    const { data: allowed, error: roleError } = await client.rpc("is_artist_intake_admin");
    if (roleError || !allowed)
      throw new Error("Apenas gestores autorizados podem cadastrar respostas.");
    let intakeId = data.intakeId;
    if (!intakeId) {
      const { data: created, error } = await client.rpc("create_artist_intake", {
        p_artist_name: data.artistName,
        p_genre: data.genre,
      });
      const record =
        created && typeof created === "object" && !Array.isArray(created) ? created : null;
      if (error || typeof record?.id !== "string")
        throw new Error("Não foi possível criar o espaço do artista.");
      intakeId = record.id;
    }
    const { data: previous, error: readError } = await client
      .from("artist_intakes")
      .select("status,answers,submitted_at")
      .eq("id", intakeId)
      .single();
    if (readError || !previous || previous.status === "revoked")
      throw new Error("Cadastro indisponível para edição.");
    const oldAnswers =
      previous.answers && typeof previous.answers === "object" && !Array.isArray(previous.answers)
        ? previous.answers
        : {};
    const answers = { ...oldAnswers, ...data.answers } as Json;
    const { data: saved, error: saveError } = await client
      .from("artist_intakes")
      .update({
        artist_name: data.artistName,
        genre: data.genre,
        answers,
        status: data.finish || previous.status === "completed" ? "completed" : "in_progress",
        submitted_at: data.finish
          ? (previous.submitted_at ?? new Date().toISOString())
          : previous.submitted_at,
        updated_at: new Date().toISOString(),
      })
      .eq("id", intakeId)
      .select("id,answers")
      .single();
    if (saveError || !saved)
      throw new Error(
        "Não foi possível salvar as respostas; o cadastro permanece na lista para nova tentativa.",
      );
    const { data: request, error: requestError } = await client
      .from("artistic_service_requests")
      .select("id,project_info,objectives")
      .eq("source_intake_id", intakeId)
      .maybeSingle();
    if (requestError)
      throw new Error("Respostas salvas, mas não foi possível conferir os dados da proposta.");
    if (request) {
      const record = (value: Json) =>
        value && typeof value === "object" && !Array.isArray(value) ? value : {};
      const { error } = await client
        .from("artistic_service_requests")
        .update({
          artist_name: data.artistName,
          project_info: { ...record(request.project_info), genre: data.genre, answers },
          objectives: {
            ...record(request.objectives),
            goals: data.answers.goals ?? "",
            expectations: data.answers.expectations ?? "",
            timing: data.answers.timing ?? "",
          },
          needs: Array.isArray(data.answers.wanted_services) ? data.answers.wanted_services : [],
        })
        .eq("id", request.id);
      if (error)
        throw new Error("Respostas salvas; os dados da proposta não puderam ser sincronizados.");
    }
    return { intakeId: saved.id };
  });
