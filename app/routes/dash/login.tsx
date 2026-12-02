import {
  AlertTriangleIcon,
  EyeIcon,
  EyeOffIcon,
  LogInIcon,
  LockIcon,
  AtSignIcon,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, createFileRoute } from "@tanstack/react-router";
import { UZZINALogo } from "~/components/logo";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "~/components/ui/input-group";
import { Label } from "~/components/ui/label";
import { authenticateClient } from "~/models/clients";
import { PortalHttpError } from "~/services/portal-http";
export const Route = createFileRoute("/dash/login")({
  component: DashLogin,
});
function DashLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Informe e-mail e senha.");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const authResult = await authenticateClient(email, password);
      if (!authResult) {
        setError("E-mail ou senha incorretos ou conta inativa.");
        setIsSubmitting(false);
        return;
      }

      // A sessão segura é gerenciada exclusivamente pelo cookie HttpOnly do servidor
      localStorage.removeItem("uzzina_dash_token");
      navigate({
        to: "/dash",
      });
    } catch (err) {
      console.error("Erro na autenticação do cliente:", err);
      setError(
        err instanceof PortalHttpError && err.status === 503
          ? "O portal está temporariamente indisponível. Tente novamente."
          : "Não foi possível entrar no portal. Tente novamente.",
      );
      setIsSubmitting(false);
    }
  };
  return (
    <div className="grid h-screen grid-cols-[1rem_minmax(0,28rem)_1rem] justify-center overflow-x-hidden sm:grid-cols-[2rem_minmax(0,28rem)_2rem]">
      <div className="border-r"></div>

      <div className="border_after border_before relative my-auto flex flex-col gap-12 p-8">
        <div>
          <UZZINALogo className="h-12" />
        </div>
        {error && (
          <Alert variant="destructive">
            <AlertTriangleIcon />
            <AlertTitle>Erro ao fazer login</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form aria-label="Acesso à UZZINA" onSubmit={handleSubmit}>
          <div className="mb-6">
            <Label
              className="mb-1.5 block cursor-pointer"
              htmlFor="dash-login-email"
            >
              E-mail
            </Label>
            <InputGroup>
              <InputGroupAddon align="inline-start" className="pr-1 pl-4">
                <AtSignIcon className="size-5 opacity-40" />
              </InputGroupAddon>
              <InputGroupInput
                autoComplete="email"
                autoFocus
                className="h-full px-3"
                id="dash-login-email"
                name="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                required
                type="email"
                value={email}
              />
            </InputGroup>
          </div>

          <div className="mb-6">
            <div className="mb-1.5 flex w-full items-center justify-between">
              <Label
                className="block cursor-pointer"
                htmlFor="dash-login-password"
              >
                Senha
              </Label>
            </div>
            <InputGroup>
              <InputGroupAddon align="inline-start" className="pr-1 pl-4">
                <LockIcon className="size-5 opacity-40" />
              </InputGroupAddon>
              <InputGroupInput
                autoComplete="current-password"
                className="h-full px-3"
                id="dash-login-password"
                name="password"
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <InputGroupAddon align="inline-end" className="pr-2 pl-1">
                <InputGroupButton
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setShowPassword(!showPassword)}
                  size="icon-xs"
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

          <div className="mt-6 flex justify-end">
            <Button disabled={isSubmitting} type="submit" variant="default">
              {isSubmitting ? "Entrando..." : "Fazer Login"}
              <LogInIcon />
            </Button>
          </div>
        </form>
      </div>

      <div className="border-l"></div>
    </div>
  );
}
