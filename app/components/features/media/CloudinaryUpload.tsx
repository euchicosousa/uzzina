import { useEffect, useRef } from "react";
import type { VariantProps } from "class-variance-authority";
import { Button, type buttonVariants } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import { readCloudinaryPalette } from "./cloudinary-palette";

// Tipagem mínima do Cloudinary Upload Widget global
declare global {
  interface Window {
    cloudinary?: {
      createUploadWidget: (
        options: object,
        callback: (
          error: unknown,
          result: {
            event: string;
            info: {
              secure_url: string;
              public_id: string;
              resource_type?: string;
              format?: string;
              original_filename?: string;
              coordinates?: {
                custom?: number[][];
              };
            };
          },
        ) => void,
      ) => {
        open: () => void;
        destroy: () => void;
      };
    };
  }
}
interface CloudinaryUploadProps {
  cloudName: string;
  uploadPreset: string;
  folder?: string;
  /**
   * Se true, força crop 1:1 (ideal para avatares).
   * Se false ou omitido, respeita a proporção original.
   */
  square?: boolean;
  /**
   * Tipo de recurso aceito pelo widget.
   * "image" (padrão) | "video" | "auto" (qualquer arquivo)
   */
  resourceType?: "image" | "video" | "auto";
  /**
   * Se true, permite selecionar múltiplos arquivos por sessão.
   * onUpload é chamado individualmente para cada arquivo concluído.
   */
  multiple?: boolean;
  /** Largura máxima do output (padrão: 800px, ignorado para não-imagem) */
  outputWidth?: number;
  /** Chamado após cada upload com a URL final e metadados do arquivo */
  onUpload: (
    url: string,
    meta: {
      resourceType: string;
      format: string;
      originalFilename?: string;
    },
  ) => void;
  children: React.ReactNode;
  "aria-label"?: string;
  className?: string;
  variant?: NonNullable<VariantProps<typeof buttonVariants>["variant"]>;
  size?: NonNullable<VariantProps<typeof buttonVariants>["size"]>;
  isRounded?: boolean;
}
function createWidgetId() {
  return `cloudinary-widget-${Math.random().toString(36).substr(2, 9)}`;
}

function removeWidgetElement(id: string) {
  const iframe = document.getElementById(id);
  if (!iframe) return;
  const wrapper = iframe.closest(".cloudinary-overlay");
  if (wrapper) {
    wrapper.remove();
  } else {
    iframe.remove();
  }
}

export function CloudinaryUpload({
  cloudName,
  uploadPreset,
  folder = "uzzina",
  square = false,
  resourceType = "image",
  multiple = false,
  outputWidth = 800,
  onUpload,
  children,
  "aria-label": ariaLabel,
  className,
  variant = "secondary",
  size = "xs",
  isRounded = false,
}: CloudinaryUploadProps) {
  const widgetRef = useRef<{
    open: () => void;
    close?: (options?: { quiet?: boolean }) => void;
    destroy: () => void;
  } | null>(null);

  const widgetId = useRef(createWidgetId());
  const widgetPaletteRef = useRef("");
  // Widgets replaced after a theme change. They are only destroyed on unmount,
  // so an upload still running in one of them is not interrupted.
  const retiredWidgetsRef = useRef<
    { id: string; widget: { destroy: () => void } }[]
  >([]);

  // Mantém sempre a referência mais recente do onUpload para evitar closures stale.
  // O widget é criado uma única vez — sem este ref o callback ficaria preso
  // à versão do onUpload capturada no render de criação.
  const onUploadRef = useRef(onUpload);
  useEffect(() => {
    onUploadRef.current = onUpload;
  });

  // Carrega o script do widget uma única vez por página
  useEffect(() => {
    if (document.getElementById("cloudinary-widget-script")) return;
    const script = document.createElement("script");
    script.id = "cloudinary-widget-script";
    script.src = "https://upload-widget.cloudinary.com/latest/global/all.js";
    script.async = true;
    document.head.appendChild(script);
  }, []);

  // Destrói o widget ao desmontar o componente
  useEffect(() => {
    return () => {
      if (widgetRef.current) {
        try {
          widgetRef.current.close?.({ quiet: true });
        } catch {
          // Ignores
        }
        try {
          widgetRef.current.destroy();
        } catch {
          // Ignores
        }
        widgetRef.current = null;
      }

      for (const retired of retiredWidgetsRef.current) {
        try {
          retired.widget.destroy();
        } catch {
          // Ignores
        }
        removeWidgetElement(retired.id);
      }
      retiredWidgetsRef.current = [];

      // Cleanup de fallback apenas para o iframe/overlay DESSA instância (evita quebrar widgets de outros componentes)
      removeWidgetElement(widgetId.current);
    };
  }, []);
  function openWidget() {
    if (!uploadPreset) {
      console.error("CloudinaryUpload: uploadPreset não configurado.");
      return;
    }
    if (!window.cloudinary) {
      console.warn("CloudinaryUpload: script ainda carregando.");
      return;
    }

    // As cores são fixadas na criação do widget: se o tema mudou, cria outro.
    const palette = readCloudinaryPalette();
    const paletteKey = JSON.stringify(palette);
    if (widgetRef.current && widgetPaletteRef.current !== paletteKey) {
      retiredWidgetsRef.current.push({
        id: widgetId.current,
        widget: widgetRef.current,
      });
      widgetRef.current = null;
      widgetId.current = createWidgetId();
    }

    // Reutiliza o widget já existente.
    // IMPORTANTE: Não destruir o widget no evento `close` — em uploads múltiplos
    // o evento `close` pode chegar ANTES de todos os eventos `success`, o que
    // causava que apenas o último arquivo enviado fosse registrado.
    if (widgetRef.current) {
      widgetRef.current.open();
      return;
    }
    widgetPaletteRef.current = paletteKey;
    widgetRef.current = window.cloudinary.createUploadWidget(
      {
        id: widgetId.current,
        cloudName,
        uploadPreset,
        folder,
        resourceType,
        cropping: square && resourceType !== "auto",
        croppingAspectRatio: square ? 1 : undefined,
        showSkipCropButton: false,
        croppingShowDimensions: square,
        multiple,
        maxFileSize: 50_000_000,
        sources: ["local", "url", "camera"],
        // Same backdrop as our dialogs; the widget default is navy.
        styles: { palette, frame: { background: "#000000cc" } },
      },
      (error, result) => {
        if (!error && result.event === "success") {
          const {
            secure_url,
            public_id,
            coordinates,
            resource_type = "image",
            format = "",
            original_filename = "",
          } = result.info;
          let finalUrl: string;
          if (square && resource_type === "image") {
            // Crop 1:1 manual usando coordenadas selecionadas pelo usuário (avatar)
            const ext = format ? `.${format}` : "";
            const crop = coordinates?.custom?.[0];
            if (crop) {
              const [x, y, w, h] = crop;
              finalUrl = `https://res.cloudinary.com/${cloudName}/image/upload/x_${x},y_${y},w_${w},h_${h},c_crop/w_${outputWidth},q_auto/${public_id}${ext}`;
            } else {
              finalUrl = `https://res.cloudinary.com/${cloudName}/image/upload/c_fill,ar_1:1,w_${outputWidth},q_auto/${public_id}${ext}`;
            }
          } else {
            // Para todos os outros casos usa a secure_url diretamente
            finalUrl = secure_url;
          }
          onUploadRef.current(finalUrl, {
            resourceType: resource_type,
            format,
            originalFilename: original_filename,
          });
        }
      },
    );
    widgetRef.current.open();
  }
  return (
    <Button
      aria-label={ariaLabel}
      className={cn(isRounded && "rounded-full", className)}
      onClick={openWidget}
      size={size}
      type="button"
      variant={variant}
    >
      {children}
    </Button>
  );
}
