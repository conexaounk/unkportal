import { Mail } from "lucide-react";
import type { Producer } from "../lib/model";

function initials(producer: Producer) {
  return (producer.fantasy_name || producer.company_name).trim().slice(0, 2).toUpperCase();
}

export function ProducerAvatar({
  producer,
  large = false,
}: {
  producer: Producer;
  large?: boolean;
}) {
  const source = producer.logo_url || producer.avatar_url;
  return (
    <div className={`producer-avatar ${large ? "producer-avatar-large" : ""}`}>
      {source ? (
        <img src={source} alt={`Logo de ${producer.fantasy_name}`} />
      ) : (
        <span>{initials(producer)}</span>
      )}
    </div>
  );
}

export function ProducerField({
  label,
  value,
  onChange,
  required = false,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  required?: boolean;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="producer-field">
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      <input
        required={required}
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function ProducerDataItem({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
}) {
  return (
    <div className="producer-data-item">
      <Icon size={15} />
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}
