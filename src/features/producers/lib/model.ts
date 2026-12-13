export type Producer = {
  id: string;
  profile_id: string;
  company_name: string;
  fantasy_name: string;
  cnpj: string | null;
  address: string | null;
  city: string;
  state: string;
  cep: string | null;
  commercial_phone: string | null;
  contact_phone: string | null;
  contact_person: string;
  owner_name: string | null;
  rating: number | null;
  admin_notes: string | null;
  avatar_url: string | null;
  email: string | null;
  unk_pix: string | null;
  agency: string | null;
  account_number: string | null;
  bank_name: string | null;
  bank_account: string | null;
  logo_url: string | null;
  website: string | null;
  default_commission_rate: number | null;
  created_at: string | null;
  updated_at: string | null;
};

export type EditableProducer = Omit<Producer, "id" | "profile_id" | "created_at" | "updated_at">;

export function display(value: string | number | null | undefined, fallback = "Não informado") {
  return value === null || value === undefined || value === "" ? fallback : String(value);
}
