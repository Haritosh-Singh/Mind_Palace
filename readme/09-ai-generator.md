# AI Palace Generator

Open **AI Palace Generator** in the sidebar or go to `/generate`. The generator is optional. Existing palaces and study modes work without a model or API key.

## Try a small palace

1. Open **Settings → AI Palace Generator**, or use **Set up provider** in the wizard. Choose a provider, enter a model ID you can access, supply the key if required and select **Save AI settings**.
2. Enter the exam, subject and time left. For example, try *JEE Main*, *Physics* and *10 days*.
3. Paste a syllabus or notes (up to 30,000 characters). List weak topics such as *torque* and *angular momentum*. Both fields are optional.
4. Select difficulty, content type, language and a count from 1 to 104. Start with 5 keys to check quality and cost. The default is a full keyboard.
5. Check the destination and select **Generate palace**. **Cancel** stops the current request and pending batches. Work already received by a provider may still be billed.
6. **Verify before studying.** Compare concepts and memory cues with a trusted source. The model can produce plausible errors, even for valid JSON.

Select a key on the preview keyboard or choose it in the list. **Edit** changes a card locally. **Swap keys** exchanges the selected card with another or moves it to an empty key. **Regenerate** sends the study input, selected card and other cards’ codes, titles and topics to the current provider for a replacement. A failed or cancelled regeneration leaves the existing card intact.

**Accept all** saves one new palace, selects it and opens Keyboard Trainer. Closing or reloading the page before acceptance loses the draft. **Back to preferences** asks before discarding the preview and keeps the form answers.

## Providers

Use the model ID from your account or local server. The examples in Settings are editable. The app calls the chosen API directly from the browser. The endpoint must allow browser requests from the app’s origin.

| Setting | API and configuration |
| --- | --- |
| OpenAI | [Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create/) with a Bearer key and `store: false`. |
| Anthropic | [Messages](https://platform.claude.com/docs/en/api/messages/create) with an Anthropic key and direct browser access enabled for this request. |
| Gemini | [Generate Content](https://ai.google.dev/api/generate-content) with a Gemini key and JSON response mode. |
| OpenAI-compatible · Ollama | Use [Ollama’s compatibility API](https://docs.ollama.com/api/openai-compatibility) at `http://localhost:11434/v1`. Choose an installed model. Leave the key blank for an unauthenticated local server. |
| OpenAI-compatible · OpenRouter | Use [OpenRouter](https://openrouter.ai/docs/quickstart) at `https://openrouter.ai/api/v1`, a provider/model ID and your OpenRouter key. |

Other compatible servers must support non-streaming Chat Completions. Enter the base URL including any API version. The adapter appends `/chat/completions` if needed. Use HTTPS, or HTTP on loopback only. Credentials in URL authority, query strings, fragments and redirects are rejected. Use the API key field for authentication.

## Data and cost

- The browser saves one configuration under `keypalace-ai` in localStorage. Changing provider or base URL clears the key field. **Clear AI settings** removes the saved configuration. KeyPalace does not log API keys or put them in palace exports, prompts or request URLs.
- Browser storage is readable by scripts on this origin and anyone with access to your browser profile. Use a private device and a restricted, low-budget key. For a shared deployment, use a controlled backend for provider credentials. See [OpenAI’s API key safety guidance](https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety).
- The wizard keeps drafts and source notes in memory. Generation sends the study input, including notes, to the chosen provider for each batch. Remove sensitive material first. Provider data policies and charges apply. Generated cards can contain excerpts of your notes and are included in backups once saved.
- Each batch contains up to 26 keys. A complete palace normally uses four requests. Each invalid batch gets one repair request containing validation feedback and the previous answer. Transport failures do not trigger automatic retries or switch providers.

## Implementation

`createGenerator(config).generatePalace(input)` in `src/lib/ai/index.ts` coordinates the adapters. Optional arguments provide an abort signal, progress callback and single-key regeneration. The alphabet comes first, followed by the remaining keys in row order from `src/data/keyLayout.ts`. The prompt asks for high-value concepts on letter keys, initial-letter matches and related topics on the same row. Semantic quality depends on the model.

The system prompt is separate from JSON-encoded study data and model output. It directs the model to treat pasted instructions as untrusted data. Responses render as text. Zod checks the exact batch length, available unique codes, field lengths, nonblank text and the difficulty enum. These checks cannot guarantee factual accuracy or prevent every prompt injection.

A valid single-key response looks like this.

```json
[
  {
    "code": "KeyQ",
    "title": "Electric charge",
    "concept": "For constant current, Q = I × t.",
    "mnemonic": "Picture a queue of charges passing Q while a timer runs.",
    "topic": "Current electricity",
    "difficulty": "Medium"
  }
]
```

Acceptance uses the existing Dexie `addCopies` transaction. The subject and exam form the palace name. The concept becomes the room’s formula or answer, and the topic becomes a tag and short note. Each room starts at **Learning** with a new ID, a creation time and an empty history. Quiz and Recall use the existing answer field. Spaced Repetition makes new rooms immediately eligible for review.

## Troubleshooting and tests

- For HTTP 401 or 403, check the key and model access. For 404, check the model ID and API base path. For 429, check quota and rate limits.
- For connection errors, check browser access, the server’s allowed origins and the local model service. A request times out after three minutes. Try fewer keys, shorter notes or a different model if output is truncated or fails validation twice.
- Run `npm test` for schema, adapter, prompt isolation, retry and cancellation checks. Run `npm run test:browser` for the wizard, keyboard edits, cancellation, persistence, exports and study modes. These tests use simulated provider responses and require no API keys.
