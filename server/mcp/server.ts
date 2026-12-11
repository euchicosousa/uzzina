import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "../../types/database.js";
import type { AuthenticatedAdmin } from "./auth.js";
import {
  VALID_CATEGORIES,
  VALID_PHASES,
  VALID_PRIORITIES,
  addActionComment,
  createAction,
  getActionDetail,
  getPartnerContext,
  listActions,
  listReferenceData,
  rescheduleActions,
  updateAction,
} from "./actions.js";

function jsonResult(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errorResult(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return {
    isError: true,
    content: [{ type: "text" as const, text: `Erro: ${message}` }],
  };
}

export function createUzzinaMcpServer(
  supabase: SupabaseClient<Database>,
  admin: AuthenticatedAdmin,
): McpServer {
  const server = new McpServer({
    name: "uzzina",
    version: "1.0.0",
  });

  // 1. list_reference_data
  server.registerTool(
    "list_reference_data",
    {
      title: "Listar dados de referência da UZZINA",
      description:
        "Lista parceiros ativos (slug, título, tópicos e horários padrão), pessoas ativas (user_id, nome), fases, categorias e prioridades válidas. Chame antes de criar ou filtrar ações quando precisar de slugs ou IDs.",
      inputSchema: {},
    },
    async () => {
      try {
        return jsonResult(await listReferenceData(supabase));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  // 2. list_partner_context
  server.registerTool(
    "list_partner_context",
    {
      title: "Ler contexto e direcionamento de um parceiro",
      description:
        "Retorna contexto da marca, tom de voz (voice), instruções de planejamento (planning_instructions), assinatura padrão de legenda (instagram_caption_tail), horários e tópicos de um parceiro pelo slug.",
      inputSchema: {
        partner_slug: z
          .string()
          .min(1)
          .describe("Slug do parceiro (ex.: 'cnvt')."),
      },
    },
    async ({ partner_slug }) => {
      try {
        return jsonResult(await getPartnerContext(supabase, partner_slug));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  // 3. list_actions
  server.registerTool(
    "list_actions",
    {
      title: "Consultar ações e agenda",
      description:
        "Busca ações da UZZINA por atalho de agenda (today, this_week, next_week, late no fuso -03:00) ou filtros combinados por parceiro, fase, categoria, responsável, período e título.",
      inputSchema: {
        preset: z
          .enum(["today", "this_week", "next_week", "late"])
          .optional()
          .describe(
            "Atalho de agenda: today, this_week, next_week ou late (atrasadas não concluídas).",
          ),
        partner_slug: z.string().optional().describe("Slug do parceiro."),
        phase: z.enum(VALID_PHASES).optional().describe("Filtrar por fase."),
        category: z
          .enum(VALID_CATEGORIES)
          .optional()
          .describe("Filtrar por categoria."),
        responsible_user_id: z
          .string()
          .optional()
          .describe("UUID do responsável."),
        date_from: z
          .string()
          .optional()
          .describe(
            "Data/hora inicial ISO 8601 (ex.: 2026-12-11T00:00:00-03:00).",
          ),
        date_to: z.string().optional().describe("Data/hora final ISO 8601."),
        query: z.string().optional().describe("Busca parcial no título."),
        include_archived: z
          .boolean()
          .optional()
          .describe("Incluir ações arquivadas (padrão false)."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(60)
          .optional()
          .describe("Máximo de itens (padrão 30, máx. 60)."),
      },
    },
    async (args) => {
      try {
        return jsonResult(await listActions(supabase, args));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  // 4. get_action
  server.registerTool(
    "get_action",
    {
      title: "Ler ação completa",
      description:
        "Lê todos os detalhes de uma ação por id: descrição/briefing (HTML), conteúdo do Instagram (content_description), legenda (instagram_caption), links extraídos, arquivos, observações (comentários) e contexto/tom de voz dos parceiros.",
      inputSchema: {
        id: z.string().min(1).describe("ID (UUID) da ação."),
      },
    },
    async ({ id }) => {
      try {
        return jsonResult(await getActionDetail(supabase, id));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  // 5. create_action
  server.registerTool(
    "create_action",
    {
      title: "Criar ação",
      description:
        "Cria uma nova ação na UZZINA. Use list_reference_data antes para obter slugs de parceiros, user_ids de responsáveis e topic_id válidos. description e content_description aceitam texto puro ou HTML limpo para o editor Tiptap; instagram_caption é texto puro.",
      inputSchema: {
        title: z.string().min(1).max(200).describe("Título da ação."),
        partners: z
          .array(z.string().min(1))
          .min(1)
          .describe("Lista de slugs dos parceiros."),
        date: z
          .string()
          .min(10)
          .describe("Data/hora ISO 8601 (ex.: 2026-12-15T14:00:00-03:00)."),
        category: z
          .enum(VALID_CATEGORIES)
          .optional()
          .describe("Categoria (padrão 'post')."),
        phase: z
          .enum(VALID_PHASES)
          .optional()
          .describe("Fase inicial (padrão 'do')."),
        priority: z
          .enum(VALID_PRIORITIES)
          .optional()
          .describe("Prioridade (padrão 'medium')."),
        responsibles: z
          .array(z.string().min(1))
          .optional()
          .describe("UUIDs dos responsáveis (padrão: admin atual)."),
        topic_id: z
          .string()
          .nullable()
          .optional()
          .describe("ID do tópico (deve pertencer a um dos parceiros)."),
        color: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional()
          .describe("Cor hexadecimal #rrggbb."),
        time: z
          .number()
          .int()
          .min(10)
          .max(480)
          .optional()
          .describe("Duração em minutos (padrão 30)."),
        description: z
          .string()
          .nullable()
          .optional()
          .describe("Descrição / briefing (HTML Tiptap ou texto puro)."),
        content_description: z
          .string()
          .nullable()
          .optional()
          .describe(
            "Conteúdo / roteiro do Instagram (aba Instagram → Conteúdo, HTML Tiptap ou texto puro).",
          ),
        instagram_caption: z
          .string()
          .nullable()
          .optional()
          .describe("Legenda do Instagram (texto puro)."),
      },
    },
    async (args) => {
      try {
        return jsonResult(await createAction(supabase, admin, args));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  // 6. update_action
  server.registerTool(
    "update_action",
    {
      title: "Editar ação",
      description:
        "Atualiza campos de uma ação existente por id: título, data, fase, parceiros, responsáveis, tópico, cor, categoria, arquivamento, description (briefing), content_description (aba Instagram → Conteúdo) e instagram_caption (legenda). Passe expected_updated_at quando acabou de ler a ação com get_action.",
      inputSchema: {
        id: z.string().min(1).describe("ID (UUID) da ação."),
        expected_updated_at: z
          .string()
          .optional()
          .describe("updated_at lido anteriormente para evitar conflito."),
        title: z.string().min(1).max(200).optional(),
        partners: z.array(z.string().min(1)).min(1).optional(),
        date: z
          .string()
          .min(10)
          .optional()
          .describe("Nova data/hora ISO 8601."),
        category: z.enum(VALID_CATEGORIES).optional(),
        phase: z.enum(VALID_PHASES).optional(),
        priority: z.enum(VALID_PRIORITIES).optional(),
        responsibles: z.array(z.string().min(1)).optional(),
        topic_id: z.string().nullable().optional(),
        color: z
          .string()
          .regex(/^#[0-9a-fA-F]{6}$/)
          .optional(),
        time: z.number().int().min(10).max(480).optional(),
        archived: z
          .boolean()
          .optional()
          .describe("true para arquivar, false para restaurar."),
        description: z
          .string()
          .nullable()
          .optional()
          .describe("Briefing / descrição (HTML Tiptap ou texto puro)."),
        content_description: z
          .string()
          .nullable()
          .optional()
          .describe(
            "Conteúdo / roteiro do Instagram (HTML Tiptap ou texto puro).",
          ),
        instagram_caption: z
          .string()
          .nullable()
          .optional()
          .describe("Legenda do Instagram (texto puro)."),
      },
    },
    async (args) => {
      try {
        return jsonResult(await updateAction(supabase, args));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  // 7. reschedule_actions
  server.registerTool(
    "reschedule_actions",
    {
      title: "Remanejar ações em lote",
      description:
        "Reagenda várias ações de uma única vez (nova data ISO 8601 e opcionalmente nova fase).",
      inputSchema: {
        items: z
          .array(
            z.object({
              id: z.string().min(1).describe("ID (UUID) da ação."),
              date: z
                .string()
                .min(10)
                .describe(
                  "Nova data/hora ISO 8601 (ex.: 2026-12-16T10:00:00-03:00).",
                ),
              phase: z
                .enum(VALID_PHASES)
                .optional()
                .describe("Nova fase opcional."),
            }),
          )
          .min(1)
          .max(30)
          .describe("Lista de ações para remanejar (máx. 30 por chamada)."),
      },
    },
    async ({ items }) => {
      try {
        return jsonResult(await rescheduleActions(supabase, items));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  // 8. complete_action
  server.registerTool(
    "complete_action",
    {
      title: "Concluir ou marcar ação como feita",
      description:
        "Atualiza o estado final de uma ação respeitando a distinção da UZZINA: 'done' = Feito (pronto pela equipe) e 'finished' = Concluído (publicado/entregue).",
      inputSchema: {
        id: z.string().min(1).describe("ID (UUID) da ação."),
        status: z
          .enum(["done", "finished"])
          .default("finished")
          .describe("'done' (Feito) ou 'finished' (Concluído)."),
      },
    },
    async ({ id, status }) => {
      try {
        return jsonResult(await updateAction(supabase, { id, phase: status }));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  // 9. add_action_comment
  server.registerTool(
    "add_action_comment",
    {
      title: "Adicionar observação na ação",
      description:
        "Registra uma observação (por padrão nota interna) na ação. Útil para documentar conteúdo gerado, links usados ou motivo de remanejamento.",
      inputSchema: {
        action_id: z.string().min(1).describe("ID (UUID) da ação."),
        content: z.string().min(1).max(4000).describe("Texto da observação."),
        is_internal: z
          .boolean()
          .optional()
          .describe("Nota interna (padrão true)."),
      },
    },
    async (args) => {
      try {
        return jsonResult(await addActionComment(supabase, admin, args));
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  return server;
}
