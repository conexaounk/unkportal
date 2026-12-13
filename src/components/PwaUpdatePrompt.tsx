import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { Button } from "@/components/ui/button";

export function PwaUpdatePrompt() {
  const [updating, setUpdating] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const { updateServiceWorker } = useRegisterSW({
    onNeedRefresh: () => setNeedRefresh(true),
    onRegisteredSW: (_swScriptUrl, registration) => {
      if (!registration) return;
      window.setInterval(() => void registration.update(), 60 * 60 * 1000);
    },
  });

  if (!needRefresh) return null;

  return (
    <aside
      role="status"
      className="fixed inset-x-4 bottom-4 z-[100] mx-auto flex max-w-md items-center justify-between gap-4 rounded-xl border bg-background p-4 text-foreground shadow-xl"
    >
      <p className="text-sm">Uma nova versão do portal está disponível.</p>
      <Button
        className="shrink-0 gap-2"
        disabled={updating}
        onClick={() => {
          setUpdating(true);
          void updateServiceWorker(true);
        }}
      >
        <RefreshCw className="size-4" />
        {updating ? "Atualizando…" : "Atualizar"}
      </Button>
    </aside>
  );
}
