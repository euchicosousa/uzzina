import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toast } from "sonner";
import type { Database } from "types/database";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog";
import { Button } from "~/components/ui/button";
import { QUERY_KEYS } from "~/lib/query-keys";
import {
  getMcpConnections,
  revokeMcpConnection,
  type McpConnection,
} from "~/models/mcp-connections";

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});
const formatDate = (value: string) => dateFormat.format(new Date(value));
const connectionName = (connection: McpConnection) =>
  connection.name ?? "Conexão anterior";

/** Lists the admin's own Claude and ChatGPT connections and ends them one by one. */
export function McpConnections({
  supabase,
  userId,
}: {
  supabase: SupabaseClient<Database>;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const queryKey = QUERY_KEYS.mcpConnections(userId);
  const [target, setTarget] = useState<McpConnection | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const connectionsQuery = useQuery({
    queryKey,
    queryFn: () => getMcpConnections(supabase),
    staleTime: 0,
  });
  const revokeMutation = useMutation({
    mutationFn: (id: string) => revokeMcpConnection(supabase, id),
    onSuccess: () => toast.success("Conexão desconectada."),
    onError: (error) => toast.error(error.message),
    onSettled: () => {
      setIsConfirming(false);
      return queryClient.invalidateQueries({ queryKey });
    },
  });

  return (
    <section
      aria-labelledby="mcp-connections-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-2">
        <h5 id="mcp-connections-title">Claude e ChatGPT</h5>
        <p className="text-base text-muted-foreground">
          Programas que podem ver e alterar ações usando a sua conta. Desconecte
          o que você não reconhecer ou não usar mais.
        </p>
      </div>

      {connectionsQuery.isPending ? (
        <p className="text-base text-muted-foreground">Carregando conexões…</p>
      ) : connectionsQuery.isError ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-base text-destructive" role="alert">
            {connectionsQuery.error.message}
          </p>
          <Button
            disabled={connectionsQuery.isFetching}
            onClick={() => void connectionsQuery.refetch()}
            size="sm"
            type="button"
            variant="outline"
          >
            Tentar de novo
          </Button>
        </div>
      ) : connectionsQuery.data.length === 0 ? (
        <p className="text-base text-muted-foreground">
          Nenhum programa conectado.
        </p>
      ) : (
        <ul className="divide-y">
          {connectionsQuery.data.map((connection) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 py-4"
              key={connection.id}
            >
              <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1">
                <p className="text-base font-medium wrap-anywhere">
                  {connectionName(connection)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Destino: {connection.destination ?? "não registrado"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Criada em {formatDate(connection.createdAt)} ·{" "}
                  {connection.lastUsedAt
                    ? `Último uso em ${formatDate(connection.lastUsedAt)}`
                    : "Ainda não usada"}
                </p>
              </div>
              <Button
                aria-label={`Desconectar ${connectionName(connection)}`}
                onClick={() => {
                  setTarget(connection);
                  setIsConfirming(true);
                }}
                size="sm"
                type="button"
                variant="outline"
              >
                Desconectar
              </Button>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog
        onOpenChange={(open) => {
          if (!revokeMutation.isPending) setIsConfirming(open);
        }}
        open={isConfirming}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Desconectar {target && connectionName(target)}?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              O programa perde o acesso às ações na hora. Para usar de novo,
              será preciso conectar e autorizar outra vez.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={revokeMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={revokeMutation.isPending}
              onClick={() => target && revokeMutation.mutate(target.id)}
              type="button"
              variant="destructive"
            >
              {revokeMutation.isPending ? "Desconectando…" : "Desconectar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
