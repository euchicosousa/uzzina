import { AppBarSpacer } from "~/components/layout/AppBarSpacer";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CheckCircle2Icon, ClockIcon, PhoneIcon } from "lucide-react";
import { useMemo } from "react";
import { Badge } from "~/components/ui/badge";
import { buttonVariants } from "~/components/ui/button";
interface LeadDetailProps {
  lead: Lead;
}
export function LeadDetail({ lead }: LeadDetailProps) {
  // Parse `answers` JSON (matriz de { question, answer })
  const parsedAnswers = useMemo<LeadAnswer[]>(() => {
    if (!lead.answers) return [];
    try {
      if (typeof lead.answers === "string") {
        return JSON.parse(lead.answers);
      }
      if (Array.isArray(lead.answers)) {
        return lead.answers as unknown as LeadAnswer[];
      }
    } catch (e) {
      console.error("Erro ao fazer parse dos answers do lead:", e);
    }
    return [];
  }, [lead.answers]);

  // Limpa o número para gerar o link do WhatsApp (somente dígitos)
  const whatsappCleanNumber = useMemo(() => {
    const raw = lead.whatsapp.replace(/\D/g, "");
    if (raw.startsWith("55")) return raw;
    return `55${raw}`;
  }, [lead.whatsapp]);
  const whatsappUrl = `https://wa.me/${whatsappCleanNumber}`;
  const formattedDate = lead.created_at
    ? format(parseISO(lead.created_at), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", {
        locale: ptBR,
      })
    : null;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4 sm:p-6 xl:p-8">
      {/* Header do Lead */}
      <div className="flex flex-col justify-between gap-4 pb-2 sm:flex-row sm:items-center sm:pb-6">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex min-w-0 flex-col">
            <h2 className="text-3xl font-medium tracking-tight [overflow-wrap:anywhere] md:text-5xl">
              {lead.name}
            </h2>
            {formattedDate && (
              <p className="text-sm opacity-50">{formattedDate}</p>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            {lead.main_need && (
              <Badge className="capitalize" variant="secondary">
                Necessidade: {lead.main_need}
              </Badge>
            )}

            {lead.completed ? (
              <Badge
                className="bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                variant="secondary"
              >
                <CheckCircle2Icon className="size-3.5" /> Concluído
              </Badge>
            ) : (
              <Badge
                className="bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400"
                variant="secondary"
              >
                <ClockIcon className="size-3.5" /> Em andamento
              </Badge>
            )}
          </div>
        </div>

        {/* Botão para WhatsApp */}
        <a
          className={buttonVariants({
            className:
              "max-w-full gap-2 self-start border-0 bg-[#25D366] font-medium text-white hover:bg-[#20bd5a]",
          })}
          href={whatsappUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          <span className="min-w-0 truncate">{lead.whatsapp}</span>
          <PhoneIcon className="size-4" />
        </a>
      </div>

      {/* Lista de Perguntas e Respostas */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-foreground">
            Perguntas e Respostas ({parsedAnswers.length})
          </h3>
        </div>

        {parsedAnswers.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-secondary-foreground squircle">
            Nenhuma resposta gravada para este lead.
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            {parsedAnswers.map((item, idx) => (
              <div
                key={item.question}
                className="flex flex-col gap-2 text-lg md:text-2xl"
              >
                <div className="flex items-start gap-2">
                  <span className="min-w-5 shrink-0">{idx + 1}</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {item.question}
                  </span>
                </div>
                <div className="pl-7 font-semibold [overflow-wrap:anywhere] text-foreground">
                  {item.answer || (
                    <span className="font-normal text-secondary-foreground italic">
                      Sem resposta
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <AppBarSpacer />
    </div>
  );
}
