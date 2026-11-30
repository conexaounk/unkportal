import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Dossier } from "../lib/artist-program";

export function DossierEditor({
  value: d,
  onChange,
  onCoverUpload,
  coverUploading,
}: {
  value: Dossier;
  onChange: <K extends keyof Dossier>(key: K, value: Dossier[K]) => void;
  onCoverUpload: (file: File) => Promise<void>;
  coverUploading: boolean;
}) {
  const [activePage, setActivePage] = useState("overview");
  const pages = [
    { id: "overview", label: "Visão geral" },
    { id: "identity", label: "Identidade" },
    { id: "visual", label: "Visual" },
    { id: "diagnosis", label: "Diagnóstico" },
    { id: "presence", label: "Presença" },
    { id: "bios", label: "Bios" },
    { id: "content", label: "Conteúdo" },
    { id: "action-plan", label: "Plano de ação" },
    { id: "metrics", label: "Métricas" },
    { id: "management", label: "Gestão" },
  ];
  const field = (
    key: keyof Pick<
      Dossier,
      | "artistName"
      | "subtitle"
      | "city"
      | "genre"
      | "summary"
      | "story"
      | "positioning"
      | "audience"
      | "promise"
      | "personality"
      | "tone"
      | "visualDirection"
      | "avoid"
    >,
    label: string,
    long = true,
  ) => (
    <label key={key} className={long ? "unk-full" : ""}>
      {label}
      {long ? (
        <textarea value={d[key]} onChange={(e) => onChange(key, e.target.value)} />
      ) : (
        <input type="text" value={d[key]} onChange={(e) => onChange(key, e.target.value)} />
      )}
    </label>
  );
  const collection = (
    key: "socialAudit" | "storyChapters" | "channels" | "contentPlan" | "roadmap" | "metrics",
    title: string,
    fields: { key: string; label: string }[],
    blank: Record<string, string>,
  ) => {
    const rows = d[key] as Record<string, string>[];
    const setRow = (index: number, fieldName: string, text: string) =>
      onChange(
        key,
        rows.map((row, i) => (i === index ? { ...row, [fieldName]: text } : row)) as never,
      );
    return (
      <div className="unk-program-section" key={key}>
        <h3>{title}</h3>
        {rows.map((row, index) => (
          <div className="unk-entry" key={index}>
            <div className="unk-form-grid">
              {fields.map((f) => (
                <label key={f.key}>
                  {f.label}
                  <textarea
                    rows={f.key === fields[0]?.key ? 2 : 3}
                    value={row[f.key] || ""}
                    onChange={(e) => setRow(index, f.key, e.target.value)}
                  />
                </label>
              ))}
            </div>
            <Remove
              label={title.toLowerCase()}
              onClick={() => onChange(key, rows.filter((_, i) => i !== index) as never)}
            />
          </div>
        ))}
        <Add
          label={`Adicionar ${title.toLowerCase()}`}
          onClick={() => onChange(key, [...rows, blank] as never)}
        />
      </div>
    );
  };
  return (
    <div className="unk-dossier-editor">
      <nav
        className="unk-dossier-tabs"
        role="tablist"
        aria-label="Páginas do formulário do dossiê"
        onKeyDown={(event) => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
          event.preventDefault();
          const currentIndex = pages.findIndex((page) => page.id === activePage);
          const direction = event.key === "ArrowRight" ? 1 : -1;
          const nextPage = pages[(currentIndex + direction + pages.length) % pages.length];
          setActivePage(nextPage.id);
          document.getElementById(`dossier-editor-tab-${nextPage.id}`)?.focus();
        }}
      >
        {pages.map((page, index) => (
          <button
            key={page.id}
            id={`dossier-editor-tab-${page.id}`}
            type="button"
            role="tab"
            aria-selected={activePage === page.id}
            tabIndex={activePage === page.id ? 0 : -1}
            aria-controls={`dossier-editor-panel-${page.id}`}
            onClick={() => setActivePage(page.id)}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            {page.label}
          </button>
        ))}
      </nav>
      <div
        className="unk-dossier-page"
        id={`dossier-editor-panel-${activePage}`}
        role="tabpanel"
        aria-labelledby={`dossier-editor-tab-${activePage}`}
      >
        {activePage === "overview" && (
          <>
            <section className="unk-program-section unk-cover-upload">
              <h3>Capa do documento</h3>
              <p>Envie uma imagem JPG, PNG ou WebP de até 8 MB.</p>
              <label htmlFor="branding-cover-file">
                Selecionar imagem
                <input
                  id="branding-cover-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={coverUploading}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (file) void onCoverUpload(file);
                  }}
                />
              </label>
              {coverUploading && <p role="status">Enviando imagem…</p>}
              {d.coverUrl && (
                <img
                  className="unk-cover-upload-preview"
                  src={d.coverUrl}
                  alt="Prévia da capa do documento"
                />
              )}
            </section>
            <div className="unk-form-grid">
              {field("artistName", "Nome artístico", false)}
              {field("subtitle", "Título editorial", false)}
              {field("city", "Cidade / base", false)}
              {field("genre", "Universo musical", false)}
              {field("summary", "Síntese estratégica")}
              {field("story", "História e trajetória")}
            </div>
          </>
        )}
        {activePage === "visual" && (
          <>
            <div className="unk-program-section">
              <h3>Direção visual</h3>
              <div className="unk-form-grid">
                {field(
                  "visualDirection",
                  "Direção visual: tipografia, fotografia, símbolos e composição",
                )}
                {field("avoid", "Limites: o que preservar e o que evitar")}
              </div>
            </div>
            <div className="unk-program-section">
              <h3>Paleta de cores</h3>
              {d.palette.map((item, i) => (
                <div className="unk-entry" key={i}>
                  <div className="unk-form-grid">
                    <label>
                      Nome
                      <input
                        value={item.name}
                        onChange={(e) =>
                          onChange(
                            "palette",
                            d.palette.map((v, n) => (n === i ? { ...v, name: e.target.value } : v)),
                          )
                        }
                      />
                    </label>
                    <label>
                      Cor hexadecimal
                      <input
                        value={item.hex}
                        pattern="#[0-9a-fA-F]{6}"
                        onChange={(e) =>
                          onChange(
                            "palette",
                            d.palette.map((v, n) => (n === i ? { ...v, hex: e.target.value } : v)),
                          )
                        }
                      />
                    </label>
                  </div>
                  <Remove
                    label="cor"
                    onClick={() =>
                      onChange(
                        "palette",
                        d.palette.filter((_, n) => n !== i),
                      )
                    }
                  />
                </div>
              ))}
              <Add
                label="Adicionar cor"
                onClick={() => onChange("palette", [...d.palette, { name: "", hex: "#ff6379" }])}
              />
            </div>
          </>
        )}
        {activePage === "diagnosis" && (
          <>
            <div className="unk-program-section">
              <h3>Diagnóstico e melhorias</h3>
              {d.diagnosis.map((item, i) => (
                <div className="unk-entry" key={i}>
                  <label>
                    Área analisada
                    <input
                      value={item.title}
                      onChange={(e) =>
                        onChange(
                          "diagnosis",
                          d.diagnosis.map((v, n) =>
                            n === i ? { ...v, title: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <div className="unk-form-grid">
                    <label>
                      Cenário atual
                      <textarea
                        value={item.current}
                        onChange={(e) =>
                          onChange(
                            "diagnosis",
                            d.diagnosis.map((v, n) =>
                              n === i ? { ...v, current: e.target.value } : v,
                            ),
                          )
                        }
                      />
                    </label>
                    <label>
                      Recomendação
                      <textarea
                        value={item.recommendation}
                        onChange={(e) =>
                          onChange(
                            "diagnosis",
                            d.diagnosis.map((v, n) =>
                              n === i ? { ...v, recommendation: e.target.value } : v,
                            ),
                          )
                        }
                      />
                    </label>
                  </div>
                  <label>
                    Prioridade
                    <select
                      value={item.priority}
                      onChange={(e) =>
                        onChange(
                          "diagnosis",
                          d.diagnosis.map((v, n) =>
                            n === i
                              ? {
                                  ...v,
                                  priority: e.target.value as "alta" | "média" | "baixa",
                                }
                              : v,
                          ),
                        )
                      }
                    >
                      <option>alta</option>
                      <option>média</option>
                      <option>baixa</option>
                    </select>
                  </label>
                  <Remove
                    label="diagnóstico"
                    onClick={() =>
                      onChange(
                        "diagnosis",
                        d.diagnosis.filter((_, n) => n !== i),
                      )
                    }
                  />
                </div>
              ))}
              <Add
                label="Adicionar área de diagnóstico"
                onClick={() =>
                  onChange("diagnosis", [
                    ...d.diagnosis,
                    { title: "", current: "", recommendation: "", priority: "média" },
                  ])
                }
              />
            </div>
          </>
        )}
        {activePage === "bios" && (
          <>
            <div className="unk-program-section">
              <h3>Bios e textos prontos</h3>
              {d.bios.map((item, i) => (
                <div className="unk-entry" key={i}>
                  <label>
                    Versão / finalidade
                    <input
                      placeholder="Ex.: Instagram, bio curta ou presskit"
                      value={item.title}
                      onChange={(e) =>
                        onChange(
                          "bios",
                          d.bios.map((v, n) => (n === i ? { ...v, title: e.target.value } : v)),
                        )
                      }
                    />
                  </label>
                  <label>
                    Texto
                    <textarea
                      rows={5}
                      value={item.text}
                      onChange={(e) =>
                        onChange(
                          "bios",
                          d.bios.map((v, n) => (n === i ? { ...v, text: e.target.value } : v)),
                        )
                      }
                    />
                  </label>
                  <small>{item.text.length} caracteres</small>
                  <Remove
                    label="bio"
                    onClick={() =>
                      onChange(
                        "bios",
                        d.bios.filter((_, n) => n !== i),
                      )
                    }
                  />
                </div>
              ))}
              <Add
                label="Adicionar versão de bio"
                onClick={() => onChange("bios", [...d.bios, { title: "", text: "" }])}
              />
            </div>
          </>
        )}
        {activePage === "action-plan" && (
          <>
            <div className="unk-program-section">
              <h3>Plano de ação</h3>
              {d.actions.map((item, i) => (
                <div className="unk-entry" key={i}>
                  <label>
                    Próximo movimento
                    <input
                      value={item.title}
                      onChange={(e) =>
                        onChange(
                          "actions",
                          d.actions.map((v, n) => (n === i ? { ...v, title: e.target.value } : v)),
                        )
                      }
                    />
                  </label>
                  <label>
                    Como executar
                    <textarea
                      value={item.description}
                      onChange={(e) =>
                        onChange(
                          "actions",
                          d.actions.map((v, n) =>
                            n === i ? { ...v, description: e.target.value } : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <div className="unk-form-grid">
                    <label>
                      Responsável
                      <input
                        value={item.owner}
                        onChange={(e) =>
                          onChange(
                            "actions",
                            d.actions.map((v, n) =>
                              n === i ? { ...v, owner: e.target.value } : v,
                            ),
                          )
                        }
                      />
                    </label>
                    <label>
                      Prazo
                      <input
                        type="date"
                        value={item.due}
                        onChange={(e) =>
                          onChange(
                            "actions",
                            d.actions.map((v, n) => (n === i ? { ...v, due: e.target.value } : v)),
                          )
                        }
                      />
                    </label>
                  </div>
                  <Remove
                    label="ação"
                    onClick={() =>
                      onChange(
                        "actions",
                        d.actions.filter((_, n) => n !== i),
                      )
                    }
                  />
                </div>
              ))}
              <Add
                label="Adicionar ação"
                onClick={() =>
                  onChange("actions", [
                    ...d.actions,
                    { title: "", description: "", owner: "", due: "" },
                  ])
                }
              />
            </div>
          </>
        )}
        {activePage === "presence" && (
          <>
            {collection(
              "socialAudit",
              "Auditoria de conteúdo",
              [
                { key: "piece", label: "Peça analisada" },
                { key: "metrics", label: "Números e evidências" },
                { key: "interpretation", label: "Leitura estratégica" },
                { key: "test", label: "Próximo teste" },
              ],
              { piece: "", metrics: "", interpretation: "", test: "" },
            )}
          </>
        )}
        {activePage === "identity" && (
          <>
            <div className="unk-program-section">
              <h3>Essência da marca</h3>
              <div className="unk-form-grid">
                {field("positioning", "Posicionamento")}
                {field("audience", "Público e conexão")}
                {field("promise", "Promessa da marca")}
                {field("personality", "Personalidade e valores")}
                {field("tone", "Tom de voz")}
              </div>
            </div>
            {collection(
              "storyChapters",
              "Storytelling / capítulos",
              [
                { key: "title", label: "Capítulo" },
                { key: "show", label: "O que mostrar" },
                { key: "audienceGets", label: "O que o público ganha" },
              ],
              { title: "", show: "", audienceGets: "" },
            )}
          </>
        )}
        {activePage === "presence" && (
          <>
            {collection(
              "channels",
              "Estratégia por canal",
              [
                { key: "channel", label: "Canal" },
                { key: "changes", label: "Ajustes" },
                { key: "role", label: "Papel na jornada" },
              ],
              { channel: "", changes: "", role: "" },
            )}
          </>
        )}
        {activePage === "content" && (
          <>
            {collection(
              "contentPlan",
              "Primeiro ciclo de conteúdo",
              [
                { key: "day", label: "Dia / data" },
                { key: "theme", label: "Tema" },
                { key: "format", label: "Formato e gancho" },
                { key: "objective", label: "Objetivo e chamada" },
              ],
              { day: "", theme: "", format: "", objective: "" },
            )}
          </>
        )}
        {activePage === "action-plan" && (
          <>
            {collection(
              "roadmap",
              "Evolução por fases",
              [
                { key: "phase", label: "Fase / período" },
                { key: "deliverables", label: "Entregas" },
                { key: "owners", label: "Responsáveis" },
              ],
              { phase: "", deliverables: "", owners: "" },
            )}
          </>
        )}
        {activePage === "metrics" && (
          <>
            {collection(
              "metrics",
              "Metas e indicadores",
              [
                { key: "name", label: "Indicador" },
                { key: "method", label: "Como medir" },
                { key: "target", label: "Meta" },
              ],
              { name: "", method: "", target: "" },
            )}
          </>
        )}
        {activePage === "management" && (
          <>
            <div className="unk-program-section">
              <h3>Ritmo de trabalho e limites</h3>
              <label>
                Gestão e acompanhamento
                <textarea
                  value={d.strategyNotes?.management || ""}
                  onChange={(e) =>
                    onChange("strategyNotes", { ...d.strategyNotes, management: e.target.value })
                  }
                />
              </label>
              <label>
                Rotina semanal do artista e da equipe
                <textarea
                  value={d.strategyNotes?.weeklyRoutine || ""}
                  onChange={(e) =>
                    onChange("strategyNotes", { ...d.strategyNotes, weeklyRoutine: e.target.value })
                  }
                />
              </label>
              <label>
                Fora do escopo / condições
                <textarea
                  value={d.strategyNotes?.scopeLimits || ""}
                  onChange={(e) =>
                    onChange("strategyNotes", { ...d.strategyNotes, scopeLimits: e.target.value })
                  }
                />
              </label>
            </div>
          </>
        )}
        {activePage === "presence" && (
          <>
            <div className="unk-program-section">
              <h3>Links & materiais de referência</h3>
              {d.links.map((item, i) => (
                <div className="unk-entry" key={i}>
                  <label>
                    Título
                    <input
                      value={item.label}
                      onChange={(e) =>
                        onChange(
                          "links",
                          d.links.map((v, n) => (n === i ? { ...v, label: e.target.value } : v)),
                        )
                      }
                    />
                  </label>
                  <label>
                    URL
                    <input
                      type="url"
                      value={item.url}
                      onChange={(e) =>
                        onChange(
                          "links",
                          d.links.map((v, n) => (n === i ? { ...v, url: e.target.value } : v)),
                        )
                      }
                    />
                  </label>
                  <label>
                    Orientação de uso
                    <input
                      value={item.note}
                      onChange={(e) =>
                        onChange(
                          "links",
                          d.links.map((v, n) => (n === i ? { ...v, note: e.target.value } : v)),
                        )
                      }
                    />
                  </label>
                  <Remove
                    label="link"
                    onClick={() =>
                      onChange(
                        "links",
                        d.links.filter((_, n) => n !== i),
                      )
                    }
                  />
                </div>
              ))}
              <Add
                label="Adicionar link"
                onClick={() => onChange("links", [...d.links, { label: "", url: "", note: "" }])}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
function Add({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}>
      <Plus size={15} />
      {label}
    </button>
  );
}
function Remove({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="unk-danger" onClick={onClick}>
      <Trash2 size={15} />
      Remover {label}
    </button>
  );
}
