import { useState } from "react";
import { FormSection } from "~/components/layout/FormSection";
import { UAvatarUpload } from "~/components/uzzina/UAvatarUpload";
import { EyeIcon, EyeOffIcon, SaveIcon } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "~/components/ui/input-group";
import { Label } from "~/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
interface Area {
  slug: string;
  title: string;
}
interface AdminUserFormProps {
  person: Person | null; // Tipagem básica para agilizar (idealmente seria importado do DB types ou loader)
  areas: Area[];
  cloudName: string;
  uploadPreset: string;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}
export function AdminUserForm({
  person,
  areas,
  cloudName,
  uploadPreset,
  isSubmitting,
  onSubmit,
}: AdminUserFormProps) {
  const isNew = !person;
  const [showPassword, setShowPassword] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(
    person?.image || null,
  );
  const [selectedAreas, setSelectedAreas] = useState<string[]>(
    person?.areas || [],
  );
  return (
    <form className="flex flex-col gap-8" onSubmit={onSubmit}>
      {/* URL da imagem já enviada pelo widget — campo oculto */}
      <input name="image" type="hidden" value={imageUrl || ""} />

      <FormSection
        title="Perfil do usuário"
        description="Defina como este membro aparece na equipe."
      >
        {/* Avatar / UploadIcon Widget */}
        <div className="flex items-center gap-6">
          <UAvatarUpload
            aria-label="Alterar foto"
            cloudName={cloudName}
            fallback={person?.initials || "?"}
            folder="uzzina/people"
            image={imageUrl}
            onUpload={setImageUrl}
            uploadPreset={uploadPreset}
          />

          <div className="grid gap-1">
            <p className="font-medium">Foto de Perfil</p>
            <p className="text-sm text-secondary-foreground">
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

        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-4">
            <Label htmlFor="name">Nome</Label>
            <Input defaultValue={person?.name} id="name" name="name" required />
          </div>
          <div className="grid gap-4">
            <Label htmlFor="surname">Sobrenome</Label>
            <Input
              defaultValue={person?.surname}
              id="surname"
              name="surname"
              required
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-4">
            <Label htmlFor="initials">Iniciais</Label>
            <Input
              defaultValue={person?.initials}
              id="initials"
              maxLength={2}
              name="initials"
              placeholder="AB"
              required
            />
          </div>
          <div className="grid gap-4">
            <Label htmlFor="short">Nome Curto</Label>
            <Input
              defaultValue={person?.short || ""}
              id="short"
              name="short"
              placeholder="Como te chamam"
            />
          </div>
        </div>

        <div className="grid gap-4">
          <Label htmlFor="email">E-mail</Label>
          <Input
            defaultValue={person?.email || ""}
            id="email"
            name="email"
            required
            type="email"
          />
          {!isNew && (
            <p className="text-base text-secondary-foreground">
              Nota: Alterar o email aqui não altera o login, apenas o perfil.
            </p>
          )}
        </div>
      </FormSection>

      <hr />

      <FormSection
        title="Acesso e permissões"
        description="Configure as credenciais e o acesso deste membro."
      >
        {isNew && (
          <div className="grid gap-4">
            <Label htmlFor="password">Senha Provisória</Label>
            <InputGroup>
              <InputGroupInput
                id="password"
                minLength={6}
                name="password"
                required
                type={showPassword ? "text" : "password"}
              />
              <InputGroupAddon align="inline-end" className="pr-2 pl-1">
                <InputGroupButton
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setShowPassword(!showPassword)}
                  type="button"
                >
                  {showPassword ? (
                    <EyeOffIcon className="size-4" />
                  ) : (
                    <EyeIcon className="size-4" />
                  )}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </div>
        )}

        {areas.length > 0 && (
          <div className="grid gap-4">
            <span className="font-medium">Áreas</span>
            <ToggleGroup
              aria-label="Áreas de atuação"
              className="flex-wrap"
              multiple
              onValueChange={setSelectedAreas}
              value={selectedAreas}
              variant="outline"
            >
              {areas.map((area) => (
                <ToggleGroupItem key={area.slug} value={area.slug}>
                  {area.title}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {/* Input oculto para submissão nativa do form com nome 'areas' */}
            {selectedAreas.map((areaSlug) => (
              <input
                key={areaSlug}
                name="areas"
                type="hidden"
                value={areaSlug}
              />
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-2">
            <Checkbox
              defaultChecked={person?.visible ?? true}
              id="visible"
              name="visible"
              value="on"
            />
            <Label className="cursor-pointer select-none" htmlFor="visible">
              Ativo / Visível
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              defaultChecked={person?.admin ?? false}
              id="admin"
              name="admin"
              value="on"
            />
            <Label className="cursor-pointer select-none" htmlFor="admin">
              Admin
            </Label>
          </div>
        </div>
      </FormSection>

      <hr />

      <div className="flex justify-end gap-4">
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting
            ? "Salvando..."
            : isNew
              ? "Criar usuário"
              : "Salvar usuário"}
          <SaveIcon className="size-4" />
        </Button>
      </div>
    </form>
  );
}
