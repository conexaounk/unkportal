import { useState, type CSSProperties } from "react";
import { Copy, ArrowUpRight, Check } from "lucide-react";
import { safeWebUrl, type Dossier } from "../../lib/artist-program";
import "../../styles/artist-program.css";

export function BrandDossier({ document: d }: { document: Dossier }) {
  const [copied, setCopied] = useState<number | null>(null);
  const [copyError, setCopyError] = useState("");
  const cover = safeWebUrl(d.coverUrl);
  return (
    <article
      className="unk-dossier"
      style={{ "--dossier-accent": d.palette[0]?.hex || "#ff6379" } as CSSProperties}
    >
      <header className="unk-dossier-cover">
        {cover && <img src={cover} alt="" className="unk-cover-image" />}
        <div className="unk-cover-content">
          <span className="unk-kicker">UNK / ARTIST DIRECTION</span>
          <p className="unk-edition">DOCUMENTO DE MARCA · EDIÇÃO DO ARTISTA</p>
          <h1>{d.artistName || "Seu projeto artístico"}</h1>
          <p className="unk-subtitle">{d.subtitle}</p>
          <div className="unk-cover-footer">
            <span>{[d.genre, d.city].filter(Boolean).join(" / ")}</span>
            <span>IDENTIDADE. INTENÇÃO. MOVIMENTO.</span>
          </div>
        </div>
      </header>
      {d.summary && (
        <section className="unk-editorial">
          <span className="unk-kicker">01 / O PONTO DE PARTIDA</span>
          <h2>Uma direção com intenção.</h2>
          <p className="unk-lead">{d.summary}</p>
          {d.story && <p>{d.story}</p>}
        </section>
      )}
      {(d.positioning || d.audience || d.promise) && (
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
      {d.diagnosis.length > 0 && (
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
      {(d.visualDirection || d.palette.length > 0) && (
        <section className="unk-editorial">
          <span className="unk-kicker">04 / UNIVERSO VISUAL</span>
          <h2>Uma presença reconhecível.</h2>
          <p>{d.visualDirection}</p>
          <div className="unk-swatches">
            {d.palette.map((color, i) => (
              <div key={i}>
                <span
                  style={{
                    backgroundColor: /^#[\da-f]{6}$/i.test(color.hex)
                      ? color.hex
                      : "#c5c5c5",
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
      {d.bios.length > 0 && (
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
                        setCopyError(
                          "Selecione o texto da bio para copiar manualmente.",
                        );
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
      {d.actions.length > 0 && (
        <section className="unk-editorial">
          <span className="unk-kicker">06 / PRÓXIMOS MOVIMENTOS</span>
          <h2>Da intenção à prática.</h2>
          <div className="unk-action-list">
            {d.actions.map((item, i) => (
              <div key={i}>
                <span className="unk-action-number">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <small>
                    {[
                      item.owner,
                      item.due
                        ? new Date(`${item.due}T12:00:00`).toLocaleDateString(
                            "pt-BR",
                          )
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
      {d.socialAudit?.length > 0 && (
        <section className="unk-editorial">
          <span className="unk-kicker">03B / EVIDÊNCIAS & APRENDIZADOS</span>
          <h2>O que o conteúdo já revela.</h2>
          <div className="unk-dossier-table-wrap"><table className="unk-dossier-table"><thead><tr><th>Peça</th><th>Números</th><th>Leitura</th><th>Próximo teste</th></tr></thead><tbody>
            {d.socialAudit.map((item, i) => <tr key={i}><td>{item.piece}</td><td>{item.metrics}</td><td>{item.interpretation}</td><td>{item.test}</td></tr>)}
          </tbody></table></div>
        </section>
      )}
      {d.storyChapters?.length > 0 && (
        <section className="unk-editorial"><span className="unk-kicker">05 / NARRATIVA</span><h2>Uma história que continua.</h2>
          <div className="unk-essence-grid">{d.storyChapters.map((item, i) => <div className="unk-essence" key={i}><span className="unk-kicker">CAPÍTULO {String(i+1).padStart(2,"0")}</span><h3>{item.title}</h3><p><b>O que mostrar</b><br/>{item.show}</p><p><b>O que o público ganha</b><br/>{item.audienceGets}</p></div>)}</div>
        </section>
      )}
      {d.channels?.length > 0 && (
        <section className="unk-editorial"><span className="unk-kicker">07 / ECOSSISTEMA DIGITAL</span><h2>Cada canal, um papel claro.</h2>
          <div className="unk-dossier-table-wrap"><table className="unk-dossier-table"><thead><tr><th>Canal</th><th>Ajustes recomendados</th><th>Papel na jornada</th></tr></thead><tbody>{d.channels.map((item,i)=><tr key={i}><td>{item.channel}</td><td>{item.changes}</td><td>{item.role}</td></tr>)}</tbody></table></div>
        </section>
      )}
      {d.contentPlan?.length > 0 && (
        <section className="unk-editorial"><span className="unk-kicker">08 / PRIMEIRO CICLO</span><h2>Conteúdo com intenção.</h2>
          <div className="unk-dossier-table-wrap"><table className="unk-dossier-table"><thead><tr><th>Dia / tema</th><th>Formato</th><th>Objetivo e chamada</th></tr></thead><tbody>{d.contentPlan.map((item,i)=><tr key={i}><td>{item.day}<br/>{item.theme}</td><td>{item.format}</td><td>{item.objective}</td></tr>)}</tbody></table></div>
        </section>
      )}
      {(d.roadmap?.length > 0 || d.metrics?.length > 0 || d.strategyNotes?.management || d.strategyNotes?.weeklyRoutine || d.strategyNotes?.scopeLimits) && (
        <section className="unk-editorial"><span className="unk-kicker">09 / EXECUÇÃO & EVOLUÇÃO</span><h2>Da estratégia à rotina.</h2>
          {d.roadmap?.length > 0 && <div className="unk-action-list">{d.roadmap.map((item,i)=><div key={i}><span className="unk-action-number">{String(i+1).padStart(2,"0")}</span><div><h3>{item.phase}</h3><p>{item.deliverables}</p><small>{item.owners}</small></div></div>)}</div>}
          {d.metrics?.length > 0 && <div className="unk-dossier-table-wrap"><table className="unk-dossier-table"><thead><tr><th>Indicador</th><th>Como medir</th><th>Meta</th></tr></thead><tbody>{d.metrics.map((item,i)=><tr key={i}><td>{item.name}</td><td>{item.method}</td><td>{item.target}</td></tr>)}</tbody></table></div>}
          <div className="unk-essence-grid">{[["Ritual de gestão",d.strategyNotes?.management],["Rotina semanal",d.strategyNotes?.weeklyRoutine],["Fora do escopo",d.strategyNotes?.scopeLimits]].filter(([,v])=>v).map(([title,text])=><div className="unk-essence" key={title}><h3>{title}</h3><p>{text}</p></div>)}</div>
        </section>
      )}
      {d.links.length > 0 && (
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
      <footer className="unk-dossier-footer">
        <strong>UNK</strong>
        <span>Direção artística / {d.artistName}</span>
      </footer>
    </article>
  );
}
