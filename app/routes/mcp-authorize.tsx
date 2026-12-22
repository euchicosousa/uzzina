import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CheckCircle2Icon,
  LockIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  describeMcpDestination,
  getMcpDestinationHost,
} from "~/lib/mcp-redirect";
import { createSupabaseBrowserClient } from "~/lib/supabase.client";

export const Route = createFileRoute("/mcp-authorize")({
  component: McpAuthorizePage,
});

interface OAuthParams {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  state: string;
}

function readOAuthParams(): OAuthParams {
  if (typeof window === "undefined") {
    return {
      clientId: "",
      redirectUri: "",
      codeChallenge: "",
      codeChallengeMethod: "S256",
      state: "",
    };
  }
  const search = new URLSearchParams(window.location.search);
  return {
    clientId: search.get("client_id") ?? "",
    redirectUri: search.get("redirect_uri") ?? "",
    codeChallenge: search.get("code_challenge") ?? "",
    codeChallengeMethod: search.get("code_challenge_method") ?? "S256",
    state: search.get("state") ?? "",
  };
}

function McpAuthorizePage() {
  const [params] = useState<OAuthParams>(readOAuthParams);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    void supabase.auth.getSession().then(({ data }) => {
      setSessionToken(data.session?.access_token ?? null);
      setUserEmail(data.session?.user?.email ?? null);
      setLoadingSession(false);
    });
  }, []);

  const isParamsValid = Boolean(
    params.clientId && params.redirectUri && params.codeChallenge,
  );

  const destination = describeMcpDestination(params.redirectUri);
  const refusedHost = destination
    ? null
    : getMcpDestinationHost(params.redirectUri);

  const handleApprove = async () => {
    if (!sessionToken || !isParamsValid || !destination || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/mcp?oauth=approve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          client_id: params.clientId,
          redirect_uri: params.redirectUri,
          code_challenge: params.codeChallenge,
          code_challenge_method: params.codeChallengeMethod,
        }),
      });
      const payload = (await response.json()) as {
        code?: string;
        error?: string;
      };
      if (!response.ok || !payload.code) {
        setError(payload.error ?? "Não foi possível autorizar o conector.");
        setSubmitting(false);
        return;
      }
      const target = new URL(params.redirectUri);
      target.searchParams.set("code", payload.code);
      if (params.state) target.searchParams.set("state", params.state);
      window.location.assign(target.toString());
    } catch {
      setError("Erro de rede ao autorizar o conector MCP.");
      setSubmitting(false);
    }
  };

  const handleDeny = () => {
    if (!destination) return;
    try {
      const target = new URL(params.redirectUri);
      target.searchParams.set("error", "access_denied");
      if (params.state) target.searchParams.set("state", params.state);
      window.location.assign(target.toString());
    } catch {
      setError("URL de retorno inválida.");
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheckIcon className="size-5 text-primary" />
              Autorizar acesso MCP
            </CardTitle>
            <Badge variant="secondary">Admin</Badge>
          </div>
          <CardDescription className="text-base">
            Este pedido dá permissão para ver e alterar ações usando a sua conta
            da UZZINA.
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {!isParamsValid ? (
            <p className="text-base text-destructive" role="alert">
              Parâmetros OAuth ausentes ou inválidos. Inicie a conexão a partir
              das configurações de conectores do Claude ou ChatGPT.
            </p>
          ) : !destination ? (
            <Alert variant="destructive">
              <ShieldAlertIcon />
              <AlertTitle className="text-base">
                Destino não reconhecido
              </AlertTitle>
              <AlertDescription className="text-base">
                <p>
                  Este link enviaria o acesso para{" "}
                  <strong className="break-all">
                    {refusedHost ?? "um endereço inválido"}
                  </strong>
                  , que não é o Claude, o ChatGPT nem um programa neste
                  computador. Por segurança, a autorização foi bloqueada.
                </p>
                <p>
                  Se você não iniciou esta conexão, feche esta página. Se
                  iniciou, comece de novo pelas configurações de conectores do
                  Claude ou do ChatGPT.
                </p>
              </AlertDescription>
            </Alert>
          ) : loadingSession ? (
            <p className="text-base text-muted-foreground">
              Verificando sua sessão…
            </p>
          ) : !sessionToken ? (
            <div className="flex flex-col gap-3">
              <p className="text-base text-muted-foreground">
                Você precisa estar logado como administrador na UZZINA para
                aprovar esta conexão.
              </p>
              <Button render={<Link to="/login" />}>
                <LockIcon data-icon="inline-start" />
                Entrar na UZZINA
              </Button>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-1.5 text-base">
                <p>
                  O acesso será enviado para <strong>{destination}</strong>.
                </p>
                <p className="text-muted-foreground">
                  Autorize somente se foi você quem iniciou esta conexão agora.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 rounded-(--radius-base) bg-muted/50 p-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Conta: </span>
                  <span className="font-medium">{userEmail}</span>
                </div>
                <div className="truncate">
                  <span className="text-muted-foreground">Cliente: </span>
                  <span className="font-mono text-xs">{params.clientId}</span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5 text-sm">
                <p className="font-medium">Permissões solicitadas:</p>
                <ul className="flex flex-col gap-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2Icon className="size-4 shrink-0 text-primary" />
                    Consultar agenda, atrasadas, parceiros e observações
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2Icon className="size-4 shrink-0 text-primary" />
                    Criar, editar, remanejar, concluir e arquivar ações
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2Icon className="size-4 shrink-0 text-primary" />
                    Gravar briefings, conteúdo do Instagram e legendas
                  </li>
                </ul>
              </div>
            </>
          )}

          {error && (
            <p className="text-base text-destructive" role="alert">
              {error}
            </p>
          )}
        </CardContent>

        {isParamsValid && destination && sessionToken && (
          <CardFooter className="justify-end gap-2">
            <Button
              disabled={submitting}
              onClick={handleDeny}
              type="button"
              variant="outline"
            >
              Cancelar
            </Button>
            <Button
              disabled={submitting}
              onClick={() => void handleApprove()}
              type="button"
            >
              {submitting ? "Autorizando…" : "Autorizar acesso"}
            </Button>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
