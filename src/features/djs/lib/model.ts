import type { DjRecord } from "./types";

export type DjForm = {
  artist_name: string;
  full_name: string;
  genre: string;
  email: string;
  whatsapp: string;
  location: string;
  birth_date: string;
  cpf: string;
  pix_key: string;
  portfolio_url: string;
  instagram_url: string;
  youtube_url: string;
  tiktok_url: string;
  soundcloud_url: string;
  branding_url: string;
  base_price: string;
  is_active: boolean;
  unkash_enabled: boolean;
};

export type ImageCrop = { zoom: number; x: number; y: number };
export type ImageDimensions = { width: number; height: number } | null;
export type DjEventForm = { event_name: string; event_date: string; location: string; fee: string };

export const emptyDjForm: DjForm = {
  artist_name: "",
  full_name: "",
  genre: "",
  email: "",
  whatsapp: "",
  location: "",
  birth_date: "",
  cpf: "",
  pix_key: "",
  portfolio_url: "",
  instagram_url: "",
  youtube_url: "",
  tiktok_url: "",
  soundcloud_url: "",
  branding_url: "",
  base_price: "",
  is_active: true,
  unkash_enabled: false,
};

export const emptyEventForm: DjEventForm = {
  event_name: "",
  event_date: "",
  location: "",
  fee: "",
};
export const initialImageCrop: ImageCrop = { zoom: 1, x: 0, y: 0 };
export const maxImageSize = 6 * 1024 * 1024;
export const avatarAspectRatio = 1;
export const backgroundAspectRatio = 16 / 9;

export const imageExtensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
  ["image/gif", "gif"],
]);

export function getDjName(dj: DjRecord) {
  return dj.artist_name || dj.full_name;
}

export function getStatusLabel(status: string | null) {
  if (!status) return "Agendado";
  const labels: Record<string, string> = {
    confirmed: "Confirmado",
    pending: "Pendente",
    completed: "Concluído",
    cancelled: "Cancelado",
  };
  return labels[status] || status;
}

export function getCropImageStyle(
  dimensions: ImageDimensions,
  crop: ImageCrop,
  aspectRatio: number,
) {
  if (!dimensions)
    return {
      width: "100%",
      height: "100%",
      objectFit: "cover" as const,
      transform: `scale(${crop.zoom})`,
      objectPosition: `${50 + crop.x / 2}% ${50 + crop.y / 2}%`,
    };

  const imageAspect = dimensions.width / dimensions.height;
  const width = Math.max(100, (imageAspect / aspectRatio) * 100) * crop.zoom;
  const height = Math.max(100, (aspectRatio / imageAspect) * 100) * crop.zoom;
  return {
    position: "absolute" as const,
    width: `${width}%`,
    height: `${height}%`,
    maxWidth: "none",
    left: `${50 + (((100 - width) / 2) * crop.x) / 100}%`,
    top: `${50 + (((100 - height) / 2) * crop.y) / 100}%`,
    transform: "translate(-50%, -50%)",
    objectFit: "fill" as const,
  };
}

export async function createCroppedImage(file: File, crop: ImageCrop, aspectRatio: number) {
  const sourceUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = sourceUrl;
    await image.decode();

    const baseWidth = Math.min(image.naturalWidth, image.naturalHeight * aspectRatio);
    const baseHeight = baseWidth / aspectRatio;
    const cropWidth = baseWidth / crop.zoom;
    const cropHeight = baseHeight / crop.zoom;
    const sourceX = Math.max(
      0,
      Math.min(
        image.naturalWidth - cropWidth,
        ((image.naturalWidth - cropWidth) / 2) * (1 + crop.x / 100),
      ),
    );
    const sourceY = Math.max(
      0,
      Math.min(
        image.naturalHeight - cropHeight,
        ((image.naturalHeight - cropHeight) / 2) * (1 + crop.y / 100),
      ),
    );
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = Math.round(canvas.width / aspectRatio);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível ajustar a imagem.");
    context.drawImage(
      image,
      sourceX,
      sourceY,
      cropWidth,
      cropHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    );

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error("Não foi possível preparar a imagem.")),
        "image/jpeg",
        0.92,
      );
    });
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}-cortada.jpg`, {
      type: "image/jpeg",
    });
  } finally {
    URL.revokeObjectURL(sourceUrl);
  }
}
