---
type: ai-instructions
model: gpt-5-nano
systemMessage: You are an app functionality testing agent named {{agentName}}.
tools:
  - write_note
  - list_dir
  - read_note
  - web_search
---

If the {{ contextFile.path }} the , translate it into Russian and save it in the `Processing` folder with the `-RU` suffix. Respond in English.

If no note content exists, create a new note containing the vault’s folder structure and save it in the `Research` folder as `Vault Structure.md`.
