import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  LLM_CONFIG_ENV,
  LlmError,
  loadLlmConfig,
  parseLlmConfig,
  resolveLlmConfigPath,
} from "@taskpilot/agent-core";
import { afterEach, describe, expect, it } from "vitest";

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "taskpilot-llm-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function rawConfig(overrides: Record<string, unknown> = {}) {
  return {
    defaultProvider: "deepseek",
    providers: {
      deepseek: {
        type: "openai-compatible",
        baseUrl: "https://api.deepseek.com",
        apiKey: "config-key",
        model: "deepseek-chat",
        temperature: 0.2,
        maxTokens: 2048,
        timeoutMs: 60000,
        headers: { "X-Test": "1" },
        ...overrides,
      },
    },
  };
}

describe("parseLlmConfig", () => {
  it("parses a valid config", () => {
    const config = parseLlmConfig(rawConfig(), { env: {} });

    expect(config).toEqual({
      defaultProvider: "deepseek",
      providers: {
        deepseek: {
          type: "openai-compatible",
          baseUrl: "https://api.deepseek.com",
          apiKey: "config-key",
          model: "deepseek-chat",
          temperature: 0.2,
          maxTokens: 2048,
          timeoutMs: 60000,
          headers: { "X-Test": "1" },
        },
      },
    });
  });

  it("lets the provider env var override the apiKey in config", () => {
    const config = parseLlmConfig(rawConfig(), {
      env: { DEEPSEEK_API_KEY: "env-key" },
    });

    expect(config.providers.deepseek.apiKey).toBe("env-key");
  });

  it("rejects the placeholder apiKey without an env override", () => {
    expect(() =>
      parseLlmConfig(rawConfig({ apiKey: "sk-REPLACE_WITH_YOUR_KEY" }), {
        env: {},
      }),
    ).toThrowError(/DEEPSEEK_API_KEY/);
  });

  it("rejects missing required fields with clear messages", () => {
    expect(() =>
      parseLlmConfig(rawConfig({ baseUrl: "" }), { env: {} }),
    ).toThrowError(/baseUrl/);
    expect(() =>
      parseLlmConfig(rawConfig({ model: undefined }), { env: {} }),
    ).toThrowError(/model/);
    expect(() =>
      parseLlmConfig(rawConfig({ apiKey: undefined }), { env: {} }),
    ).toThrowError(/apiKey/);
    expect(() =>
      parseLlmConfig(rawConfig({ temperature: 5 }), { env: {} }),
    ).toThrowError(/temperature/);
    expect(() =>
      parseLlmConfig(rawConfig({ maxTokens: 0 }), { env: {} }),
    ).toThrowError(/maxTokens/);
  });

  it("rejects unknown defaultProvider and unsupported provider type", () => {
    expect(() =>
      parseLlmConfig({ ...rawConfig(), defaultProvider: "other" }, { env: {} }),
    ).toThrowError(/defaultProvider/);

    expect(() =>
      parseLlmConfig(rawConfig({ type: "anthropic" }), { env: {} }),
    ).toThrowError(/not supported/);
  });
});

describe("loadLlmConfig", () => {
  it("loads a config from an explicit path", () => {
    const dir = createTempDir();
    const path = join(dir, "custom.json");
    writeFileSync(path, JSON.stringify(rawConfig()));

    const config = loadLlmConfig({ configPath: path, env: {} });

    expect(config.providers.deepseek.model).toBe("deepseek-chat");
  });

  it("throws CONFIG for missing file and invalid JSON", () => {
    const dir = createTempDir();
    expect(() =>
      loadLlmConfig({ configPath: join(dir, "missing.json"), env: {} }),
    ).toThrowError(LlmError);

    const badPath = join(dir, "bad.json");
    writeFileSync(badPath, "{ not json");
    expect(() => loadLlmConfig({ configPath: badPath, env: {} })).toThrowError(
      /not valid JSON/,
    );
  });

  it("resolves config path from env, then llm.local.json, then llm.json", () => {
    const dir = createTempDir();
    const envPath = join(dir, "from-env.json");
    writeFileSync(envPath, JSON.stringify(rawConfig()));

    expect(
      resolveLlmConfigPath({
        env: { [LLM_CONFIG_ENV]: envPath },
        agentRoot: dir,
      }),
    ).toBe(envPath);

    const localPath = join(dir, "llm.local.json");
    writeFileSync(localPath, JSON.stringify(rawConfig()));
    expect(resolveLlmConfigPath({ env: {}, agentRoot: dir })).toBe(localPath);

    rmSync(localPath);
    const basePath = join(dir, "llm.json");
    writeFileSync(basePath, JSON.stringify(rawConfig()));
    expect(resolveLlmConfigPath({ env: {}, agentRoot: dir })).toBe(basePath);

    const emptyDir = createTempDir();
    expect(() =>
      resolveLlmConfigPath({ env: {}, agentRoot: emptyDir }),
    ).toThrowError(/llm\.example\.json/);
  });
});
