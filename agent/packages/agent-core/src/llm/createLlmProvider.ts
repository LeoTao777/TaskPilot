import {
  type LlmConfig,
  type LoadLlmConfigOptions,
  loadLlmConfig,
  resolveLlmConfigPath,
} from "./LlmConfig.js";
import { LlmError, type LlmProvider } from "./LlmProvider.js";
import { OpenAiCompatibleProvider } from "./OpenAiCompatibleProvider.js";

export interface CreateLlmProviderOptions {
  providerName?: string;
  fetchImpl?: typeof fetch;
}

export function createLlmProvider(
  config: LlmConfig,
  options: CreateLlmProviderOptions = {},
): LlmProvider {
  const providerName = options.providerName ?? config.defaultProvider;
  const providerConfig = config.providers[providerName];

  if (!providerConfig) {
    throw new LlmError(
      "CONFIG",
      `Unknown LLM provider "${providerName}" (available: ${Object.keys(config.providers).join(", ") || "none"})`,
    );
  }

  switch (providerConfig.type) {
    case "openai-compatible":
      return new OpenAiCompatibleProvider({
        name: providerName,
        baseUrl: providerConfig.baseUrl,
        apiKey: providerConfig.apiKey,
        model: providerConfig.model,
        temperature: providerConfig.temperature,
        maxTokens: providerConfig.maxTokens,
        timeoutMs: providerConfig.timeoutMs,
        headers: providerConfig.headers,
        fetchImpl: options.fetchImpl,
      });
    default:
      throw new LlmError(
        "CONFIG",
        `Unsupported LLM provider type: ${String((providerConfig as { type?: unknown }).type)}`,
      );
  }
}

export interface LoadLlmProviderOptions
  extends LoadLlmConfigOptions,
    CreateLlmProviderOptions {}

export interface LoadedLlmProvider {
  provider: LlmProvider;
  providerName: string;
  model: string;
  configPath: string;
}

export function loadLlmProvider(
  options: LoadLlmProviderOptions = {},
): LoadedLlmProvider {
  const configPath = resolveLlmConfigPath(options);
  const config = loadLlmConfig({ ...options, configPath });
  const providerName = options.providerName ?? config.defaultProvider;
  const provider = createLlmProvider(config, {
    providerName,
    fetchImpl: options.fetchImpl,
  });

  return {
    provider,
    providerName,
    model: config.providers[providerName]?.model ?? "",
    configPath,
  };
}
