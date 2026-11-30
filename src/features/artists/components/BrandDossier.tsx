import { useState, type CSSProperties } from "react";
import { Copy, ArrowUpRight, Check } from "lucide-react";
import { safeWebUrl, type Dossier } from "../lib/artist-program";
import "../artist-program.css";

export function BrandDossier({
  document: d,
  compact = false,
}: {
  document: Dossier;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState<number | null>(null);
  const [copyError, setCopyError] = useState("");
  const [activePage, setActivePage] = useState("overview");
  const cover = safeWebUrl(d.coverUrl);
  const subtitle = d.subtitle.replace(/\s*[·•|]\s*8 entregas de conteúdo em 90 dias/gi, "").trim();
  const dossierPages = [
    { id: "overview", label: "Visão geral", hasContent: Boolean(d.summary || d.story) },
    {
      id: "identity",
      label: "Identidade",
      hasContent: Boolean(
        d.positioning ||
        d.audience ||
        d.promise ||
        d.personality ||
        d.tone ||
        d.storyChapters.length,
      ),
    },
    {
      id: "visual",
      label: "Visual",
      hasContent: Boolean(d.coverUrl || d.visualDirection || d.avoid || d.palette.length),
    },
    { id: "diagnosis", label: "Diagnóstico", hasContent: d.diagnosis.length > 0 },
    {
      id: "presence",
      label: "Presença",
      hasContent: d.channels.length > 0 || d.socialAudit.length > 0 || d.links.length > 0,
    },
    { id: "bios", label: "Bios", hasContent: d.bios.length > 0 },
    { id: "content", label: "Conteúdo", hasContent: d.contentPlan.length > 0 },
    {
      id: "action-plan",
      label: "Plano de ação",
      hasContent: d.actions.length > 0 || d.roadmap.length > 0,
    },
    { id: "metrics", label: "Métricas", hasContent: d.metrics.length > 0 },
    {
      id: "management",
      label: "Gestão",
      hasContent: Boolean(
        d.strategyNotes.management || d.strategyNotes.weeklyRoutine || d.strategyNotes.scopeLimits,
      ),
    },
  ];
  const selectedPage = dossierPages.find((page) => page.id === activePage) ?? dossierPages[0];

  return (
    <article
      className="unk-dossier"
      style={{ "--dossier-accent": d.palette[0]?.hex || "#ff6379" } as CSSProperties}
    >
      <header className="unk-dossier-cover">
        {cover && <img src={cover} alt="" className="unk-cover-image" />}
        <div className="unk-cover-content">
          <span className="unk-kicker">UNK</span>
          <p className="unk-edition">DOCUMENTO DE MARCA · EDIÇÃO DO ARTISTA</p>
          <h1>{d.artistName || "Seu projeto artístico"}</h1>
          <p className="unk-subtitle">{subtitle}</p>
          <div className="unk-cover-footer">
            <span>{[d.genre, d.city].filter(Boolean).join(" / ")}</span>
            <span>IDENTIDADE. INTENÇÃO. MOVIMENTO.</span>
          </div>
        </div>
      </header>
      <nav
        className="unk-dossier-tabs"
        role="tablist"
        aria-label="Páginas do dossiê"
        onKeyDown={(event) => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
          event.preventDefault();
          const currentIndex = dossierPages.findIndex((page) => page.id === selectedPage.id);
          const direction = event.key === "ArrowRight" ? 1 : -1;
          const nextPage =
            dossierPages[(currentIndex + direction + dossierPages.length) % dossierPages.length];
          setActivePage(nextPage.id);
          document.getElementById(`dossier-tab-${nextPage.id}`)?.focus();
        }}
      >
        {dossierPages.map((page, index) => (
          <button
            key={page.id}
            id={`dossier-tab-${page.id}`}
            type="button"
            role="tab"
            aria-selected={selectedPage.id === page.id}
            tabIndex={selectedPage.id === page.id ? 0 : -1}
            aria-controls={`dossier-panel-${page.id}`}
            onClick={() => setActivePage(page.id)}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            {page.label}
          </button>
        ))}
      </nav>
      <div
        className={`unk-dossier-page ${compact ? "unk-dossier-page-fit" : ""}`}
        id={`dossier-panel-${selectedPage.id}`}
        role="tabpanel"
        aria-labelledby={`dossier-tab-${selectedPage.id}`}
      >
        <div className={compact ? "unk-dossier-fit-content" : undefined}>
          {selectedPage.id === "overview" && (d.summary || d.story) && (
            <section className="unk-editorial">
              <span className="unk-kicker">01 / O PONTO DE PARTIDA</span>
              <h2>Uma direção com intenção.</h2>
              {d.summary && <p className="unk-lead">{d.summary}</p>}
              {d.story && <p>{d.story}</p>}
            </section>
          )}
          {selectedPage.id === "identity" &&
            (d.positioning || d.audience || d.promise || d.personality || d.tone) && (
              <section className="unk-editorial">
                <span className="unk-kicker">02 / ESSÊNCIA DA MARCA</span>
                <h2>O que sustenta o seu nome.</h2>
                <div className="unk-essence-grid">
                  {[
                    ["Posicionamento", d.positioning],
                    ["Público & conexão", d.audience],
                    ["Promessa de marca", d.promise],
                    ["Personalidade", d.personality],
                    ["Voz & linguagem", d.tone],
                  ]
                    .filter(([, t]) => t)
                    .map(([label, text]) => (
                      <div key={label} className="unk-essence">
                        <h3>{label}</h3>
                        <p>{text}</p>
                      </div>
                    ))}
                </div>
              </section>
            )}
          {selectedPage.id === "diagnosis" && d.diagnosis.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">03 / LEITURA ESTRATÉGICA</span>
              <h2>
                Onde estamos.
                <br />
                Para onde vamos.
              </h2>
              <div className="unk-diagnosis-list">
                {d.diagnosis.map((item, i) => (
                  <div className="unk-diagnosis" key={i}>
                    <div className="unk-diagnosis-title">
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      <h3>{item.title}</h3>
                      <small>Prioridade {item.priority}</small>
                    </div>
                    <div className="unk-two-columns">
                      <div>
                        <span className="unk-kicker">CENÁRIO ATUAL</span>
                        <p>{item.current}</p>
                      </div>
                      <div>
                        <span className="unk-kicker">DIREÇÃO RECOMENDADA</span>
                        <p>{item.recommendation}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {selectedPage.id === "visual" &&
            (cover || d.visualDirection || d.avoid || d.palette.length > 0) && (
              <section className="unk-editorial">
                <span className="unk-kicker">04 / UNIVERSO VISUAL</span>
                <h2>Uma presença reconhecível.</h2>
                {cover && (
                  <figure className="unk-visual-cover">
                    <img src={cover} alt={`Capa visual de ${d.artistName || "artista"}`} />
                  </figure>
                )}
                {d.visualDirection && <p>{d.visualDirection}</p>}
                <div className="unk-swatches">
                  {d.palette.map((color, i) => (
                    <div key={i}>
                      <span
                        style={{
                          backgroundColor: /^#[\da-f]{6}$/i.test(color.hex) ? color.hex : "#c5c5c5",
                        }}
                      />
                      <strong>{color.name}</strong>
                      <small>{color.hex}</small>
                    </div>
                  ))}
                </div>
                {d.avoid && (
                  <aside className="unk-editorial-note">
                    <h3>O que preservar e o que evitar</h3>
                    <p>{d.avoid}</p>
                  </aside>
                )}
              </section>
            )}
          {selectedPage.id === "bios" && d.bios.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">05 / A MARCA EM PALAVRAS</span>
              <h2>Seu nome, bem apresentado.</h2>
              <div className="unk-bios">
                {d.bios.map((bio, i) => (
                  <div key={i}>
                    <header>
                      <h3>{bio.title}</h3>
                      <button
                        type="button"
                        aria-label={`Copiar ${bio.title}`}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(bio.text);
                            setCopied(i);
                            setCopyError("");
                          } catch {
                            setCopyError("Selecione o texto da bio para copiar manualmente.");
                          }
                        }}
                      >
                        {copied === i ? <Check size={17} /> : <Copy size={17} />}{" "}
                        {copied === i ? "Copiada" : "Copiar"}
                      </button>
                    </header>
                    <p>{bio.text}</p>
                  </div>
                ))}
              </div>
              {copyError && <p role="status">{copyError}</p>}
            </section>
          )}
          {selectedPage.id === "action-plan" && d.actions.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">06 / PRÓXIMOS MOVIMENTOS</span>
              <h2>Da intenção à prática.</h2>
              <div className="unk-action-list">
                {d.actions.map((item, i) => (
                  <div key={i}>
                    <span className="unk-action-number">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                      <small>
                        {[
                          item.owner,
                          item.due
                            ? new Date(`${item.due}T12:00:00`).toLocaleDateString("pt-BR")
                            : "Prazo a definir",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {selectedPage.id === "presence" && d.socialAudit?.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">03B / EVIDÊNCIAS & APRENDIZADOS</span>
              <h2>O que o conteúdo já revela.</h2>
              <div className="unk-dossier-table-wrap">
                <table className="unk-dossier-table">
                  <thead>
                    <tr>
                      <th>Peça</th>
                      <th>Números</th>
                      <th>Leitura</th>
                      <th>Próximo teste</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.socialAudit.map((item, i) => (
                      <tr key={i}>
                        <td>{item.piece}</td>
                        <td>{item.metrics}</td>
                        <td>{item.interpretation}</td>
                        <td>{item.test}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {selectedPage.id === "identity" && d.storyChapters?.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">05 / NARRATIVA</span>
              <h2>Uma história que continua.</h2>
              <div className="unk-essence-grid">
                {d.storyChapters.map((item, i) => (
                  <div className="unk-essence" key={i}>
                    <span className="unk-kicker">CAPÍTULO {String(i + 1).padStart(2, "0")}</span>
                    <h3>{item.title}</h3>
                    <p>
                      <b>O que mostrar</b>
                      <br />
                      {item.show}
                    </p>
                    <p>
                      <b>O que o público ganha</b>
                      <br />
                      {item.audienceGets}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
          {selectedPage.id === "presence" && d.channels?.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">07 / ECOSSISTEMA DIGITAL</span>
              <h2>Cada canal, um papel claro.</h2>
              <div className="unk-dossier-table-wrap">
                <table className="unk-dossier-table">
                  <thead>
                    <tr>
                      <th>Canal</th>
                      <th>Ajustes recomendados</th>
                      <th>Papel na jornada</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.channels.map((item, i) => (
                      <tr key={i}>
                        <td>{item.channel}</td>
                        <td>{item.changes}</td>
                        <td>{item.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {selectedPage.id === "content" && d.contentPlan?.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">08 / PRIMEIRO CICLO</span>
              <h2>Conteúdo com intenção.</h2>
              <div className="unk-dossier-table-wrap">
                <table className="unk-dossier-table">
                  <thead>
                    <tr>
                      <th>Dia / tema</th>
                      <th>Formato</th>
                      <th>Objetivo e chamada</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.contentPlan.map((item, i) => (
                      <tr key={i}>
                        <td>
                          {item.day}
                          <br />
                          {item.theme}
                        </td>
                        <td>{item.format}</td>
                        <td>{item.objective}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {selectedPage.id === "action-plan" && d.roadmap?.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">09 / EVOLUÇÃO POR FASES</span>
              <h2>Uma trajetória possível.</h2>
              <div className="unk-action-list">
                {d.roadmap.map((item, i) => (
                  <div key={i}>
                    <span className="unk-action-number">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>{item.phase}</h3>
                      <p>{item.deliverables}</p>
                      <small>{item.owners}</small>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {selectedPage.id === "metrics" && d.metrics?.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">10 / INDICADORES</span>
              <h2>Como acompanhar a evolução.</h2>
              <div className="unk-dossier-table-wrap">
                <table className="unk-dossier-table">
                  <thead>
                    <tr>
                      <th>Indicador</th>
                      <th>Como medir</th>
                      <th>Meta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.metrics.map((item, i) => (
                      <tr key={i}>
                        <td>{item.name}</td>
                        <td>{item.method}</td>
                        <td>{item.target}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
          {selectedPage.id === "management" &&
            (d.strategyNotes?.management ||
              d.strategyNotes?.weeklyRoutine ||
              d.strategyNotes?.scopeLimits) && (
              <section className="unk-editorial">
                <span className="unk-kicker">11 / GESTÃO</span>
                <h2>Ritmo de trabalho e limites.</h2>
                <div className="unk-essence-grid">
                  {[
                    ["Ritual de gestão", d.strategyNotes?.management],
                    ["Rotina semanal", d.strategyNotes?.weeklyRoutine],
                    ["Fora do escopo", d.strategyNotes?.scopeLimits],
                  ]
                    .filter(([, v]) => v)
                    .map(([title, text]) => (
                      <div className="unk-essence" key={title}>
                        <h3>{title}</h3>
                        <p>{text}</p>
                      </div>
                    ))}
                </div>
              </section>
            )}
          {selectedPage.id === "presence" && d.links.length > 0 && (
            <section className="unk-editorial">
              <span className="unk-kicker">07 / SEU ECOSSISTEMA</span>
              <h2>Todos os pontos de contato.</h2>
              <div className="unk-link-list">
                {d.links.map((item, i) => {
                  const url = safeWebUrl(item.url);
                  return url ? (
                    <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                      <div>
                        <h3>{item.label}</h3>
                        <p>{item.note || new URL(url).hostname}</p>
                      </div>
                      <ArrowUpRight size={20} />
                    </a>
                  ) : null;
                })}
              </div>
            </section>
          )}
          {!selectedPage.hasContent && (
            <section className="unk-editorial">
              <p>Esta seção ainda não tem conteúdo para exibir.</p>
            </section>
          )}
        </div>
      </div>
      <footer className="unk-dossier-footer">
        <strong>UNK</strong>
        <span>Direção artística / {d.artistName}</span>
      </footer>
    </article>
  );
}
