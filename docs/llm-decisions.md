# Stateless LLM decisions

`$llm`, `$gpt`, and `ow.ai.gpt` expose `decide(state, questions, options)`, `rawDecide(...)`, `decideWithStats(...)`, and `getCapabilities()`. The decision contract is version 1. `$llm` retains its existing lazy delegation to `$gpt`, flat provider configuration, and `OAF_MODEL` loading.

## Questions and state

```javascript
var state = { ticket: "The customer reports being charged twice." };
var questions = {
  route: {
    type: "choice",
    instructions: "Select the team responsible for this ticket.",
    criteria: {
      billing: "Charges, payments, and refunds",
      technical: "Software errors and service outages",
      account: "Login and account access"
    }
  },
  urgent: {
    type: "boolean",
    instructions: "Does this incident require an immediate response?"
  },
  priority: {
    type: "score",
    instructions: "Assess urgency using the ordered levels.",
    criteria: ["Routine", "Soon", "Urgent"]
  }
};
```

State is a nonempty text string or a JSON data object/array. Whitespace-only text, cycles, functions, undefined values, nonfinite numbers, sparse arrays, accessors, custom serialization functions, and Java/other host objects are rejected before HTTP. Data is copied without invoking accessors or `toJSON`. Question maps must be nonempty; instructions and descriptions must be nonempty strings. Choice criteria contain at least two named alternatives. Score criteria contain at least two descriptions in ascending order; indices start at zero. Boolean questions may optionally provide exactly `criteria: { "false": "Description of false", "true": "Description of true" }`.

Every question is evaluated against the same supplied state. Decisions ignore stored conversation, `withInstructions`, `withContext`, tools, MCP tools, and callbacks. They neither append history nor run tools. Sequential decisions require explicit separate calls. Structured requests place the question specification in system instructions and state in user data. A returned routing label is data; application code remains responsible for authorization and execution policies.

Version 1 supports text/JSON, native image input for Ollama and OpenAI, and native multimodal input for Gemini. Streaming, tool options, and other unsupported option keys are rejected.

### Image decisions with Ollama

Pass `options.images` as a nonempty array of raw base64 strings, in request order. Images are shared by every question; `state` is still required. For Ollama, URLs, data URLs, file paths, and malformed base64 are rejected before HTTP. Other providers retain their own input rules below. The server validates image contents and model vision support. Use local Ollama v0.35.1+ with CLEF or CLEF Flash vision weights; no model is downloaded automatically.

```javascript
var local = $llm({ type: "ollama", url: "http://localhost:11434", model: "clef-flash" });
var result = local.decide("Inspect this screenshot.", {
  visible: { type: "boolean", instructions: "Does the image show a browser?" }
}, { images: [af.fromBytes2String(af.toBase64Bytes(io.readFileBytes("screenshot.png")))] });
```

PNG, JPEG, and WebP are supported by Ollama; models with audio input also accept base64 WAV clips through the same array. Locally, the text and schema part of the request (everything except images) must stay within 64 KiB, and the whole UTF-8 serialized request within 32 MiB (including base64 and JSON). Cloud models (a `:cloud` model name, or an `ollama.com` base URL) accept at most 4 images, each at most 4 MiB decoded and 8 MiB in total, and a request of at most 13 MiB; Ollama also limits cloud images to 16 megapixels, which the server checks. `rawDecide` and `decideWithStats` accept the same option. Capability `inputTypes` includes `image` for the Ollama adapter; actual model vision availability remains unverified until execution.

### Image decisions with OpenAI

For native OpenAI decisions, `options.images` is a nonempty array of inline base64 image data URLs, for example `data:image/png;base64,...`. Up to 128 images are accepted, in request order, shared by all questions alongside the required text/JSON state. Raw base64, external URLs, file IDs, paths, and malformed data URLs are rejected locally. The server validates image contents and model support. Structured decisions reject images before HTTP.

```javascript
var openai = $llm({ type: "openai", key: getEnv("OPENAI_API_KEY"), model: "gpt-6-luna" });
var result = openai.decide("Inspect this screenshot.", {
  visible: { type: "boolean", instructions: "Does the image show a browser?" }
}, {
  requireProbabilities: true,
  images: ["data:image/png;base64," + af.fromBytes2String(af.toBase64Bytes(io.readFileBytes("screenshot.png")))]
});
```

## Strategies and capabilities

`options.strategy` is `auto` (default), `native`, or `structured`. It is independent of OpenAI's provider configuration `mode`, which continues to control transport routing.

- `native` requires a verified native adapter compatible with all requested question types and requirements.
- `structured` requires provider schema-constrained generation. It never substitutes a prompt asking for JSON text.
- `auto` chooses one eligible implementation before HTTP, preferring native. Unknown endpoint/model/account availability permits an attempt; it does not imply guaranteed availability.

One strategy handles the entire request. A failed request never triggers a strategy, model, transport, or provider fallback. Decisions never download or warm up models.

`requireProbabilities: true` requires a complete choice/score distribution or P(true) for every boolean question. Expectations, provider confidence, self-reported confidence, and token log probabilities do not satisfy it. Structured execution is rejected before HTTP when this option is true. The actual returned probability information is validated again.

`options.model` overrides the model for this request within the configured provider and URL. No provider switch or model substitution occurs. Provider options are allowlisted under `options.providerOptions`:

| Provider | Options | Behavior |
| --- | --- | --- |
| Ollama | `keepAlive` | Duration string or finite seconds; translates to `keep_alive`, including zero/negative values |
| Gemini | `schemaProfile`, `temperature`, `maxOutputTokens` | Profile is `response-format` or `legacy-schema`; temperature is 0–2; token limit is a positive integer |
| OpenAI structured | `transport`, `temperature`, `maxOutputTokens` | Transport is `responses` or `chat`; chosen before HTTP; temperature is 0–2; token limit is a positive integer |
| OpenAI native | `safetyIdentifier` | Optional string of at most 128 characters; maps to `safety_identifier` |
| OpenRouter native (`type: "openai"`) | None | Rejects all provider options; see the OpenRouter configuration below |
| Microsoft Foundry native (`type: "openai"`) | None | Rejects all provider options and `images`; accepts named image `assets` (see below) |

OpenAI structured execution defaults to `responses`; configuration `decisionTransport` can select `chat`. This setting is separate from `mode`. It never consults or updates conversational Responses fallback state. Configured Azure/Foundry/gateway URL and authentication routing remain in effect; actual structured-output availability is unknown until exercised. `noResponseFormat: true` disables eligibility for structured decisions.

Native OpenAI uses `POST /v1/decisions` on the official `https://api.openai.com` base (optionally ending in `/v1`), with `mode: "openai"` and API version `v1`. The verified model is `gpt-6-luna`; `auto` selects native for that model and structured for other models. Explicit `strategy: "structured"` remains available. Unsupported models reject explicit native requests before HTTP; the model is never substituted. Azure and Foundry retain structured-only eligibility unless Foundry explicitly selects `decisionApi: "microsoft"` as described below. Third-party gateways retain structured-only eligibility unless explicitly configured with `decisionApi: "openrouter"` as described below. Account availability remains unknown until execution.

Native requests reject `transport`, `temperature`, and `maxOutputTokens`; structured requests reject `safetyIdentifier`. Configuration `decisionTransport` applies only to structured execution. `noResponseFormat` disables structured eligibility but leaves eligible native requests available.

The named question map becomes an ordered array: boolean questions become predicates (including optional true/false criteria in instructions), choice criteria become string-valued choices with descriptions, and score criteria become ordered levels with stringified index labels and criterion descriptions. Text state is sent directly; JSON state is serialized as text. OpenAI's broader typed choice values and message inputs are not additional public contract types.

Decision builders do not merge arbitrary `params` into their requests. Gemini rejects inherited output schema/MIME configuration for the explicit schema helper or decisions: remove those conflicting fields or use the established chat pass-through API separately.

```javascript
var capabilities = $llm(config).getCapabilities();
// No network call. Each strategy reports:
// { implemented, contract, questionTypes, probabilities, availability }
```

Capabilities also include `contractVersion`, `inputTypes`, and `streaming`. Contract states are `verified`, `unverified`, or `unsupported`. Availability is usually `unknown`; OpenAI models other than `gpt-6-luna` report `incompatible` for native execution. Ollama cloud models are checked by the provider; a `:cloud` routing suffix may be absent from the returned model name. Implemented support describes adapter code, not installed models, endpoint presence, account access, or calibrated probabilities. The public capability snapshot describes the configured model; an override is evaluated separately at execution time. Adapters without new hooks retain their existing operations and report unsupported decisions.

| Provider | Native decisions | Structured decisions | Runtime availability |
| --- | --- | --- | --- |
| Ollama | Implemented; verified System One contract | Unsupported | Requires a compatible local model/runner or cloud decision model (for example `clef:cloud`, through a signed-in Ollama v0.40.5+ server) |
| Gemini | Unsupported | Implemented; GenerateContent | Model/endpoint/account availability unknown |
| OpenAI | Implemented; verified Decisions contract for official endpoints and `gpt-6-luna` | Implemented; Responses or explicit Chat | Account availability unknown; other models incompatible with native |
| Other existing adapters | Unsupported without optional hooks | Unsupported without optional hooks | Existing operations unchanged |

## Results and probabilities

`decide()` returns `{ contractVersion: 1, provider, model, strategy, answers }`. Each answer has its public `type`, `probabilities`, `selectedProbability`, `providerConfidence`, and `probabilitySource` (`provider` or `none`). Type-specific fields are:

| Type | Semantic result | Probability/expectation information |
| --- | --- | --- |
| Choice | `value`: an allowed criterion key | Distribution object keyed by criteria; selected alternative's probability |
| Boolean | `value`: boolean | `probabilityTrue`; optional native distribution uses `"false"`/`"true"` keys |
| Score | `level`: zero-based integer index | Distribution array in original criterion order; `expectedScore` is separate |

Structured answers have null probability fields and null `providerConfidence`; structured score expectations are null. They never contain generated confidence estimates.

For native booleans, `value` is true when P(true) >= 0.5, including the exact tie. The complement supplies P(false). For native scores, the selected level is the mode, with ties resolved by original order. The expectation is preserved independently; it is not rounded into a selected level. Native choice labels must agree with a maximal supplied probability. These interpretation rules do not establish application safety or authorization policy.

OpenAI and Ollama choice/score `confidence` is preserved as `providerConfidence`; boolean confidence remains null. Ollama documents it as distribution concentration. OpenAI supplies it separately from probabilities. Neither field is treated as the selected alternative's probability or universally calibrated correctness. `probabilitySource: "provider"` includes deterministic transformations of documented provider probabilities, such as a boolean complement or an indexed distribution array.

Distributions require complete known keys, finite values in [0,1], and a sum within `N * 0.00005 + 1e-8` of 1, allowing four-decimal rounding across N entries. No renormalization occurs. Native score expectation consistency allows `(N - 1) * N * 0.00005 + 0.00005 + 1e-8`; expectations must still lie on the requested ordinal scale. Refused, blocked, truncated, missing, extra, malformed, and incompatible answers are rejected.

```javascript
var result = llm.decideWithStats(state, questions);
// { response: <normalized envelope>, stats: <usage from this execution> }
var inspection = llm.rawDecide(state, questions);
// { contractVersion: 1, provider, model, strategy, raw: <provider payload> }
```

Each wrapper executes once. Raw calls permit inspection of malformed successful answer content unless `requireProbabilities` is true; that requirement still validates coverage and probability semantics. API/transport failures and an unparseable HTTP response body always throw. The raw response is never obtained with a second inference.

Statistics follow existing token fields (`prompt`, `completion`, `total`, and provider-supported extra fields). Missing usage stays absent; zero is preserved. `decideWithStats` receives execution-scoped statistics directly. Built-in adapters clear previous statistics at the beginning of a decision, including preflight failure. If a response arrives and answer validation subsequently fails, usage from that response remains available. Legacy `getLastStats` remains last-call mutable state without a concurrency guarantee.

## Examples

```javascript
var local = $llm({
  type: "ollama",
  url: "http://localhost:11434",
  model: getEnv("OLLAMA_DECISION_MODEL")
});
var nativeResult = local.decide(state, questions, {
  strategy: "native",
  requireProbabilities: true
});

var gemini = $llm({
  type: "gemini",
  key: getEnv("GEMINI_API_KEY"),
  model: getEnv("GEMINI_MODEL")
});
var structuredResult = gemini.decide(state, questions, { strategy: "structured" });
print(structuredResult.answers.route.value);
// Probability fields are null.

var openai = $llm({
  type: "openai",
  key: getEnv("OPENAI_API_KEY"),
  model: getEnv("OPENAI_MODEL")
});
var openaiResult = openai.decide(state, questions, { strategy: "structured" });
var nativeResult = openai.decide(state, questions, {
  model: "gpt-6-luna", strategy: "native", requireProbabilities: true
});
```

Ollama requires v0.35.0+ and compatible scoring-capable GGUF weights/runner. An arbitrary chat model is insufficient. A request carries 1–64 questions. Choice questions support 2–26 options (the API schema allows more for some models; OpenAF keeps the documented 26) and score questions 2–10 levels. Cloud models also require question names of at most 100 ASCII letters, digits, `_`, `.` or `-`. A local server's sign-in error (HTTP 401) exposes the provider's `signin_url` as `error.signinUrl`. The entire serialized UTF-8 text-only body must be <= 65,536 bytes; state is never truncated. Root URLs and URLs ending in `/v1` are supported without duplicate version segments; a base ending in `/api` is rejected. Context-window failures remain visible provider errors.

## Gemini conversational schema output

Existing `jsonSchemaPrompt(prompt, descriptor, model, temperature, tools)` and `jsonSchemaPromptWithStats(...)` also support Gemini. The descriptor remains `{ name, description, schema, strict }`; only the schema is sent in Gemini's output format. Descriptor metadata is retained locally, and `strict` does not map to a Gemini request field. Local schema validation applies on both strict settings. OpenAI's established signatures, parser/error behavior, conversation handling, and Responses-to-Chat compatibility fallback remain intact.

Gemini's helper preserves conversational instructions/history and appends the successful exchange. Decisions use a separate isolated request. Explicit nonempty tools are rejected by the Gemini schema helper; registered tools are not attached or executed.

Gemini defaults to the `response-format` profile:

```javascript
// configuration: structuredOutputProfile: "response-format"
// generationConfig.responseFormat.text = {
//   mimeType: "APPLICATION_JSON", schema: compiledSchema
// }
```

Select `structuredOutputProfile: "legacy-schema"` explicitly to use `responseMimeType: "application/json"` plus `responseSchema` with uppercase Schema type enums. Profiles never mix or retry blindly. The old Gemini chat `params.generationConfig` schema pass-through remains unchanged.

The new helper deliberately supports a small schema subset: single `type`, `properties`, `required`, boolean `additionalProperties`, primitive `enum`, `items`, `minItems`, `maxItems`, `minimum`, `maximum`, `description`, and `title`. Supported types are object, array, string, number, integer, boolean, and null. Unsupported keywords/types fail before HTTP. Validation is explicit and independent of process-global Ajv configuration.

The legacy Schema profile additionally rejects null types, nonstring enums, and `additionalProperties` in caller schemas. Its decision compiler omits the unsupported additional-property keyword and enforces exact question coverage locally. Instructions, required properties, enums, and integer bounds remain schema-constrained. New profile schemas retain `additionalProperties: false` for decisions.

## Errors and troubleshooting

Errors are Error objects with stable `code`, sanitized `provider`, and numeric HTTP `status` when available. Provider failures include the provider's `error` string or `error.message` in the exception message and `providerMessage`, plus HTTP status in the message when available. Provider messages have control characters removed and are limited to 2048 characters. Other response fields, non-JSON bodies, and transport exception details are omitted. Provider-authored messages may include details from the request.

| Code | Meaning |
| --- | --- |
| `LLM_DECISION_INVALID_REQUEST` | Invalid data/questions/options/schema, unsupported schema keyword, conflicting profile, or request-size limit |
| `LLM_DECISION_UNSUPPORTED` | Requested strategy/types/requirements are ineligible |
| `LLM_DECISION_CONTRACT_UNVERIFIED` | Reserved for an adapter whose native contract remains unverified |
| `LLM_DECISION_INVALID_RESPONSE` | Malformed JSON, refusal/truncation, invalid answers, or invalid probability semantics |
| `LLM_DECISION_PROVIDER_ERROR` | HTTP/API error, timeout, or transport failure |

A 404 remains a provider error: it can refer to a missing model rather than a missing endpoint. Authentication, quota, rate-limit, and server failures do not mean feature unsupported. Decisions disable redirects and implicit connection retries. Existing debug channels receive decision request/response metadata only; decision bodies are not logged or persisted by default.

## Validation and opt-in live smoke tests

Deterministic tests are registered in `tests/autoTestAll.AIDecisions.{js,yaml}`. Fixtures are synthetic, based on the verified schemas recorded in [contract notes](llm-decisions-contracts.md); they do not demonstrate live provider access.

Ordinary CI does not perform provider inference. A separate smoke script can be invoked explicitly:

```sh
# Run only after configuring the provider and model you intend to contact.
# OAF_MODEL contains the usual flat configuration; credentials belong in that configuration.
OPENAF_DECISIONS_LIVE=1 java -jar openaf.jar -f tests/ai-decisions-live.js
```

The script skips without the opt-in flag, fails without caller-supplied model/configuration, and prints only metadata/statistics. It never selects a provider/model, downloads a model, or switches strategies. Native Ollama requires a compatible already-available local model. Gemini/OpenAI require caller credentials and a model compatible with the selected strategy. For OpenAI `gpt-6-luna`, the script selects native and requires probabilities; other OpenAI models retain structured smoke coverage. Native OpenAI fixtures establish serialization/normalization only; live access requires an explicit smoke run.

## OpenRouter native decisions through the OpenAI adapter

Set `decisionApi: "openrouter"` explicitly to use the [OpenRouter Decisions API](https://openrouter.ai/docs/api/api-reference/alphadecisions/submit-a-decisions-request). The default is `"openai"`; `"microsoft"` selects the Foundry contract described below. Other selectors are rejected. OpenRouter requires `mode: "openai"` and cannot be combined with Azure or Foundry modes.

```javascript
var llm = $llm({
  type: "openai",
  url: "https://openrouter.ai/api/v1",
  key: getEnv("OPENROUTER_API_KEY"),
  model: "microsoft/microsoft-decision-1",
  decisionApi: "openrouter"
});
var result = llm.decide(state, questions, { requireProbabilities: true });
```

Trailing slashes are removed before replacing a final `/v1` with `/alpha/decisions`. For a base without that suffix, provide `decisionUrl`, an absolute HTTP(S) endpoint URL; proxy routes are never guessed. Authentication, configured headers, and timeout are reused.

Native choice, boolean, and score decisions support probabilities. Model/account availability is `unknown`, with no fixed model allowlist. `auto` prefers native; explicit `structured` retains the existing generation route and `decisionTransport`. Chat, Responses, and structured-output routing are unchanged.

Native requests contain only `{model, state, questions}`. Text, object, and array state remain intact; boolean questions become `noul`, retaining optional criteria. Images and all `providerOptions` are rejected before native HTTP. Conversational `params`, tools, and history are excluded. OpenRouter routing and tracing body options are outside this initial support.

`native.probabilityDecimals: 2` permits half a rounding unit per distribution entry and the corresponding weighted score tolerance, following the [official provider changelog](https://github.com/OpenRouterTeam/ai-sdk-provider/blob/main/CHANGELOG.md). Returned probabilities are preserved without renormalization. Existing adapters retain four-decimal tolerance. Score level is the first modal index; expected score and provider confidence remain independent. Resolved/versioned response model identifiers are accepted.

Results retain contract version 1 and `provider: "openai"`. `rawDecide()` preserves the provider envelope; statistics retain zero token counts and raw usage/cost. Failures are typed and never trigger automatic retries or fallback.

For an opt-in live smoke, supply the example configuration as `OAF_MODEL` and run `OPENAF_DECISIONS_LIVE=1 java -jar openaf.jar -f tests/ai-decisions-live.js`. The script uses native decisions and requires probabilities when `decisionApi` is `openrouter`. Fixture success is separate from live model/account verification.

## Microsoft Decision models through Foundry

Set `decisionApi: "microsoft"` with `type: "openai"`, `mode: "foundry"` (or `"azure-foundry"`) and API version `v1`. Deploy Microsoft-Decision-1.1 or Microsoft-Decision-1 and put **your deployment name** in `model`. For example, a deployment named `ticket-router-prod` can serve Microsoft-Decision-1.1. [Microsoft-Decision-1.1 API examples](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/introducing-microsoft-decision-1-1-build-faster-more-efficient-ai-applications-w/4573877)

```javascript
var llm = $llm({
  type: "openai",
  mode: "foundry",
  decisionApi: "microsoft",
  url: "https://RESOURCE.services.ai.azure.com",
  key: "YOUR-FOUNDRY-API-KEY",
  model: "YOUR-DEPLOYMENT-NAME"
});
var result = llm.decide("The API returns 500 on every call.", {
  team: {
    type: "choice", instructions: "Which team should handle this ticket?",
    criteria: { billing: "Charges and refunds", engineering: "Bugs and outages" }
  }
}, { requireProbabilities: true });
```

The resource-root URL and its `/openai` or `/openai/v1` bases resolve to `POST /providers/microsoft/v1/systemone` on the resource. The complete decision endpoint is also accepted. For `/models`, project endpoints, and other custom paths, supply an explicit absolute HTTP(S) `decisionUrl`.

Foundry defaults to `api-key` authentication. For Microsoft Entra ID, pass a caller-acquired access token as `key` and set `authType: "bearer"`; acquire the token for `https://cognitiveservices.azure.com/.default`. Token acquisition and renewal remain the caller's responsibility. Existing encrypted-key handling, custom headers, and timeout apply to both authentication styles.

```javascript
var entraLlm = $llm({
  type: "openai", mode: "foundry", decisionApi: "microsoft",
  url: "https://RESOURCE.services.ai.azure.com",
  model: "YOUR-DEPLOYMENT-NAME",
  authType: "bearer", key: getEnv("AZURE_ENTRA_TOKEN")
});
```

Requests contain `{model, state, questions}` and, when supplied, `assets`; state remains text or JSON, and public `boolean` becomes `noul` with optional criteria preserved. Per-call `options.model` selects a different deployment. Conversational history, tools, and generation parameters are excluded.

Microsoft-Decision-1.1 accepts images through `options.assets`, a map of asset names to `{ type: "image", format: "png" | "jpeg", data_base64: "..." }`. Reference each asset by name from `state`, `instructions`, or choice criteria (Microsoft Learn uses `image:<name>`). Raw base64 only; URLs and data URIs are rejected before HTTP. `options.images` stays unsupported for this selector. Image dimensions (280–1,568 px per side) and per-question image limits are validated by the service.

```javascript
var result = llm.decide("Ticket screenshot: image:screen", {
  outage: { type: "boolean", instructions: "Does image:screen show an error page?" }
}, { assets: { screen: { type: "image", format: "png", data_base64: af.fromBytes2String(af.toBase64Bytes(io.readFileBytes("screen.png"))) } } })
```

`auto` selects native decisions with this selector. Capabilities report choice/boolean/score, probabilities with four-decimal validation tolerance, text/JSON and image input, and unknown deployment availability. Score answers are validated against `legend` when it is returned, but a missing `legend` is accepted, because Microsoft has not published a Microsoft-Decision-1.1 response example. Returned probabilities are preserved without renormalization; boolean uses `P(true) >= 0.5`, score `level` is the first modal index, and `expectedScore` retains the weighted score. The response's underlying model name can differ from the requested deployment name. `rawDecide`, `decideWithStats`, and zero-valued token usage retain their existing contracts. No automatic retry or structured fallback occurs on failure.

Explicit `strategy: "structured"` still uses the configured Foundry generation transport, subject to that deployment's support. For both generation and decisions, use a resource-root `url` and, if needed, a separate native `decisionUrl`. Foundry configurations without `decisionApi: "microsoft"` retain their existing behavior.

For an opt-in live smoke, supply this configuration through `OAF_MODEL` and run `OPENAF_DECISIONS_LIVE=1 java -jar openaf.jar -f tests/ai-decisions-live.js`. The script selects native and requires probabilities. Synthetic fixtures do not establish live Foundry access or inference quality.

## Schema responses with native tools

`jsonSchemaPromptWithStats(prompt, descriptor, model, temperature, tools)` returns
`{ response, stats }`. On OpenAI, omitted `tools` selects registered tools; an
explicit empty array disables them. Schema validation does not coerce or remove
response fields.

Set `schemaTransport: "responses"` for Responses API requests (`text.format`, flat
function declarations, and `function_call_output` continuation), or `"chat"` for
Chat Completions (`response_format`, nested function declarations, and tool
messages). Native-tool requests default to Responses on the official OpenAI
endpoint and Chat Completions on compatible endpoints. Tool-free requests retain
the existing Responses default. Explicit transport selection takes precedence;
there is no automatic replay across endpoints. Model and endpoint support must
still be verified for each provider.

`getCapabilities().structuredOutput` describes schema implementation, schema
profile, native tools, and streaming support separately from decision capabilities.
Schema native-tool calls aggregate token statistics across requests. Ollama keeps
its tool phase separate from its final schema-constrained request.

OpenAI and Ollama execution errors expose `toolsExecuted` and `safeToRetry`.
Callers must also check the error code: retry safety alone does not authorize a
JSON-mode downgrade. Confirmed OpenAI schema-format compatibility rejections before
tool execution use `LLM_DECISION_UNSUPPORTED`; invalid schemas, malformed responses,
authentication, and transient failures retain their existing error categories.
After tools execute, callers must never restart the whole invocation through a
fallback API. Successful tool results remain in conversation history on failure.

## Native Gemini decisions

With `type: "gemini"`, select `gemini-decision-1` or `gemini-decision-2` as the configured model or through per-call `options.model`. Both accept the optional `models/` prefix. For these models, `auto` selects native Decisions and `structured` is unsupported. Ordinary Gemini models retain structured decisions. Native calls use `POST /decisions` under the configured versioned Gemini URL (default `https://generativelanguage.googleapis.com/v1beta`), retaining configured authentication, headers, and timeout. Endpoint/account availability is unknown until execution.

```javascript
var ai = $llm({ type: "gemini", key: getEnv("GEMINI_API_KEY"), model: "gemini-decision-2" })
var result = ai.decide("Evaluate this insurance claim.", {
  damage: { type: "boolean", instructions: "Does the evidence show physical damage?" }
}, {
  requireProbabilities: true,
  input: [
    { type: "image", mime_type: "image/jpeg", data: photoBase64, resolution: "low" },
    { type: "document", mime_type: "application/pdf", uri: uploadedPdfUri }
  ]
})
```

`options.input` is a nonempty ordered array, initially supported only by Gemini native decisions. Required `state` remains text/JSON context, sent as the first text part. Additional text parts use `{ type: "text", text: "..." }`. Media parts use `type: "image"`, `"audio"`, `"video"`, or `"document"`, a matching `mime_type`, and exactly one of raw base64 `data` or an HTTPS/Google Cloud Storage `uri`. Documents currently accept PDF only. Callers read files and manage uploads; the wrapper does not fetch media or accept local paths. Existing `options.images` remains specific to Ollama/OpenAI.

Image/video parts optionally accept `resolution`: `low`, `medium`, `high`, or `ultra_high`. Audio parts optionally accept positive integer `sample_rate` and `channels`. Video processing controls and multimodal question instructions are not exposed. Unknown fields, malformed base64, conflicting sources, and unsupported options fail before HTTP. Google validates actual media contents and URI availability.

Native requests support up to 1,000 questions and 2–255 choice options or score levels. Choice IDs cannot have surrounding whitespace or control characters. OpenAF caps serialized UTF-8 bodies at 64 KiB for text-only calls and 32 MiB when `input` is supplied; these are client limits, not Google's service limits. Native calls reject all structured-generation provider options and do not merge chat `params`.

Boolean questions map to `noul` with optional `false_description`/`true_description` criteria. Returned probabilities and confidence are retained separately; scores expose both the modal level and probability-weighted expectation. Distribution checks use OpenAF's four-decimal tolerance without asserting provider rounding precision. Blocked or malformed results raise typed decision errors. Usage comes from the native `usage` envelope, including zero output tokens when reported. Calls remain stateless with no automatic retry or fallback.

Wire fixtures follow the [official Python SDK v3.2.0](https://github.com/googleapis/python-genai/tree/v3.2.0/google/genai/_gaos/types/decisions). Fixture tests do not establish live provider availability.
