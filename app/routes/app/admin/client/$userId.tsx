import { confirmDialog } from "~/lib/confirm-dialog";
import { AppBarSpacer } from "~/components/layout/AppBarSpacer";
import { FormSection } from "~/components/layout/FormSection";
import { getQuerySessionGeneration } from "~/lib/query-client";
import { useRef } from "react";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, createFileRoute } from "@tanstack/react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "~/components/ui/input-group";
import { Label } from "~/components/ui/label";
import { UAvatarUpload } from "~/components/uzzina/UAvatarUpload";
import { UAvatarSelector } from "~/components/uzzina/UAvatarSelector";
import {
  archiveClient,
  createClient,
  getClientById,
  updateClient,
} from "~/models/clients";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAppContext } from "~/contexts/AppContext";
import { createSupabaseBrowserClient } from "~/lib/supabase.client";
import type { Client } from "~/types";
import { AdminGuard } from "~/components/features/AdminGuard";
export const Route = createFileRoute("/app/admin/client/$userId")({
  component: AdminClientPageWrapper,
});

function AdminClientPageWrapper() {
  return (
    <AdminGuard>
      <AdminClientPage />
    </AdminGuard>
  );
}
function AdminClientPage() {
  const appData = useAppContext();
  const { userId } = Route.useParams();
  const navigate = useNavigate();
  const supabase = createSupabaseBrowserClient();
  const queryClient = useQueryClient();
  const generation = useRef(getQuerySessionGeneration(queryClient)).current;
  const isCurrentSession = () =>
    generation === getQuerySessionGeneration(queryClient);

  const { partners } = appData;
  const isNew = userId === "new" || !userId;

  // Query do Cliente
  const { data: client } = useQuery({
    queryKey: ["client", "team", appData.person.user_id, userId],
    queryFn: async () => {
      if (isNew) return null;
      return getClientById(supabase, userId || "");
    },
    enabled: !!userId,
  });

  // Mutation para salvar
  const saveMutation = useMutation({
    mutationFn: async (
      clientData: Omit<
        Client,
        "id" | "created_at" | "active" | "password_hash"
      >,
    ) => {
      if (isNew) {
        await createClient(supabase, clientData);
      } else {
        await updateClient(supabase, userId || "", clientData);
      }
    },
    onSuccess: () => {
      if (!isCurrentSession()) return;
      queryClient.invalidateQueries({
        queryKey: ["client", "team", appData.person.user_id, userId],
      });
      queryClient.invalidateQueries({
        queryKey: ["clients"],
      });
      toast.success("Cliente salvo com sucesso!");
      navigate({
        to: "/app/admin/clients",
      });
    },
    onError: (err: unknown) => {
      if (!isCurrentSession()) return;
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      toast.error(`Erro ao salvar: ${message}`);
    },
  });

  // Mutation para arquivar
  const archiveMutation = useMutation({
    mutationFn: async () => {
      await archiveClient(supabase, userId || "");
    },
    onSuccess: () => {
      if (!isCurrentSession()) return;
      queryClient.invalidateQueries({
        queryKey: ["clients"],
      });
      toast.success("Cliente arquivado com sucesso!");
      navigate({
        to: "/app/admin/clients",
      });
    },
    onError: (err: unknown) => {
      if (!isCurrentSession()) return;
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      toast.error(`Erro ao arquivar: ${message}`);
    },
  });
  const isSubmitting = saveMutation.isPending || archiveMutation.isPending;
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Sincroniza imagem quando o cliente carregar
  useEffect(() => {
    if (client) {
      setImageUrl(client.image || null);
    }
  }, [client]);
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = (formData.get("name") as string)?.trim();
    const email = (formData.get("email") as string)?.trim();
    const rawPassword = (formData.get("password") as string)?.trim();
    const partnerSlugs = formData.getAll("partner_slugs") as string[];

    if (!name || !email || (isNew && !rawPassword)) {
      toast.error("Preencha todos os campos obrigatórios.");
      return;
    }

    if (rawPassword && rawPassword.length < 8) {
      toast.error("A senha deve conter no mínimo 8 caracteres.");
      return;
    }

    await saveMutation.mutateAsync({
      name,
      email,
      password: rawPassword ? rawPassword : null,
      image: imageUrl,
      partners: partnerSlugs,
    });
  };
  return (
    <div
      key={client?.id || "new"}
      className="mx-auto flex h-full w-full max-w-3xl flex-col p-8"
    >
      <div className="mb-8 flex items-center justify-between gap-8">
        <h1 className="pb-0 text-2xl font-bold">
          {isNew ? "Novo Cliente" : `Editar ${client?.name || ""}`}
        </h1>
        <Link className="font-medium hover:underline" to="/app/admin/clients">
          Voltar
        </Link>
      </div>

      <form className="flex flex-col gap-8" onSubmit={handleSubmit}>
        <input name="image" type="hidden" value={imageUrl || ""} />

        <FormSection
          title="Perfil do cliente"
          description="Defina o nome e a imagem exibidos para esta conta."
        >
          {/* Avatar / UploadIcon Widget */}
          <div className="flex items-center gap-6">
            <UAvatarUpload
              aria-label="Alterar foto"
              cloudName={appData.cloudName}
              fallback={client?.name || "?"}
              folder="uzzina/clients"
              image={imageUrl}
              onUpload={setImageUrl}
              uploadPreset={appData.uploadPreset}
            />

            <div className="grid gap-1">
              <p className="font-medium">Foto de Perfil</p>
              <p className="text-sm text-muted-foreground">
                Clique para fazer upload e recortar
              </p>
              {imageUrl && (
                <Button
                  onClick={() => setImageUrl(null)}
                  size="xs"
                  type="button"
                  variant="link"
                >
                  Remover imagem
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="name">Nome</Label>
            <Input
              defaultValue={client?.name || ""}
              id="name"
              name="name"
              placeholder="Nome do cliente"
              required
            />
          </div>
        </FormSection>

        <hr />

        <FormSection
          title="Acesso à conta"
          description="Configure o e-mail e a senha usados pelo cliente para entrar."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                defaultValue={client?.email || ""}
                id="email"
                name="email"
                placeholder="cliente@empresa.com"
                required
                type="email"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="password">Senha</Label>
              <InputGroup>
                <InputGroupInput
                  id="password"
                  name="password"
                  placeholder={
                    isNew
                      ? "Senha de acesso (mínimo 8 caracteres)"
                      : "Deixe em branco para manter a senha atual"
                  }
                  required={isNew}
                  type={showPassword ? "text" : "password"}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    aria-label={
                      showPassword ? "Ocultar senha" : "Mostrar senha"
                    }
                    onClick={(e) => {
                      e.preventDefault();
                      setShowPassword(!showPassword);
                    }}
                    type="button"
                  >
                    {showPassword ? (
                      <EyeIcon className="size-4" />
                    ) : (
                      <EyeOffIcon className="size-4" />
                    )}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
            </div>
          </div>
        </FormSection>

        <hr />

        <FormSection
          title="Parceiros com acesso"
          description="Escolha quais marcas e ações este cliente pode consultar."
        >
          <div className="grid gap-4">
            <UAvatarSelector
              initialSelectedIds={client?.partners || []}
              name="partner_slugs"
              options={partners
                .filter((p) => !p.archived)
                .sort((a, b) => a.title.localeCompare(b.title))
                .map((p) => ({
                  id: p.slug,
                  fallback: p.short,
                  image: p.image,
                  backgroundColor: p.colors[0],
                  color: p.colors[1],
                  title: p.title,
                }))}
            />
          </div>
        </FormSection>

        <hr />

        <div className="flex items-center justify-between gap-4">
          {!isNew && (
            <div className="flex gap-2">
              <Button
                disabled={isSubmitting}
                onClick={async () => {
                  if (
                    await confirmDialog({
                      title: "Arquivar este cliente?",
                      confirmLabel: "Arquivar",
                      destructive: true,
                    })
                  ) {
                    archiveMutation.mutate();
                  }
                }}
                type="button"
                variant="destructive"
              >
                Arquivar cliente
              </Button>
            </div>
          )}
          <Button className="ml-auto" disabled={isSubmitting} type="submit">
            {isSubmitting
              ? "Salvando..."
              : isNew
                ? "Criar cliente"
                : "Salvar cliente"}
          </Button>
        </div>
      </form>
      <AppBarSpacer />
    </div>
  );
}
