import { useState } from "react";
import { normalizeDossier, type Dossier } from "../../lib/artist-program";

/**
 * Importa um dossiê em JSON (colado ou de arquivo) para dentro do editor.
 * Não salva nada: só preenche o estado do editor. Quem grava é
 * "Salvar rascunho" / "Publicar" (RPC unk_save_artist_dossier).
 */
export function ImportDossierJson({
  artistName,
  onImport,
}: {
  artistName: string;
  onImport: (doc: Dossier) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const apply = () => {
    setError("");
    try {
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("O JSON precisa ser um objeto.");
      }
      if (
        !window.confirm(
          "Substituir o conteúdo atual do editor pelo JSON? O que está no editor e não foi salvo será perdido.",
        )
      ) {
        return;
      }
      onImport(normalizeDossier(parsed, artistName));
      setText("");
    } catch (e) {
      setError(
        e instanceof SyntaxError
          ? "JSON inválido. Confira aspas e vírgulas."
          : e instanceof Error
            ? e.message
            : "Não foi possível importar.",
      );
    }
  };

  return (
    <section className="unk-program-section">
      <h3>Importar dossiê (JSON)</h3>
      <p>Cole o JSON ou escolha um arquivo. Depois revise e use Salvar rascunho.</p>
      <input
        type="file"
        accept="application/json,.json"
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = "";
          if (file) void file.text().then(setText);
        }}
      />
      <textarea
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder='{"artistName": "..."}'
      />
      {error && (
        <p role="alert" className="unk-error">
          {error}
        </p>
      )}
      <button type="button" onClick={apply} disabled={!text.trim()}>
        Importar para o editor
      </button>
    </section>
  );
}
