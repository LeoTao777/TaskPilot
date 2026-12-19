import {
  LlmError,
  loadLlmProvider,
} from "../packages/agent-core/dist/index.js";

interface ScriptOptions {
  configPath?: string;
  providerName?: string;
  prompt: string;
}

function parseArgs(argv: string[]): ScriptOptions {
  let configPath: string | undefined;
  let providerName: string | undefined;
  const promptParts: string[] = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--config") {
      configPath = argv[index + 1];
      index += 1;
      continue;
    }
    if (arg === "--provider") {
      providerName = argv[index + 1];
      index += 1;
      continue;
    }
    promptParts.push(arg);
  }

  return {
    configPath,
    providerName,
    prompt: promptParts.join(" ").trim() || "你好，请用一句话介绍你自己。",
  };
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  const { provider, providerName, model, configPath } = loadLlmProvider({
    configPath: options.configPath,
    providerName: options.providerName,
  });

  process.stderr.write(
    `[llm-smoke] config: ${configPath}\n[llm-smoke] provider: ${providerName}  model: ${model}\n[llm-smoke] user: ${options.prompt}\n`,
  );

  const startedAt = Date.now();
  const completion = await provider.complete({
    messages: [
      { role: "system", content: "You are a helpful assistant." },
      { role: "user", content: options.prompt },
    ],
  });
  const elapsedMs = Date.now() - startedAt;

  process.stderr.write(
    `[llm-smoke] latency: ${elapsedMs}ms  finishReason: ${completion.finishReason ?? "unknown"}${
      completion.usage
        ? `  tokens: prompt=${completion.usage.promptTokens} completion=${completion.usage.completionTokens} total=${completion.usage.totalTokens}`
        : ""
    }\n`,
  );
  process.stdout.write(`\n${completion.content}\n`);
}

main().catch((error: unknown) => {
  if (error instanceof LlmError) {
    process.stderr.write(
      `[llm-smoke] ${error.code}: ${error.message}${error.retryable ? " (retryable)" : ""}\n`,
    );
  } else {
    process.stderr.write(
      `[llm-smoke] unexpected error: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
    );
  }
  process.exitCode = 1;
});
