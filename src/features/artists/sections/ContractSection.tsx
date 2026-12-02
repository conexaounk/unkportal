import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { BadgeCheck, CircleDollarSign, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { artistsQuery } from "../hooks/useArtists";
import { Section } from "../components/Section";
import { money } from "../lib/money";

function localDateInputValue() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function displayDate(value: string) {
  return new Date(value).toLocaleDateString("pt-BR");
}

export function ContractSection({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(artistsQuery);
  const queryClient = useQueryClient();
  const artist = data.find((item) => item.id === intakeId);
  const [paidAmount, setPaidAmount] = useState(() => String(artist?.proposal?.total ?? ""));
  const [paidAt, setPaidAt] = useState(localDateInputValue);
  const [startsOn, setStartsOn] = useState(localDateInputValue);
  const [paymentMethod, setPaymentMethod] = useState("Pix");
  const [paymentReference, setPaymentReference] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  if (!artist) return <p role="alert">Artista não encontrado.</p>;

  const proposal = artist.proposal;
  if (!proposal || !["Aceita", "accepted"].includes(proposal.status)) {
    return (
      <Section
        title="Contrato & acesso"
        description="A confirmação do pagamento ficará disponível após o aceite da proposta."
      />
    );
  }

  if (artist.contract) {
    const active = artist.contract.status === "active";
    return (
      <Section
        title="Contrato & acesso"
        description={
          active
            ? "Pagamento registrado e acesso do artista ativo."
            : "Pagamento registrado; confira o estado atual do contrato."
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-muted/50 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Valor pago</p>
            <p className="mt-1 text-sm font-medium">{money(artist.contract.paid_amount)}</p>
          </div>
          <div className="rounded-xl bg-muted/50 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Data</p>
            <p className="mt-1 text-sm font-medium">{displayDate(artist.contract.paid_at)}</p>
          </div>
          <div className="rounded-xl bg-muted/50 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Método</p>
            <p className="mt-1 text-sm font-medium">{artist.contract.payment_method}</p>
          </div>
          <div className="rounded-xl bg-muted/50 p-3">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Referência</p>
            <p className="mt-1 break-words text-sm font-medium">
              {artist.contract.payment_reference}
            </p>
          </div>
          <div className="rounded-xl bg-muted/50 p-3 sm:col-span-2">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Contrato</p>
            <p className="mt-1 text-sm font-medium">
              {active ? "Ativo" : artist.contract.status} · início em{" "}
              {displayDate(artist.contract.starts_on)}
            </p>
          </div>
        </div>
      </Section>
    );
  }

  const artistUserId = artist.artist_user_id;
  if (!artistUserId) {
    return (
      <Section
        title="Confirmar pagamento"
        description="A proposta foi aceita, mas o artista ainda não está vinculado a uma conta."
      >
        <p className="text-sm text-muted-foreground">
          Vincule a conta do artista antes de ativar o contrato e liberar o acesso.
        </p>
      </Section>
    );
  }

  const submitPayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const amount = Number(paidAmount);
    const total = Number(proposal.total ?? 0);
    if (!Number.isFinite(amount) || amount <= 0 || (total > 0 && amount > total)) {
      toast.error("Informe um valor pago válido, até o total da proposta.");
      return;
    }
    if (!paymentReference.trim()) {
      toast.error("Informe o comprovante ou a referência do pagamento.");
      return;
    }

    setIsSaving(true);
    try {
      const { data: isAdmin, error: adminError } = await supabase.rpc("unk_artist_admin");
      if (adminError || !isAdmin)
        throw new Error("Apenas gestores autorizados podem confirmar pagamentos.");

      const { error } = await supabase.rpc("unk_activate_artist_contract", {
        p_artist_user_id: artistUserId,
        p_paid_amount: amount,
        p_paid_at: new Date(`${paidAt}T12:00:00`).toISOString(),
        p_payment_method: paymentMethod,
        p_payment_reference: paymentReference.trim(),
        p_proposal_id: proposal.id,
        p_starts_on: startsOn,
      });
      if (error) throw new Error(error.message);

      await queryClient.invalidateQueries({ queryKey: ["artists"] });
      toast.success("Pagamento confirmado e contrato ativado.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível confirmar o pagamento.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Section
      title="Confirmar pagamento"
      description={`${proposal.title} · ${money(Number(proposal.total ?? 0))}`}
    >
      <form className="space-y-4" onSubmit={submitPayment}>
        <p className="text-sm text-muted-foreground">
          Ao confirmar, o contrato será ativado e o acesso do artista será liberado.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            Valor recebido
            <Input
              required
              type="number"
              min="0.01"
              max={proposal.total ?? undefined}
              step="0.01"
              value={paidAmount}
              onChange={(event) => setPaidAmount(event.target.value)}
            />
          </label>
          <label className="space-y-1.5 text-sm">
            Data do pagamento
            <Input
              required
              type="date"
              value={paidAt}
              onChange={(event) => setPaidAt(event.target.value)}
            />
          </label>
          <label className="space-y-1.5 text-sm">
            Método
            <select
              required
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground"
            >
              <option>Pix</option>
              <option>Transferência bancária</option>
              <option>Cartão</option>
              <option>Dinheiro</option>
              <option>Outro</option>
            </select>
          </label>
          <label className="space-y-1.5 text-sm">
            Início do contrato
            <Input
              required
              type="date"
              value={startsOn}
              onChange={(event) => setStartsOn(event.target.value)}
            />
          </label>
        </div>
        <label className="block space-y-1.5 text-sm">
          Comprovante ou referência
          <Input
            required
            maxLength={500}
            value={paymentReference}
            onChange={(event) => setPaymentReference(event.target.value)}
            placeholder="ID da transação, comprovante ou observação"
          />
        </label>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CircleDollarSign className="mr-2 h-4 w-4" />
          )}
          {isSaving ? "Confirmando…" : "Confirmar pagamento e ativar contrato"}
        </Button>
      </form>
    </Section>
  );
}
