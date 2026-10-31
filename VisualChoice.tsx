import { Check } from "lucide-react";
import { visualAlternatives, type Question } from "./model";
export function VisualChoice({
  question,
  value,
  artistName,
  onChange,
}: {
  question: Question;
  value: string;
  artistName: string;
  onChange: (value: string) => void;
}) {
  return (
    <div
      className="iq-visual-options"
      role="radiogroup"
      aria-label={question.title}
    >
      <div className="iq-boards">
        {question.options!.map((option, index) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={value === option}
            onClick={() => onChange(option)}
            className={`iq-visual-card ${value === option ? "selected" : ""}`}
          >
            <div
              className={`iq-board iq-${question.visualSet}-${index}`}
              aria-hidden="true"
            >
              <div className="iq-board-meta">ARTIST / DIRECTION</div>
              <div className="iq-board-art">
                <i />
                <i />
                <i />
              </div>
              <strong>{artistName || "ARTISTA"}</strong>
              <div className="iq-board-bottom">
                <span>NOVO CAPÍTULO</span>
                <span>VOL. 01 ↗</span>
              </div>
            </div>
            <span className="iq-choice-caption">
              <span>
                <small>OPÇÃO {index + 1}</small>
                {option}
              </span>
              <span className="iq-radio">
                {value === option && <Check size={13} />}
              </span>
            </span>
            <span className="iq-reject-label">
              {value === option
                ? "Esta opção não me representa"
                : "Escolher como a que menos me representa"}
            </span>
          </button>
        ))}
      </div>
      {visualAlternatives.map((option) => (
        <button
          type="button"
          key={option}
          role="radio"
          aria-checked={value === option}
          className={`iq-option ${value === option ? "selected" : ""}`}
          onClick={() => onChange(option)}
        >
          {option}
          <span className="iq-radio">
            {value === option && <Check size={14} />}
          </span>
        </button>
      ))}
      <p className="iq-help">
        Rejeitar uma referência não significa aprovar as outras. Você poderá
        explicar sua escolha depois.
      </p>
    </div>
  );
}
