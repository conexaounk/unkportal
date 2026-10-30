import { useCallback, useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Check, FileText, Image as ImageIcon, Loader2, Trash2, Upload, Video, X } from "lucide-react";

import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { compressVideo, needsCompression, type CompressionProgress } from "@/lib/videoCompression";

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB after compression
const MAX_ORIGINAL_SIZE_BYTES = 500 * 1024 * 1024; // 500MB before compression
const STORAGE_BUCKET = "dj-presskit";
const STORAGE_PATH_PREFIX = "dj-media";

type UploadStatus = "pending" | "compressing" | "uploading" | "complete" | "error";

const categoryOptions = [
  { value: "presskit", label: "Press Kit", icon: "📸" },
  { value: "logo", label: "Logo", icon: "🎨" },
  { value: "backdrop", label: "Backdrop", icon: "🖼️" },
  { value: "fotos", label: "Fotos", icon: "📷" },
  { value: "documentos", label: "Documentos", icon: "📄" },
  { value: "video", label: "Vídeo", icon: "🎬" },
  { value: "avatar", label: "Avatar", icon: "🪪" },
] as const;

type MediaCategory = (typeof categoryOptions)[number]["value"];
type MediaFileType = "image" | "video" | "audio" | "document";

type UploadItem = {
  file: File;
  category: MediaCategory;
  preview?: string;
  progress: number;
  status: UploadStatus;
  title: string;
  errorMessage?: string;
  compressionMessage?: string;
  needsCompression?: boolean;
};

interface MediaUploadProps {
  djId?: string;
  djName?: string;
  onUploadComplete?: () => void;
  onCancel?: () => void;
}

const formatFileSize = (bytes: number) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB"];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  return `${value.toFixed(exponent === 0 ? 0 : 2)} ${units[exponent]}`;
};

const getFileIcon = (file: File) => {
  if (file.type.startsWith("image/")) return <ImageIcon className="h-5 w-5" />;
  if (file.type.startsWith("video/")) return <Video className="h-5 w-5" />;
  return <FileText className="h-5 w-5" />;
};

const sanitizeForPath = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();

const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const source = error as Record<string, unknown>;
    for (const key of ["message", "error_description", "error", "details", "hint"]) {
      const value = source[key];
      if (typeof value === "string" && value.trim()) return value;
    }
  }
  return "Falha ao enviar arquivo.";
};

const mapMimeTypeToFileType = (mime: string): MediaFileType => {
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return "document";
};

const inferCategoryFromFile = (file: File): MediaCategory => {
  if (file.type.startsWith("image/")) return "fotos";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "presskit";
  return "documentos";
};

export function MediaUpload({ djId, onUploadComplete, onCancel }: MediaUploadProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadItems, setUploadItems] = useState<UploadItem[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const revokePreview = useCallback((preview?: string) => {
    if (preview) URL.revokeObjectURL(preview);
  }, []);

  const clearAllFiles = useCallback(() => {
    setUploadItems((prev) => {
      prev.forEach((item) => revokePreview(item.preview));
      return [];
    });
  }, [revokePreview]);

  const updateItem = useCallback((index: number, payload: Partial<UploadItem>) => {
    setUploadItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...payload } : item))
    );
  }, []);

  const handleFileSelection = useCallback(
    (fileList: FileList | null) => {
      if (!fileList?.length) return;

      const files = Array.from(fileList);
      const validFiles = files.filter((f) => f.size <= MAX_ORIGINAL_SIZE_BYTES);
      const oversized = files.filter((f) => f.size > MAX_ORIGINAL_SIZE_BYTES);

      if (oversized.length) {
        toast({
          variant: "destructive",
          title: "Arquivo muito grande",
          description: `Os arquivos ${oversized.map((f) => f.name).join(", ")} excedem 500MB.`,
        });
      }

      setUploadItems((prev) => [
        ...prev,
        ...validFiles.map((file) => ({
          file,
          category: inferCategoryFromFile(file),
          preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
          progress: 0,
          status: "pending" as UploadStatus,
          title: file.name,
          needsCompression: needsCompression(file),
        })),
      ]);
    },
    [toast]
  );

  const handleRemove = useCallback(
    (index: number) => {
      setUploadItems((prev) => {
        const target = prev[index];
        if (target?.preview) revokePreview(target.preview);
        return prev.filter((_, i) => i !== index);
      });
    },
    [revokePreview]
  );

  const handleUploadAll = useCallback(async () => {
    if (!djId) {
      toast({
        variant: "destructive",
        title: "DJ não encontrado",
        description: "É necessário selecionar um DJ.",
      });
      return;
    }

    const pendingItems = uploadItems.filter((i) => i.status === "pending");
    if (!pendingItems.length) {
      toast({ title: "Nenhum arquivo para enviar" });
      return;
    }

    setIsUploading(true);
    let successCount = 0;

    for (const [index, item] of uploadItems.entries()) {
      if (item.status !== "pending") continue;

      try {
        let fileToUpload = item.file;

        // Check if video needs compression
        if (needsCompression(item.file)) {
          updateItem(index, { 
            status: "compressing", 
            progress: 0,
            compressionMessage: "Iniciando compressão..." 
          });

          try {
            fileToUpload = await compressVideo(item.file, (progress: CompressionProgress) => {
              updateItem(index, { 
                progress: Math.round(progress.progress * 0.7), // 70% for compression
                compressionMessage: progress.message 
              });
            });
            
            toast({
              title: "Vídeo comprimido!",
              description: `${formatFileSize(item.file.size)} → ${formatFileSize(fileToUpload.size)}`,
            });
          } catch (compressionError) {
            console.error('Compression failed:', compressionError);
            const errorMsg = compressionError instanceof Error 
              ? compressionError.message 
              : 'Compressão falhou';
            
            updateItem(index, { 
              status: "error", 
              errorMessage: `${errorMsg}. Vídeo máximo permitido: 50MB. Seu vídeo: ${formatFileSize(item.file.size)}.` 
            });
            continue;
          }
        }

        // Check final file size
        if (fileToUpload.size > MAX_FILE_SIZE_BYTES) {
          updateItem(index, { 
            status: "error", 
            errorMessage: `Arquivo ainda muito grande (${formatFileSize(fileToUpload.size)}). Limite: 50MB.` 
          });
          continue;
        }

        updateItem(index, { status: "uploading", progress: 75 });

        const ext = fileToUpload.name.split(".").pop();
        const uniqueId = `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
        const name = `${uniqueId}.${ext}`;
        const path = `${STORAGE_PATH_PREFIX}/${djId}/${item.category}/${name}`;

        const { data, error } = await supabase.storage
          .from(STORAGE_BUCKET)
          .upload(path, fileToUpload);

        if (error) throw error;

        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://ezbbifzmnghlzdcxrbqj.supabase.co";
        const projectId = supabaseUrl.split('//')[1]?.split('.')[0] || 'ezbbifzmnghlzdcxrbqj';
        const publicUrl = `https://${projectId}.supabase.co/storage/v1/object/public/${STORAGE_BUCKET}/${path}`;

        await supabase.from("media_files").insert({
          dj_id: djId,
          file_name: item.title,
          file_size: fileToUpload.size,
          file_type: mapMimeTypeToFileType(fileToUpload.type),
          file_url: publicUrl,
          category: item.category,
        });

        updateItem(index, { status: "complete", progress: 100 });
        successCount++;
      } catch (err) {
        updateItem(index, { status: "error", errorMessage: extractErrorMessage(err) });
      }
    }

    setIsUploading(false);

    if (successCount > 0) {
      toast({ title: "Upload concluído", description: `${successCount} arquivos enviados.` });
      onUploadComplete?.();
      clearAllFiles();
    }
  }, [djId, uploadItems, toast, user?.id, updateItem, clearAllFiles, onUploadComplete]);

  useEffect(() => {
    return () => uploadItems.forEach((i) => revokePreview(i.preview));
  }, [uploadItems, revokePreview]);

  return (
    <div className="flex flex-col max-h-[80vh] overflow-hidden bg-[#0b0614] text-white rounded-2xl">
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-200">Upload de Mídia</label>
          <p className="text-xs text-gray-400">
            Adicione press kits, logos, backdrops e outros materiais do DJ.
            <br />
            <span className="text-cyan-400">Vídeos grandes serão automaticamente comprimidos!</span>
          </p>

          <div
            className={`relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${isDragOver
              ? "border-cyan-400 bg-cyan-500/10"
              : "border-indigo-700/50 bg-black/60 hover:border-cyan-400/80"
              }`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              handleFileSelection(e.dataTransfer.files);
            }}
          >
            <Upload size={28} className="text-cyan-300" />
            <p className="text-sm font-medium">Arraste arquivos ou clique</p>
            <p className="text-xs text-gray-400">
              Imagens, vídeos até 500MB (serão comprimidos), documentos
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,video/*,audio/*,.pdf,.zip,.rar"
            className="hidden"
            onChange={(e) => handleFileSelection(e.target.files)}
          />
        </div>

        {uploadItems.length > 0 && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-semibold text-lg">Arquivos ({uploadItems.length})</h4>
              <button
                onClick={clearAllFiles}
                className="text-xs text-gray-400 hover:text-white transition"
              >
                Limpar tudo
              </button>
            </div>

            <div className="space-y-3">
              {uploadItems.map((file, index) => (
                <div
                  key={index}
                  className="flex flex-col gap-3 rounded-lg border border-white/10 bg-black/40 p-3"
                >
                  <div className="flex gap-3">
                    {file.preview ? (
                      <img
                        src={file.preview}
                        alt="Preview"
                        className="h-14 w-14 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300">
                        {getFileIcon(file.file)}
                      </div>
                    )}

                    <div className="flex-1">
                      <input
                        type="text"
                        value={file.title}
                        onChange={(e) =>
                          updateItem(index, { title: e.target.value })
                        }
                        className="w-full bg-transparent border-none text-sm font-medium focus:outline-none"
                      />
                      <p className="text-xs text-gray-400">
                        {formatFileSize(file.file.size)}
                        {file.needsCompression && file.status === "pending" && (
                          <span className="ml-2 text-yellow-400">• Será comprimido</span>
                        )}
                      </p>
                      
                      {/* Progress bar for compression/upload */}
                      {(file.status === "compressing" || file.status === "uploading") && (
                        <div className="mt-2 space-y-1">
                          <div className="flex items-center gap-2">
                            <Loader2 className="h-3 w-3 animate-spin text-cyan-400" />
                            <span className="text-xs text-cyan-400">
                              {file.status === "compressing" 
                                ? file.compressionMessage || "Comprimindo vídeo..."
                                : "Enviando..."}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-gray-700">
                            <div
                              className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 transition-all duration-300"
                              style={{ width: `${file.progress}%` }}
                            />
                          </div>
                        </div>
                      )}
                      
                      {file.status === "error" && (
                        <p className="text-xs text-red-400 mt-1">{file.errorMessage}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {file.status === "complete" && (
                        <Check className="text-green-400 w-5 h-5" />
                      )}
                      {file.status === "error" && (
                        <X className="text-red-400 w-5 h-5" />
                      )}
                      <button
                        onClick={() => handleRemove(index)}
                        disabled={file.status === "uploading" || file.status === "compressing"}
                        className="text-gray-400 hover:text-red-400 disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <select
                    value={file.category}
                    onChange={(e) =>
                      updateItem(index, { category: e.target.value as MediaCategory })
                    }
                    disabled={file.status !== "pending"}
                    className="rounded-lg border border-indigo-500/30 bg-black/60 px-3 py-2 text-sm text-white focus:ring-2 focus:ring-indigo-500/50"
                  >
                    {categoryOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.icon} {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {uploadItems.length > 0 && (
        <div className="border-t border-white/10 p-4 flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="rounded-lg border border-white/20 px-5 py-2 text-sm text-gray-200 hover:bg-white/10"
          >
            Cancelar
          </button>
          <button
            onClick={handleUploadAll}
            disabled={isUploading || uploadItems.every((f) => f.status !== "pending")}
            className="rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-600 px-6 py-2 text-sm font-semibold text-white hover:from-cyan-600 hover:to-indigo-700 disabled:opacity-50 transition-all"
          >
            <Upload className="h-4 w-4 inline-block mr-2" />
            Enviar {uploadItems.filter((f) => f.status === "pending").length}
          </button>
        </div>
      )}
    </div>
  );
}
