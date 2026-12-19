import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LlmError } from "./LlmProvider.js";

export interface LlmProviderConfig {
  type: "openai-compatible";
  baseUrl: string;
  apiKey: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

export interface LlmConfig {
  defaultProvider: string;
  providers: Record<string, LlmProviderConfig>;
}

export interface LoadLlmConfigOptions {
  configPath?: string;
  env?: NodeJS.ProcessEnv;
  agentRoot?: string;
}

export const LLM_CONFIG_ENV = "TASKPILOT_LLM_CONFIG";
export const LLM_CONFIG_FILE_NAME = "llm.json";
export const LLM_LOCAL_CONFIG_FILE_NAME = "llm.local.json";
export const LLM_API_KEY_PLACEHOLDER = "sk-REPLACE_WITH_YOUR_KEY";

/**
 * Resolves the `agent/` workspace root. Works from both `src/llm` (tsx/vitest)
 * and `dist/llm` (compiled output) because the directory depth is identical.
 */
export function getAgentRoot(): string {
  return fileURLToPath(new URL("../../../../", import.meta.url));
}

export function resolveLlmConfigPath(
  options: LoadLlmConfigOptions = {},
): string {
  const env = options.env ?? process.env;
  const explicit = options.configPath ?? env[LLM_CONFIG_ENV];
  if (explicit && explicit.trim() !== "") {
    if (!existsSync(explicit)) {
      throw new LlmError("CONFIG", `LLM config file not found: ${explicit}`);
    }
    return explicit;
  }

  const agentRoot = options.agentRoot ?? getAgentRoot();
  const candidates = [
    join(agentRoot, LLM_LOCAL_CONFIG_FILE_NAME),
    join(agentRoot, LLM_CONFIG_FILE_NAME),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  throw new LlmError(
    "CONFIG",
    `LLM config file not found. Looked for ${candidates.join(" and ")}. Copy llm.example.json to llm.local.json and fill in your API key, or set ${LLM_CONFIG_ENV}.`,
  );
}

export function loadLlmConfig(options: LoadLlmConfigOptions = {}): LlmConfig {
  const env = options.env ?? process.env;
  const configPath = resolveLlmConfigPath(options);

  let rawText: string;
  try {
    rawText = readFileSync(configPath, "utf8");
  } catch (cause) {
    throw new LlmError("CONFIG", `Failed to read LLM config: ${configPath}`, {
      cause,
    });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (cause) {
    throw new LlmError(
      "CONFIG",
      `LLM config is not valid JSON: ${configPath}`,
      { cause },
    );
  }

  return parseLlmConfig(parsed, { source: configPath, env });
}

export interface ParseLlmConfigOptions {
  source?: string;
  env?: NodeJS.ProcessEnv;
}

export function parseLlmConfig(
  raw: unknown,
  options: ParseLlmConfigOptions = {},
): LlmConfig {
  const env = options.env ?? process.env;
  const source = options.source ?? "LLM config";

  if (!isRecord(raw)) {
    throw new LlmError("CONFIG", `${source}: config must be a JSON object`);
  }

  const defaultProvider = raw.defaultProvider;
  if (typeof defaultProvider !== "string" || defaultProvider.trim() === "") {
    throw new LlmError(
      "CONFIG",
      `${source}: "defaultProvider" must be a non-empty string`,
    );
  }

  const rawProviders = raw.providers;
  if (!isRecord(rawProviders)) {
    throw new LlmError("CONFIG", `${source}: "providers" must be an object`);
  }

  const providers: Record<string, LlmProviderConfig> = {};
  for (const [name, value] of Object.entries(rawProviders)) {
    providers[name] = parseProviderConfig(name, value, source, env);
  }

  if (!(defaultProvider in providers)) {
    throw new LlmError(
      "CONFIG",
      `${source}: defaultProvider "${defaultProvider}" is not defined in providers (available: ${Object.keys(providers).join(", ") || "none"})`,
    );
  }

  return { defaultProvider, providers };
}

function parseProviderConfig(
  name: string,
  value: unknown,
  source: string,
  env: NodeJS.ProcessEnv,
): LlmProviderConfig {
  const prefix = `${source}: providers.${name}`;
  if (!isRecord(value)) {
    throw new LlmError("CONFIG", `${prefix} must be an object`);
  }

  const type = value.type ?? "openai-compatible";
  if (type !== "openai-compatible") {
    throw new LlmError(
      "CONFIG",
      `${prefix}.type "${String(type)}" is not supported (supported: openai-compatible)`,
    );
  }

  const baseUrl = requireNonEmptyString(value.baseUrl, `${prefix}.baseUrl`);
  const model = requireNonEmptyString(value.model, `${prefix}.model`);

  const envKey = `${toEnvKey(name)}_API_KEY`;
  const apiKey =
    optionalNonEmptyString(env[envKey]) ?? optionalNonEmptyString(value.apiKey);
  if (!apiKey) {
    throw new LlmError(
      "CONFIG",
      `${prefix}.apiKey is missing. Set it in the config file or via environment variable ${envKey}.`,
    );
  }
  if (apiKey === LLM_API_KEY_PLACEHOLDER) {
    throw new LlmError(
      "CONFIG",
      `${prefix}.apiKey still has the placeholder value. Replace it in the config file or set environment variable ${envKey}.`,
    );
  }

  const provider: LlmProviderConfig = {
    type: "openai-compatible",
    baseUrl,
    model,
    apiKey,
  };

  if (value.temperature !== undefined) {
    provider.temperature = requireNumber(value.temperature, {
      name: `${prefix}.temperature`,
      min: 0,
      max: 2,
    });
  }

  if (value.maxTokens !== undefined) {
    provider.maxTokens = requirePositiveInteger(
      value.maxTokens,
      `${prefix}.maxTokens`,
    );
  }

  if (value.timeoutMs !== undefined) {
    provider.timeoutMs = requirePositiveInteger(
      value.timeoutMs,
      `${prefix}.timeoutMs`,
    );
  }

  if (value.headers !== undefined) {
    if (!isRecord(value.headers)) {
      throw new LlmError(
        "CONFIG",
        `${prefix}.headers must be an object of string values`,
      );
    }
    const headers: Record<string, string> = {};
    for (const [headerName, headerValue] of Object.entries(value.headers)) {
      if (typeof headerValue !== "string") {
        throw new LlmError(
          "CONFIG",
          `${prefix}.headers.${headerName} must be a string`,
        );
      }
      headers[headerName] = headerValue;
    }
    provider.headers = headers;
  }

  return provider;
}

function toEnvKey(name: string): string {
  return name.replace(/[^a-zA-Z0-9]+/g, "_").toUpperCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalNonEmptyString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

function requireNonEmptyString(value: unknown, name: string): string {
  const result = optionalNonEmptyString(value);
  if (!result) {
    throw new LlmError("CONFIG", `${name} must be a non-empty string`);
  }
  return result;
}

function requireNumber(
  value: unknown,
  options: { name: string; min: number; max: number },
): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < options.min ||
    value > options.max
  ) {
    throw new LlmError(
      "CONFIG",
      `${options.name} must be a number between ${options.min} and ${options.max}`,
    );
  }
  return value;
}

function requirePositiveInteger(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new LlmError("CONFIG", `${name} must be a positive integer`);
  }
  return value;
}
