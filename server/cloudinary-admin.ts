import type {
  CloudinaryAssetOrigin,
  CloudinaryAssetReference,
  CloudinaryAuditAsset,
  CloudinaryAuditResponse,
  CloudinaryResourceType,
} from "../app/lib/cloudinary-audit-contract.js";

type CloudinaryFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

const RESOURCE_TYPES: CloudinaryResourceType[] = ["image", "video", "raw"];
const MAX_RESULTS_PER_PAGE = 500;
const MAX_PAGES_PER_TYPE = 40;
export const RECENT_UPLOAD_GRACE_HOURS = 24;

export interface CloudinaryAdminConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface CloudinaryRawResource {
  public_id: string;
  resource_type: CloudinaryResourceType;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
  created_at: string;
  secure_url: string;
  asset_folder?: string;
  asset_id?: string;
}

export class CloudinaryAdminError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "CloudinaryAdminError";
    this.status = status;
    this.code = code;
  }
}

export function getCloudinaryAdminConfig(): CloudinaryAdminConfig | null {
  const cloudName = (
    process.env.CLOUDINARY_CLOUD_NAME ||
    process.env.VITE_CLOUDINARY_CLOUD_NAME ||
    ""
  ).trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || "").trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || "").trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export function buildCloudinaryAssetKey(
  cloudName: string,
  resourceType: CloudinaryResourceType,
  publicId: string,
): string {
  return `${cloudName.toLowerCase()}/${resourceType}/${publicId}`;
}

function buildThumbnailUrl(
  cloudName: string,
  resourceType: CloudinaryResourceType,
  publicId: string,
  secureUrl: string,
): string | null {
  if (resourceType === "raw") return null;
  if (resourceType === "image") {
    return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/image/upload/c_fill,w_160,h_160,q_auto,f_auto/${publicId}`;
  }
  if (resourceType === "video") {
    return `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/video/upload/so_0,c_fill,w_160,h_160,q_auto,f_jpg/${publicId}.jpg`;
  }
  return secureUrl || null;
}

function extractFolder(publicId: string, assetFolder?: string): string {
  const trimmedFolder = assetFolder?.trim();
  if (trimmedFolder) {
    return trimmedFolder;
  }
  const slashIndex = publicId.lastIndexOf("/");
  return slashIndex > 0 ? publicId.slice(0, slashIndex) : "(raiz)";
}

export function classifyOrigin(
  publicId: string,
  assetFolder: string | undefined,
  knownPartnerSlugs: ReadonlySet<string>,
): CloudinaryAssetOrigin {
  const candidates = [publicId, assetFolder ?? ""].filter(Boolean);
  for (const path of candidates) {
    if (path === "uzzina" || path.startsWith("uzzina/")) {
      return "uzzina_folder";
    }
  }
  for (const path of candidates) {
    const firstSegment = path.split("/")[0]?.trim();
    if (firstSegment && knownPartnerSlugs.has(firstSegment)) {
      return "partner_legacy_folder";
    }
  }
  if (
    candidates.some((path) =>
      ["executetecnologia", "anaarcanjoodontologia"].includes(
        path.split("/")[0],
      ),
    )
  ) {
    return "former_client_folder";
  }
  return "unknown_external";
}

function parseRawResource(
  entry: unknown,
  fallbackType: CloudinaryResourceType,
): CloudinaryRawResource | null {
  if (typeof entry !== "object" || entry === null) return null;
  const item = entry as Record<string, unknown>;
  if (typeof item.public_id !== "string" || !item.public_id) return null;

  const resourceType: CloudinaryResourceType =
    item.resource_type === "image" ||
    item.resource_type === "video" ||
    item.resource_type === "raw"
      ? item.resource_type
      : fallbackType;

  return {
    public_id: item.public_id,
    asset_id: typeof item.asset_id === "string" ? item.asset_id : undefined,
    resource_type: resourceType,
    format: typeof item.format === "string" ? item.format : "",
    bytes:
      typeof item.bytes === "number" && Number.isFinite(item.bytes)
        ? item.bytes
        : 0,
    width:
      typeof item.width === "number" && Number.isFinite(item.width)
        ? item.width
        : null,
    height:
      typeof item.height === "number" && Number.isFinite(item.height)
        ? item.height
        : null,
    created_at: typeof item.created_at === "string" ? item.created_at : "",
    secure_url:
      typeof item.secure_url === "string"
        ? item.secure_url
        : typeof item.url === "string"
          ? item.url
          : "",
    asset_folder:
      typeof item.asset_folder === "string"
        ? item.asset_folder
        : typeof item.folder === "string"
          ? item.folder
          : undefined,
  };
}

export async function listCloudinaryResources(
  config: CloudinaryAdminConfig,
  fetchImpl: CloudinaryFetch = globalThis.fetch,
): Promise<{
  resources: CloudinaryRawResource[];
  backupResources: CloudinaryRawResource[];
  pagesScanned: number;
  truncated: boolean;
}> {
  const authHeader = `Basic ${Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString("base64")}`;
  const resources: CloudinaryRawResource[] = [];
  const backupResources: CloudinaryRawResource[] = [];
  let pagesScanned = 0;
  let truncated = false;

  for (const resourceType of RESOURCE_TYPES) {
    let nextCursor: string | undefined;
    for (let page = 0; page < MAX_PAGES_PER_TYPE; page += 1) {
      const url = new URL(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/resources/${resourceType}/upload`,
      );
      url.searchParams.set("max_results", String(MAX_RESULTS_PER_PAGE));
      if (nextCursor) {
        url.searchParams.set("next_cursor", nextCursor);
      }

      const response = await fetchImpl(url.toString(), {
        headers: { Authorization: authHeader, "Cache-Control": "no-cache" },
        cache: "no-store",
      });
      pagesScanned += 1;

      if (response.status === 401 || response.status === 403) {
        throw new CloudinaryAdminError(
          "Credenciais da Admin API do Cloudinary inválidas ou sem permissão.",
          502,
          "CLOUDINARY_AUTH_FAILED",
        );
      }
      if (response.status === 420 || response.status === 429) {
        throw new CloudinaryAdminError(
          "Limite de consultas do Cloudinary atingido. Tente novamente em alguns minutos.",
          429,
          "CLOUDINARY_RATE_LIMITED",
        );
      }
      if (!response.ok) {
        throw new CloudinaryAdminError(
          `Falha ao consultar o catálogo do Cloudinary (HTTP ${response.status}).`,
          502,
          "CLOUDINARY_UPSTREAM_ERROR",
        );
      }

      const payload = (await response.json()) as {
        resources?: unknown[];
        next_cursor?: string;
      };

      for (const entry of payload.resources ?? []) {
        const parsed = parseRawResource(entry, resourceType);
        if (!parsed) continue;
        if (
          entry &&
          typeof entry === "object" &&
          "placeholder" in entry &&
          entry.placeholder === true
        )
          backupResources.push(parsed);
        else resources.push(parsed);
      }

      nextCursor =
        typeof payload.next_cursor === "string" && payload.next_cursor
          ? payload.next_cursor
          : undefined;
      if (!nextCursor) break;
      if (page === MAX_PAGES_PER_TYPE - 1) {
        truncated = true;
      }
    }
  }

  return { resources, backupResources, pagesScanned, truncated };
}

const MAX_ASSET_REFERENCES_PER_ITEM = 20;

export function isUnlinkableActionReferenceSource(
  source: CloudinaryAssetReference["source"],
): boolean {
  return source === "action_work_files" || source === "action_content_files";
}

export function canAssetUnlinkFromActions(
  references: readonly CloudinaryAssetReference[],
): boolean {
  return (
    references.length > 0 &&
    references.every((ref) => isUnlinkableActionReferenceSource(ref.source))
  );
}

export function buildCloudinaryAuditReport({
  cloudName,
  resources,
  referencedKeys,
  referencesByKey,
  knownPartnerSlugs,
  pagesScanned,
  truncated,
  databaseSourcesChecked,
  nowMs = Date.now(),
  recentGraceHours = RECENT_UPLOAD_GRACE_HOURS,
}: {
  cloudName: string;
  resources: readonly CloudinaryRawResource[];
  referencedKeys: ReadonlySet<string>;
  referencesByKey?: ReadonlyMap<string, readonly CloudinaryAssetReference[]>;
  knownPartnerSlugs: ReadonlySet<string>;
  pagesScanned: number;
  truncated: boolean;
  databaseSourcesChecked: string[];
  nowMs?: number;
  recentGraceHours?: number;
}): CloudinaryAuditResponse {
  const seenKeys = new Set<string>();
  const inUseAssets: CloudinaryAuditAsset[] = [];
  const orphanCandidates: CloudinaryAuditAsset[] = [];
  const protectedRecent: CloudinaryAuditAsset[] = [];
  const protectedUnknown: CloudinaryAuditAsset[] = [];

  let totalCatalogCount = 0;
  let totalCatalogBytes = 0;
  let inUseCount = 0;
  let inUseBytes = 0;
  let recoverableBytes = 0;
  let protectedRecentBytes = 0;
  let protectedUnknownBytes = 0;

  const recentThresholdMs = recentGraceHours * 3600_000;

  for (const resource of resources) {
    const assetKey = buildCloudinaryAssetKey(
      cloudName,
      resource.resource_type,
      resource.public_id,
    );
    if (seenKeys.has(assetKey)) continue;
    seenKeys.add(assetKey);

    totalCatalogCount += 1;
    totalCatalogBytes += resource.bytes;

    const origin = classifyOrigin(
      resource.public_id,
      resource.asset_folder,
      knownPartnerSlugs,
    );
    const folder = extractFolder(resource.public_id, resource.asset_folder);
    const previewUrl = buildThumbnailUrl(
      cloudName,
      resource.resource_type,
      resource.public_id,
      resource.secure_url,
    );

    const baseAsset = {
      assetKey,
      providerAssetId: resource.asset_id,
      publicId: resource.public_id,
      resourceType: resource.resource_type,
      format: resource.format,
      bytes: resource.bytes,
      width: resource.width,
      height: resource.height,
      createdAt: resource.created_at,
      secureUrl: resource.secure_url,
      previewUrl,
      folder,
      origin,
    };

    if (referencedKeys.has(assetKey)) {
      inUseCount += 1;
      inUseBytes += resource.bytes;
      const rawReferences = referencesByKey?.get(assetKey) ?? [];
      inUseAssets.push({
        ...baseAsset,
        status: "in_use",
        references: rawReferences.slice(0, MAX_ASSET_REFERENCES_PER_ITEM),
        usageSources: [...new Set(rawReferences.map(({ source }) => source))],
        canUnlinkFromActions: canAssetUnlinkFromActions(rawReferences),
      });
      continue;
    }

    const createdMs = Date.parse(resource.created_at);
    const isRecent =
      Number.isNaN(createdMs) || nowMs - createdMs < recentThresholdMs;

    if (origin === "unknown_external") {
      protectedUnknownBytes += resource.bytes;
      protectedUnknown.push({
        ...baseAsset,
        status: "protected_unknown_origin",
      });
      continue;
    }

    if (isRecent) {
      protectedRecentBytes += resource.bytes;
      protectedRecent.push({
        ...baseAsset,
        status: "protected_recent",
      });
      continue;
    }

    recoverableBytes += resource.bytes;
    orphanCandidates.push({
      ...baseAsset,
      status: "orphan_candidate",
    });
  }

  const bySizeDesc = (a: CloudinaryAuditAsset, b: CloudinaryAuditAsset) =>
    b.bytes - a.bytes || b.createdAt.localeCompare(a.createdAt);

  inUseAssets.sort(bySizeDesc);
  orphanCandidates.sort(bySizeDesc);
  protectedRecent.sort(bySizeDesc);
  protectedUnknown.sort(bySizeDesc);

  return {
    coverage: {
      cloudName,
      scannedAt: new Date(nowMs).toISOString(),
      resourceTypes: [...RESOURCE_TYPES],
      pagesScanned,
      truncated,
      recentGraceHours,
      databaseSourcesChecked,
      referencedAssetsCount: referencedKeys.size,
    },
    summary: {
      totalCatalogCount,
      totalCatalogBytes,
      inUseCount,
      inUseBytes,
      orphanCandidatesCount: orphanCandidates.length,
      recoverableBytes,
      protectedRecentCount: protectedRecent.length,
      protectedRecentBytes,
      protectedUnknownCount: protectedUnknown.length,
      protectedUnknownBytes,
    },
    inUseAssets,
    orphanCandidates,
    protectedRecent,
    protectedUnknown,
  };
}

const DELETE_CHUNK_SIZE = 50;

async function verifyCloudinaryDeletion(
  url: URL,
  authorization: string,
  ids: readonly string[],
  fetchImpl: CloudinaryFetch,
): Promise<Set<string>> {
  const options = {
    cache: "no-store" as const,
    signal: AbortSignal.timeout(10_000),
    headers: { Authorization: authorization, "Cache-Control": "no-cache" },
  };
  const stillPresent = new Set<string>();
  const batchIds = ids.filter((id) => !id.includes("+"));
  if (batchIds.length) {
    const lookup = new URL(url.origin + url.pathname);
    lookup.searchParams.set("max_results", String(batchIds.length));
    for (const id of batchIds) lookup.searchParams.append("public_ids[]", id);
    const response = await fetchImpl(lookup.toString(), options);
    if (!response.ok) throw new Error("CLOUDINARY_VERIFY_FAILED");
    const payload: unknown = await response.json();
    if (
      !payload ||
      typeof payload !== "object" ||
      !("resources" in payload) ||
      !Array.isArray(payload.resources) ||
      ("next_cursor" in payload && payload.next_cursor)
    )
      throw new Error("CLOUDINARY_VERIFY_FAILED");
    for (const resource of payload.resources) {
      if (
        !resource ||
        typeof resource !== "object" ||
        typeof resource.public_id !== "string" ||
        !batchIds.includes(resource.public_id)
      )
        throw new Error("CLOUDINARY_VERIFY_FAILED");
      if (resource.placeholder !== true) stillPresent.add(resource.public_id);
    }
  }
  // Cloudinary's bulk lookup does not support public IDs with a plus sign.
  const specialIds = ids.filter((id) => id.includes("+"));
  for (let i = 0; i < specialIds.length; i += 5) {
    await Promise.all(
      specialIds.slice(i, i + 5).map(async (id) => {
        const response = await fetchImpl(
          url.origin + url.pathname + "/" + encodeURIComponent(id),
          options,
        );
        if (response.status === 404) return;
        if (!response.ok) throw new Error("CLOUDINARY_VERIFY_FAILED");
        const resource: unknown = await response.json();
        if (
          !resource ||
          typeof resource !== "object" ||
          !("public_id" in resource) ||
          resource.public_id !== id
        )
          throw new Error("CLOUDINARY_VERIFY_FAILED");
        if (!("placeholder" in resource) || resource.placeholder !== true) {
          stillPresent.add(id);
        }
      }),
    );
  }
  return stillPresent;
}

export async function deleteCloudinaryResourcesByType(
  config: CloudinaryAdminConfig,
  resourceType: CloudinaryResourceType,
  publicIds: readonly string[],
  fetchImpl: CloudinaryFetch = globalThis.fetch,
  assetIds?: ReadonlyMap<string, string>,
): Promise<{
  deletedIds: string[];
  notFoundIds: string[];
  failed: Array<{ publicId: string; message: string }>;
}> {
  const authHeader = `Basic ${Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString("base64")}`;
  const deletedIds: string[] = [];
  const notFoundIds: string[] = [];
  const failed: Array<{ publicId: string; message: string }> = [];

  for (let index = 0; index < publicIds.length; index += DELETE_CHUNK_SIZE) {
    const chunk = publicIds.slice(index, index + DELETE_CHUNK_SIZE);
    const url = new URL(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/resources/${resourceType}/upload`,
    );
    const deleteUrl = new URL(url);
    if (assetIds)
      deleteUrl.pathname = deleteUrl.pathname.replace(/\/[^/]+\/upload$/, "");
    if (assetIds && chunk.some((id) => !assetIds.get(id))) {
      for (const publicId of chunk)
        failed.push({
          publicId,
          message: "O arquivo não tem identificador confirmado.",
        });
      continue;
    }
    const idFor = (publicId: string) => assetIds?.get(publicId) ?? publicId;
    const parameter = assetIds ? "asset_ids[]" : "public_ids[]";
    for (const publicId of chunk) {
      deleteUrl.searchParams.append(parameter, idFor(publicId));
    }

    let response: Response;
    try {
      response = await fetchImpl(deleteUrl.toString(), {
        method: "DELETE",
        signal: AbortSignal.timeout(12_000),
        headers: { Authorization: authHeader },
      });
    } catch {
      for (const publicId of chunk) {
        failed.push({
          publicId,
          message: "Falha de conexão ao tentar excluir no Cloudinary.",
        });
      }
      continue;
    }

    if (!response.ok) {
      const message =
        response.status === 401 || response.status === 403
          ? "Sem permissão para excluir arquivos no Cloudinary."
          : response.status === 420 || response.status === 429
            ? "Limite de solicitações do Cloudinary atingido."
            : `Erro ao excluir no Cloudinary (HTTP ${response.status}).`;
      for (const publicId of chunk) {
        failed.push({ publicId, message });
      }
      continue;
    }

    const payload = (await response.json().catch(() => ({}))) as {
      deleted?: Record<string, string>;
    };
    const statusMap = payload.deleted ?? {};
    const statusFor = (id: string) => statusMap[idFor(id)] ?? statusMap[id];
    const acknowledged = chunk.filter((id) => statusFor(id) === "deleted");
    let stillPresent: Set<string> | null = null;
    if (acknowledged.length > 0) {
      try {
        stillPresent = await verifyCloudinaryDeletion(
          url,
          authHeader,
          acknowledged,
          fetchImpl,
        );
      } catch {
        // A delete acknowledgement alone does not establish catalog absence.
      }
    }

    for (const publicId of chunk) {
      const status = statusFor(publicId);
      if (status === "deleted") {
        if (stillPresent && !stillPresent.has(publicId)) {
          deletedIds.push(publicId);
        } else {
          failed.push({
            publicId,
            message: stillPresent
              ? "O Cloudinary informou a exclusão, mas o arquivo ainda aparece na consulta."
              : "O Cloudinary informou a exclusão, mas não foi possível verificá-la.",
          });
        }
      } else if (status === "not_found") {
        notFoundIds.push(publicId);
      } else {
        failed.push({
          publicId,
          message: `Resposta inesperada do Cloudinary (${status || "desconhecido"}).`,
        });
      }
    }
  }

  return { deletedIds, notFoundIds, failed };
}

const ASSET_LOOKUP_BATCH = 10;

function cloudinaryResourcesUrl(config: CloudinaryAdminConfig) {
  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/resources`;
}

function cloudinaryReadOptions(config: CloudinaryAdminConfig): RequestInit {
  return {
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString("base64")}`,
      "Cache-Control": "no-cache",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  };
}

async function readExactResourceRows(
  config: CloudinaryAdminConfig,
  url: URL,
  ids: readonly string[],
  fetchImpl: CloudinaryFetch,
  matches?: (row: Record<string, unknown>) => boolean,
) {
  const response = await fetchImpl(
    url.toString(),
    cloudinaryReadOptions(config),
  );
  if (response.status === 420 || response.status === 429)
    throw new CloudinaryAdminError(
      "Limite de consultas do Cloudinary atingido. Tente novamente após a renovação.",
      429,
      "CLOUDINARY_RATE_LIMITED",
    );
  if (!response.ok) {
    const problem: unknown = await response.json().catch(() => null);
    const missingIds =
      url.pathname.endsWith("/by_asset_ids") &&
      response.status === 400 &&
      problem &&
      typeof problem === "object" &&
      "error" in problem &&
      problem.error &&
      typeof problem.error === "object" &&
      "message" in problem.error &&
      problem.error.message === "Illegal ids given";
    throw new CloudinaryAdminError(
      "Não foi possível conferir os arquivos do lote no Cloudinary.",
      502,
      missingIds ? "CLOUDINARY_IDS_MISSING" : "CLOUDINARY_UPSTREAM_ERROR",
    );
  }
  const payload: unknown = await response.json();
  if (
    !payload ||
    typeof payload !== "object" ||
    !("resources" in payload) ||
    !Array.isArray(payload.resources) ||
    ("next_cursor" in payload && payload.next_cursor)
  )
    throw new Error("O Cloudinary não devolveu uma lista completa do lote.");
  const rows = new Map<string, Record<string, unknown>>();
  for (const entry of payload.resources as unknown[]) {
    if (
      !entry ||
      typeof entry !== "object" ||
      !("asset_id" in entry) ||
      typeof entry.asset_id !== "string" ||
      !(matches
        ? matches(entry as Record<string, unknown>)
        : ids.includes(entry.asset_id)) ||
      rows.has(entry.asset_id)
    )
      throw new Error("A resposta do Cloudinary não corresponde ao lote.");
    rows.set(entry.asset_id, entry as Record<string, unknown>);
  }
  if ("total_count" in payload && payload.total_count !== rows.size)
    throw new Error("O Cloudinary não devolveu todos os resultados do lote.");
  return rows;
}

async function readResourcesByAssetIds(
  config: CloudinaryAdminConfig,
  assetIds: readonly string[],
  fetchImpl: CloudinaryFetch,
) {
  const ids = [...new Set(assetIds)];
  const rows = new Map<string, Record<string, unknown>>();
  async function read(batch: readonly string[]) {
    const url = new URL(`${cloudinaryResourcesUrl(config)}/by_asset_ids`);
    for (const id of batch) url.searchParams.append("asset_ids[]", id);
    try {
      for (const [id, row] of await readExactResourceRows(
        config,
        url,
        batch,
        fetchImpl,
      ))
        rows.set(id, row);
    } catch (error) {
      if (
        !(error instanceof CloudinaryAdminError) ||
        error.code !== "CLOUDINARY_IDS_MISSING"
      )
        throw error;
      if (batch.length === 1) return;
      const middle = Math.floor(batch.length / 2);
      await read(batch.slice(0, middle));
      await read(batch.slice(middle));
    }
  }
  for (let i = 0; i < ids.length; i += ASSET_LOOKUP_BATCH)
    await read(ids.slice(i, i + ASSET_LOOKUP_BATCH));
  return rows;
}

export async function readCloudinarySelection(
  config: CloudinaryAdminConfig,
  assetIds: readonly string[],
  fetchImpl: CloudinaryFetch = globalThis.fetch,
) {
  const rows = await readResourcesByAssetIds(config, assetIds, fetchImpl);
  const resources: CloudinaryRawResource[] = [];
  const backupResources: CloudinaryRawResource[] = [];
  for (const row of rows.values()) {
    if (
      row.type !== "upload" ||
      (row.resource_type !== "image" &&
        row.resource_type !== "video" &&
        row.resource_type !== "raw")
    )
      continue;
    const parsed = parseRawResource(row, row.resource_type);
    if (!parsed) continue;
    if (row.placeholder === true) backupResources.push(parsed);
    else resources.push(parsed);
  }
  return { resources, backupResources, truncated: false };
}

export async function verifyCloudinaryBackupsBatch(
  config: CloudinaryAdminConfig,
  assets: readonly CloudinaryRawResource[],
  fetchImpl: CloudinaryFetch = globalThis.fetch,
  {
    liveAssetIds = new Set<string>(),
    requireIndexedAssetIds = new Set<string>(),
  }: {
    liveAssetIds?: ReadonlySet<string>;
    requireIndexedAssetIds?: ReadonlySet<string>;
  } = {},
): Promise<Set<string>> {
  if (assets.length === 0) return new Set();
  // Fixed-folder Cloudinary environments cannot search by asset ID.
  // Search exact public IDs and compare immutable IDs in the response.
  const key = (publicId: string, type: string) => `${type}/${publicId}`;
  const keys = new Set(
    assets.map(({ public_id, resource_type }) => key(public_id, resource_type)),
  );
  const clauses = assets.map(
    ({ public_id, resource_type }) =>
      `(public_id=${JSON.stringify(public_id)} AND resource_type=${resource_type})`,
  );
  const url = new URL(`${cloudinaryResourcesUrl(config)}/search`);
  url.searchParams.set(
    "expression",
    `(status=active OR status=deleted) AND type=upload AND (${clauses.join(" OR ")})`,
  );
  url.searchParams.set("max_results", "500");
  const indexed = await readExactResourceRows(
    config,
    url,
    [],
    fetchImpl,
    (row) =>
      typeof row.public_id === "string" &&
      typeof row.resource_type === "string" &&
      keys.has(key(row.public_id, row.resource_type)),
  );
  const occupied = new Set(
    [...indexed.values()].map((row) =>
      key(String(row.public_id), String(row.resource_type)),
    ),
  );
  return new Set(
    assets.flatMap((asset) => {
      if (!asset.asset_id) return [];
      const row = indexed.get(asset.asset_id);
      const cleared = row
        ? row.public_id === asset.public_id &&
          row.resource_type === asset.resource_type &&
          row.status ===
            (liveAssetIds.has(asset.asset_id) ? "active" : "deleted") &&
          row.backup_bytes === 0
        : !liveAssetIds.has(asset.asset_id) &&
          !requireIndexedAssetIds.has(asset.asset_id) &&
          !occupied.has(key(asset.public_id, asset.resource_type));
      return cleared ? [asset.asset_id] : [];
    }),
  );
}

// A versions lookup costs 11 Admin API units. Leave room for its deletion,
// the batch verification, and the eight pages in the last production audit.
export function createCloudinaryCleanupBudget() {
  const versionLookupAndDelete = 11 + 1;
  const auditAndVerification = 8 + 1;
  let remaining: number | undefined;
  const fetchWithBudget: CloudinaryFetch = async (input, init) => {
    const rawUrl =
      typeof input === "string"
        ? input
        : "url" in input
          ? input.url
          : input.href;
    const url = new URL(rawUrl);
    const versions = url.searchParams.get("versions") === "true";
    // Reserve both the lookup and its possible DELETE before starting a file.
    if (
      remaining === 0 ||
      (versions &&
        (remaining ?? 0) < versionLookupAndDelete + auditAndVerification)
    ) {
      throw new CloudinaryAdminError(
        "Limpeza pausada para preservar a cota do Cloudinary.",
        429,
        "CLOUDINARY_RATE_LIMITED",
      );
    }
    if (remaining !== undefined && init?.method !== "DELETE") {
      remaining = Math.max(
        0,
        remaining - (versions ? versionLookupAndDelete : 1),
      );
    }
    const response = await fetch(input, init);
    const available = response.headers.get("x-featureratelimit-remaining");
    if (response.status === 420 || response.status === 429) {
      remaining = 0;
      throw new CloudinaryAdminError(
        "Cota do Cloudinary atingida.",
        429,
        "CLOUDINARY_RATE_LIMITED",
      );
    }
    if (available !== null && /^\d+$/.test(available)) {
      remaining = Math.min(remaining ?? Infinity, Number(available));
    }
    return response;
  };
  return {
    fetch: fetchWithBudget,
    canFinishOriginals(backupCount: number, catalogCalls: number) {
      return (
        remaining !== undefined &&
        remaining >=
          backupCount * versionLookupAndDelete +
            catalogCalls +
            1 +
            auditAndVerification
      );
    },
  };
}

async function readCloudinaryBackupVersionIds(
  config: CloudinaryAdminConfig,
  assetId: string,
  originalIsLive: boolean,
  fetchImpl: CloudinaryFetch = globalThis.fetch,
): Promise<string[]> {
  const url = new URL(
    `${cloudinaryResourcesUrl(config)}/${encodeURIComponent(assetId)}`,
  );
  url.searchParams.set("versions", "true");
  const response = await fetchImpl(
    url.toString(),
    cloudinaryReadOptions(config),
  );
  if (response.status === 404 && !originalIsLive) return [];
  if (response.status === 420 || response.status === 429)
    throw new CloudinaryAdminError(
      "A cota do Cloudinary impediu a conferência do backup.",
      429,
      "CLOUDINARY_RATE_LIMITED",
    );
  if (!response.ok)
    throw new Error("Não foi possível consultar as versões do backup.");
  const payload = (await response.json()) as {
    placeholder?: unknown;
    asset_id?: unknown;
    backup?: unknown;
    versions?: unknown;
  };
  if (
    (payload.placeholder === true) === originalIsLive ||
    payload.asset_id !== assetId
  )
    throw new Error(
      "O identificador ou o estado do original mudou. O backup foi preservado.",
    );
  if (payload.backup === false && payload.versions === undefined) return [];
  if (!Array.isArray(payload.versions))
    throw new Error("O Cloudinary não retornou a lista de versões do backup.");
  return payload.versions.map((version: unknown) => {
    if (
      !version ||
      typeof version !== "object" ||
      !("version_id" in version) ||
      typeof version.version_id !== "string" ||
      !version.version_id
    )
      throw new Error("Uma versão de backup não pôde ser identificada.");
    return version.version_id;
  });
}

// Submit backup removal for the exact asset. Positive removals are verified separately.
export async function requestCloudinaryBackupRemoval(
  config: CloudinaryAdminConfig,
  resource: CloudinaryRawResource,
  fetchImpl: CloudinaryFetch = globalThis.fetch,
  originalIsLive = false,
): Promise<"absent" | "confirmed" | "submitted"> {
  if (!resource.asset_id)
    throw new Error("Não foi possível identificar o backup.");
  const versions = await readCloudinaryBackupVersionIds(
    config,
    resource.asset_id,
    originalIsLive,
    fetchImpl,
  );
  if (versions.length === 0) return "absent";
  const url = new URL(
    `${cloudinaryResourcesUrl(config)}/backup/${encodeURIComponent(resource.asset_id)}`,
  );
  for (const version of versions)
    url.searchParams.append("version_ids[]", version);
  const response = await fetchImpl(url.toString(), {
    ...cloudinaryReadOptions(config),
    method: "DELETE",
  });
  if (!response.ok)
    throw new Error("O Cloudinary não confirmou a exclusão do backup.");
  const receipt: unknown = await response.json().catch(() => null);
  if (
    response.status === 200 &&
    receipt &&
    typeof receipt === "object" &&
    "deleted" in receipt &&
    Array.isArray(receipt.deleted)
  ) {
    const deleted = new Set<unknown>(receipt.deleted);
    if (versions.every((version) => deleted.has(version))) return "confirmed";
  }
  return "submitted";
}
