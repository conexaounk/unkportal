import { useSuspenseQuery } from "@tanstack/react-query";
import { answersQuery } from "../hooks/useAnswers";
import { useArtist } from "../hooks/useArtist";
import { answerGroups, answerLabel, answerText } from "../lib/answers";
import { ArtistSummaryGenerator } from "../components/ArtistSummaryGenerator";
import { AnswerField } from "../components/AnswerField";
import { AnswerAttachment } from "../components/AnswerAttachment";
import { safeWebUrl } from "../lib/artist-program";
import { instagramUrl } from "../lib/model";
import "../artistic-intake.css";

export function AnswersSection({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(answersQuery(intakeId));
  const { artist } = useArtist(intakeId);
  const extraKeys = Object.keys(data.answers).filter(
    (k) =>
      !answerGroups.some((g) => (g.keys as readonly string[]).includes(k)) &&
      !["instagram", "logo"].includes(k),
  );
  const attachments = [
    ...(data.logoPath ? [{ name: data.logoName || "Logo", path: data.logoPath, url: null }] : []),
    ...(data.request?.attachments ?? []),
  ];
  const links = {
    ...(data.answers.instagram ? { instagram: String(data.answers.instagram) } : {}),
    ...data.request?.links,
  };
  return (
    <div className="space-y-8">
      <header className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold">Respostas do artista</h2>
        <span className="text-xs text-muted-foreground">Somente leitura</span>
      </header>
      <ArtistSummaryGenerator
        key={intakeId}
        intakeId={intakeId}
        artistName={artist?.artist_name ?? ""}
        initialAnswers={Object.entries(data.answers)
          .map(([key, value]) => `${answerLabel(key)}: ${answerText(value)}`)
          .join("\n\n")}
      />
      {answerGroups.map((group) => {
        const source =
          group.source === "needs" ? { needs: data.request?.needs } : data.request?.[group.source];
        const entries = [
          ...group.keys.map((key) => [key, data.answers[key]] as const),
          ...Object.entries(source ?? {}).filter(
            ([k]) => !data.answers[k] && !["answers", "visual_intake", "logo_name"].includes(k),
          ),
        ].filter(
          ([, v]) =>
            v !== undefined && v !== null && v !== "" && (!Array.isArray(v) || v.length > 0),
        );
        return (
          <section key={group.title}>
            <h2 className="text-lg font-semibold">{group.title}</h2>
            {entries.length ? (
              entries.map(([key, value]) => (
                <AnswerField
                  key={key}
                  intakeId={intakeId}
                  questionId={key}
                  value={value}
                  artistName={artist?.artist_name ?? ""}
                />
              ))
            ) : (
              <p className="py-4 text-sm text-muted-foreground">Nenhuma resposta neste tema.</p>
            )}
          </section>
        );
      })}
      {extraKeys.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Outras respostas</h2>
          {extraKeys.map((key) => (
            <AnswerField
              key={key}
              intakeId={intakeId}
              questionId={key}
              value={data.answers[key]}
              artistName={artist?.artist_name ?? ""}
            />
          ))}
        </section>
      )}
      <section>
        <h2 className="mb-4 text-lg font-semibold">Links</h2>
        {Object.entries(links).length ? (
          Object.entries(links).map(([label, value]) => {
            const href = label === "instagram" ? instagramUrl(value) : safeWebUrl(value);
            return (
              <div key={label} className="mb-3 break-words text-sm">
                <span className="mr-2 text-muted-foreground">{label}</span>
                {href ? (
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline"
                  >
                    {value}
                  </a>
                ) : (
                  value
                )}
              </div>
            );
          })
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum link informado.</p>
        )}
      </section>
      <section>
        <h2 className="mb-4 text-lg font-semibold">Logo & anexos</h2>
        {attachments.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {attachments.map((a, i) => (
              <AnswerAttachment key={`${a.path ?? a.url}-${i}`} attachment={a} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Nenhum arquivo enviado.</p>
        )}
      </section>
    </div>
  );
}
