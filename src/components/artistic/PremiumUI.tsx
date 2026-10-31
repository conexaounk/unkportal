import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useId,
  useState,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronDown } from "lucide-react";
import "@/styles/artistic-premium.css";

export function PageHeader({
  title,
  subtitle,
  back = "/dashboard",
}: {
  title: string;
  subtitle?: string;
  back?: string;
}) {
  return (
    <header className="ap-header">
      <div className="ap-toolbar">
        <Link to={back} aria-label="Voltar ao portal">
          <ArrowLeft size={18} />
          <span>Portal</span>
        </Link>
        <span className="ap-wordmark">
          UNK<span>STUDIO</span>
        </span>
        <span className="ap-toolbar-spacer" />
      </div>
      <div className="ap-heading">
        <p className="ap-eyebrow">Direção artística</p>
        <h1>{title}</h1>
        {subtitle && <p className="ap-subtitle">{subtitle}</p>}
      </div>
    </header>
  );
}
export function Fold({
  title,
  subtitle,
  children,
  defaultOpen = false,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={`ap-fold ${open ? "is-open" : ""}`}>
      <button
        type="button"
        className="ap-fold-trigger"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        <span>
          <span className="ap-fold-title">{title}</span>
          {subtitle && <span className="ap-fold-subtitle">{subtitle}</span>}
        </span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div
        className="ap-fold-grid"
        aria-hidden={!open}
        ref={(element) => {
          if (element) {
            if (open) element.removeAttribute("inert");
            else element.setAttribute("inert", "");
          }
        }}
      >
        <div>
          <div id={id} className="ap-fold-content">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
export function Segments<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <nav className="ap-segments" aria-label={label}>
      {items.map((item) => (
        <button
          type="button"
          key={item}
          aria-pressed={value === item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </nav>
  );
}
export function LoadingState({ label = "Carregando…" }: { label?: string }) {
  return (
    <div className="ap-loading" role="status">
      <span>{label}</span>
      <div />
      <div />
      <div />
    </div>
  );
}
const AreaContext = createContext("Visão geral");
export function ProjectNavigation({
  children,
  initialArea = "Visão geral",
  hideNavigation = false,
}: {
  children: ReactNode;
  initialArea?: string;
  hideNavigation?: boolean;
}) {
  const [area, setArea] = useState(initialArea);
  return (
    <AreaContext.Provider value={area}>
      {!hideNavigation && <Segments
        items={["Visão geral", "Entregas", "Materiais", "Agenda"]}
        value={area}
        onChange={setArea}
        label="Navegação do projeto"
      />}
      <div className="ap-project-content">{children}</div>
    </AreaContext.Provider>
  );
}
export function ProjectArea({
  area,
  children,
}: {
  area: string;
  children: ReactNode;
}) {
  const current = useContext(AreaContext);
  return (
    <div hidden={current !== area} className="ap-area">
      {children}
    </div>
  );
}
const labels: Record<string, string> = {
  name: "Nome",
  title: "Título",
  description: "Descrição",
  quantity: "Quantidade",
  unit_price: "Valor unitário",
  price: "Valor",
  total: "Total",
  deliverables: "Entregas",
  career_length: "Tempo de carreira",
  style: "Estilo musical",
  stage: "Momento atual",
  materials: "Materiais disponíveis",
  has_support: "Apoio profissional",
  support_details: "Detalhes do apoio",
  main_challenge: "Principal desafio",
  keep: "O que manter",
  change: "O que mudar",
  artist_name_intention: "Nome artístico",
  perception: "Percepção desejada",
  references: "Referências",
  reference_likes: "O que agrada nas referências",
  avoid: "O que evitar",
  three_months: "Objetivos em três meses",
  important_date: "Data importante",
  hours_per_week: "Disponibilidade semanal",
  content_capacity: "Produção de conteúdo",
  creative_support: "Apoio criativo",
  investment: "Investimento",
  format: "Formato",
  other: "Observações",
  other_links: "Outros links",
};
export const fieldLabel = (key: string) =>
  labels[key] || key.replaceAll("_", " ");
export function ReadableContent({ value }: { value: unknown }) {
  if (value == null || value === "") return null;
  if (Array.isArray(value))
    return (
      <ul className="ap-content-list">
        {value.map((item, i) => (
          <li key={i}>
            <ReadableContent value={item} />
          </li>
        ))}
      </ul>
    );
  if (typeof value === "object")
    return (
      <dl className="ap-definition">
        {Object.entries(value)
          .filter(([, item]) => item != null && item !== "")
          .map(([key, item]) => (
            <div key={key}>
              <dt>{fieldLabel(key)}</dt>
              <dd>
                <ReadableContent value={item} />
              </dd>
            </div>
          ))}
      </dl>
    );
  return (
    <p className="ap-copy">
      {typeof value === "boolean" ? (value ? "Sim" : "Não") : String(value)}
    </p>
  );
}

export function Sheet({
  children,
  onClose,
  busy = false,
}: {
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busyRef.current) closeRef.current();
      if (event.key !== "Tab") return;
      const items = Array.from(
        ref.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
        ) || [],
      ).filter(
        (item) => !item.closest("[inert]") && item.getClientRects().length,
      );
      const first = items[0],
        last = items[items.length - 1];
      if (!first) {
        event.preventDefault();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === ref.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          document.activeElement === ref.current)
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", keydown);
      previous?.focus();
    };
  }, []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="ap-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Editar proposta"
    >
      {children}
    </div>
  );
}