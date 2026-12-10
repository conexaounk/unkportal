import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  FileText,
  FolderOpen,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectValue,
  SelectItem,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { studioQuery, useStudioActions } from "../hooks/useStudio";
import {
  approvalLabel,
  filterStudioFiles,
  studioFolders,
  studioSize,
  type StudioFile,
  type StudioDecision,
} from "../lib/studio";
import { StudioFileDialog } from "../components/StudioFileDialog";

function FolderSelect({
  value,
  onChange,
  folders,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  folders: readonly string[];
  label: string;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {folders.map((folder) => (
          <SelectItem key={folder} value={folder}>
            {folder}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function StudioSection({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(studioQuery(intakeId));
  const actions = useStudioActions(intakeId);
  const [search, setSearch] = useState("");
  const [folder, setFolder] = useState("Todas as pastas");
  const [selected, setSelected] = useState<StudioFile | null>(null);
  const [fileEditor, setFileEditor] = useState<{ previous?: StudioFile } | null>(null);
  const [name, setName] = useState("");
  const [targetFolder, setTargetFolder] = useState("Documentos");
  const [upload, setUpload] = useState<File | null>(null);
  const [decisionEditor, setDecisionEditor] = useState<{ previous?: StudioDecision } | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState<
    { file: StudioFile } | { decision: StudioDecision } | null
  >(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const busy =
    actions.saveFile.isPending ||
    actions.saveDecision.isPending ||
    actions.removeFile.isPending ||
    actions.removeDecision.isPending;
  const folders = Array.from(new Set([...studioFolders, ...data.files.map((file) => file.folder)]));
  const files = filterStudioFiles(data.files, search, folder === "Todas as pastas" ? "" : folder);
  const startFile = (previous?: StudioFile) => {
    setError("");
    setMessage("");
    setName(previous?.name ?? "");
    setTargetFolder(previous?.folder ?? "Documentos");
    setUpload(null);
    setFileEditor(previous ? { previous } : {});
  };
  const startDecision = (previous?: StudioDecision) => {
    setError("");
    setMessage("");
    setTitle(previous?.title ?? "");
    setNote(previous?.note ?? "");
    setDecisionEditor(previous ? { previous } : {});
  };
  const report = (fault: unknown) =>
    setError(fault instanceof Error ? fault.message : "Não foi possível salvar.");

  return (
    <section className="space-y-5 text-foreground">
      <header className="border-b border-border pb-4">
        <h2 className="text-xl font-semibold">Creative Studio</h2>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
          <span>{data.files.length} materiais</span>
          <span>{data.decisions.length} decisões criativas</span>
        </div>
      </header>
      {message && (
        <p role="status" className="border-l-2 border-primary pl-3 text-sm">
          {message}
        </p>
      )}
      {error && !fileEditor && !decisionEditor && !confirm && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Tabs defaultValue="files">
        <TabsList>
          <TabsTrigger value="files">
            <FolderOpen size={16} className="mr-2" />
            Arquivos
          </TabsTrigger>
          <TabsTrigger value="decisions">
            <MessageSquare size={16} className="mr-2" />
            Decisões
          </TabsTrigger>
        </TabsList>
        <TabsContent value="files" className="space-y-4 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-0 flex-1 basis-44">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-2.5 text-muted-foreground"
              />
              <Input
                aria-label="Buscar materiais"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar materiais"
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-48">
              <FolderSelect
                value={folder}
                onChange={setFolder}
                folders={["Todas as pastas", ...folders]}
                label="Filtrar por pasta"
              />
            </div>
            <Button onClick={() => startFile()}>
              <Upload size={16} className="mr-2" />
              Enviar arquivo
            </Button>
          </div>
          {files.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center gap-3 border-y border-dashed border-border py-8 text-center">
              <FolderOpen size={32} className="text-muted-foreground" />
              <h3 className="font-medium">
                {data.files.length ? "Nenhum material encontrado" : "Nenhum arquivo enviado"}
              </h3>
              {data.files.length ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSearch("");
                    setFolder("Todas as pastas");
                  }}
                >
                  Limpar filtros
                </Button>
              ) : (
                <Button variant="outline" onClick={() => startFile()}>
                  <Plus size={16} className="mr-2" />
                  Primeiro material
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
              {files.map((file) => (
                <article
                  key={file.id}
                  className="min-w-0 rounded-lg border border-border bg-card p-4"
                >
                  <div className="flex items-start gap-3">
                    <FileText size={26} className="shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words font-medium">{file.name}</h3>
                      <p className="mt-1 break-words text-xs text-muted-foreground">
                        {file.folder} · v{file.version} · {studioSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={
                        file.approval === "approved"
                          ? "text-xs text-chart-2"
                          : "text-xs text-chart-3"
                      }
                    >
                      {approvalLabel(file.approval)}
                    </span>
                    <time className="text-xs text-muted-foreground" dateTime={file.updated_at}>
                      {new Date(file.updated_at).toLocaleDateString("pt-BR")}
                    </time>
                  </div>
                  <div className="mt-4 flex items-center gap-1 border-t border-border pt-3">
                    <Button variant="outline" size="sm" onClick={() => setSelected(file)}>
                      <MessageSquare size={14} className="mr-2" />
                      Ver e comentar
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Editar / enviar nova versão"
                      aria-label={`Editar ${file.name}`}
                      onClick={() => startFile(file)}
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Excluir material"
                      aria-label={`Excluir ${file.name}`}
                      disabled={busy}
                      onClick={() => {
                        setError("");
                        setConfirm({ file });
                      }}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="decisions" className="space-y-4 pt-3">
          <div className="flex justify-end">
            <Button onClick={() => startDecision()}>
              <Plus size={16} className="mr-2" />
              Nova decisão
            </Button>
          </div>
          {data.decisions.length === 0 && (
            <p className="border-y border-dashed border-border py-12 text-center text-muted-foreground">
              Nenhuma decisão criativa registrada.
            </p>
          )}
          <ol className="divide-y divide-border">
            {data.decisions.map((decision) => (
              <li key={decision.id} className="py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold">{decision.title}</h3>
                    <time className="text-xs text-muted-foreground" dateTime={decision.created_at}>
                      {new Date(decision.created_at).toLocaleString("pt-BR")}
                    </time>
                  </div>
                  <div className="flex shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Editar decisão"
                      aria-label={`Editar decisão ${decision.title}`}
                      onClick={() => startDecision(decision)}
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Excluir decisão"
                      aria-label={`Excluir decisão ${decision.title}`}
                      disabled={busy}
                      onClick={() => {
                        setError("");
                        setConfirm({ decision });
                      }}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm">{decision.note}</p>
              </li>
            ))}
          </ol>
        </TabsContent>
      </Tabs>
      {selected && (
        <StudioFileDialog
          key={`${selected.id}-${selected.storage_path}`}
          intakeId={intakeId}
          file={data.files.find((file) => file.id === selected.id) ?? selected}
          onClose={() => setSelected(null)}
        />
      )}
      <Dialog
        open={fileEditor !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setFileEditor(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto text-foreground">
          <DialogTitle className="tracking-normal">
            {fileEditor?.previous ? "Editar material" : "Enviar arquivo"}
          </DialogTitle>
          <DialogDescription>
            {fileEditor?.previous
              ? `Versão atual: ${fileEditor.previous.version}`
              : "Material criativo do artista"}
          </DialogDescription>
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              if (!fileEditor) return;
              setError("");
              try {
                await actions.saveFile.mutateAsync({
                  name,
                  folder: targetFolder,
                  file: upload,
                  ...fileEditor,
                });
                setFileEditor(null);
                setMessage("Material salvo no Creative Studio.");
              } catch (fault) {
                report(fault);
              }
            }}
          >
            <label className="block space-y-2 text-sm">
              Nome do material
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                disabled={busy}
              />
            </label>
            <div className="space-y-2 text-sm">
              <span>Pasta</span>
              <FolderSelect
                value={targetFolder}
                onChange={setTargetFolder}
                folders={folders}
                label="Pasta do material"
              />
            </div>
            <label className="block space-y-2 text-sm">
              {fileEditor?.previous ? "Nova versão (opcional, até 20 MB)" : "Arquivo (até 20 MB)"}
              <Input
                type="file"
                required={!fileEditor?.previous}
                disabled={busy}
                className="h-auto py-2"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  setUpload(file);
                  if (!name && file) setName(file.name);
                }}
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setFileEditor(null)}
              >
                Cancelar
              </Button>
              <Button disabled={busy}>
                <Upload size={16} className="mr-2" />
                {busy ? "Salvando…" : "Salvar material"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={decisionEditor !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setDecisionEditor(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto text-foreground">
          <DialogTitle className="tracking-normal">
            {decisionEditor?.previous ? "Editar decisão" : "Nova decisão criativa"}
          </DialogTitle>
          <DialogDescription>Direcionamento do projeto artístico</DialogDescription>
          <form
            className="space-y-4"
            onSubmit={async (event) => {
              event.preventDefault();
              setError("");
              try {
                await actions.saveDecision.mutateAsync({
                  title,
                  note,
                  ...(decisionEditor?.previous ? { previous: decisionEditor.previous } : {}),
                });
                setDecisionEditor(null);
                setMessage("Decisão criativa salva.");
              } catch (fault) {
                report(fault);
              }
            }}
          >
            <label className="block space-y-2 text-sm">
              Título
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                disabled={busy}
              />
            </label>
            <label className="block space-y-2 text-sm">
              Decisão / orientação
              <Textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                required
                disabled={busy}
                className="min-h-36"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => setDecisionEditor(null)}
              >
                Cancelar
              </Button>
              <Button disabled={busy}>{busy ? "Salvando…" : "Salvar decisão"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setConfirm(null);
        }}
      >
        <DialogContent className="w-[calc(100%-2rem)] text-foreground">
          <DialogTitle className="tracking-normal">
            Excluir {confirm && "file" in confirm ? "material" : "decisão"}?
          </DialogTitle>
          <DialogDescription className="break-words">
            {confirm && ("file" in confirm ? confirm.file.name : confirm.decision.title)}
          </DialogDescription>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" disabled={busy} onClick={() => setConfirm(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={async () => {
                if (!confirm) return;
                setError("");
                try {
                  if ("file" in confirm) await actions.removeFile.mutateAsync(confirm.file);
                  else await actions.removeDecision.mutateAsync(confirm.decision.id);
                  setConfirm(null);
                  setMessage("Item excluído do Creative Studio.");
                } catch (fault) {
                  report(fault);
                }
              }}
            >
              {busy ? "Excluindo…" : "Excluir"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
