import { useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { useCreateIntake } from "../hooks/useArtists";

export function NewIntakeForm() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [genre, setGenre] = useState("");
  const [link, setLink] = useState("");
  const create = useCreateIntake();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !genre.trim()) return;
    create.mutate(
      { artistName: name.trim(), genre: genre.trim() },
      {
        onSuccess: (url) => {
          setLink(url);
          toast.success("Link de pré-cadastro gerado.");
        },
        onError: (err) => toast.error(err.message),
      },
    );
  };

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
      >
        <Plus size={16} /> Novo pré-cadastro
      </button>
    );

  return (
    <form
      onSubmit={submit}
      className="w-full rounded-2xl border border-border bg-card p-4 sm:w-auto"
    >
      <div className="mb-3 flex items-center justify-between">
        <strong className="text-sm text-foreground">Novo pré-cadastro</strong>
        <button
          type="button"
          aria-label="Fechar"
          onClick={() => {
            setOpen(false);
            setLink("");
          }}
          className="text-muted-foreground"
        >
          <X size={16} />
        </button>
      </div>
      {link ? (
        <div className="space-y-2">
          <input
            readOnly
            value={link}
            aria-label="Link do convite"
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(link);
              toast.success("Link copiado.");
            }}
            className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            Copiar link
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="ni-name">
            Nome artístico
          </label>
          <input
            id="ni-name"
            placeholder="Nome artístico"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
          <label className="sr-only" htmlFor="ni-genre">
            Gênero
          </label>
          <input
            id="ni-genre"
            placeholder="Gênero"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground"
          />
          <button
            disabled={create.isPending}
            className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-60"
          >
            {create.isPending ? "Gerando..." : "Gerar link"}
          </button>
        </div>
      )}
    </form>
  );
}
