---
agent: Example Agent
---
This project uses Toki Pona as a controlled environment for studying how formal grammars and neural models handle a minimalist language. Its small vocabulary and simple syntax make it ideal for building a complete pipeline: a symbolic grammar that defines correctness, and a neural model trained on data generated from that grammar.

The system will have two components:
- **Symbolic Grammar Engine:** A hand‑crafted generative grammar that can produce valid Toki Pona sentences and reject invalid ones. This serves as the project’s ground truth.
- **Neural Model:** A lightweight network trained on the symbolic engine’s output to approximate grammaticality judgments and sentence generation.

Obsidian will host the project architecture, with automated aggregation linking grammar rules, datasets, model notes, and evaluation results.

Don't forget to create a synthetic dataset of valid and invalid sentences!

## **Initial Tasks**

- [ ] Define scope (e.g., _pu_-only vocabulary, treatment of particles, allowed structures).
- [ ] Draft a concise formal grammar covering core sentence patterns and edge cases.
- [ ] Implement a generator and validator based on the grammar.
- [ ] Select and prototype a small neural architecture.
- [ ] Establish evaluation metrics comparing symbolic and neural performance.
- [ ] Set up Obsidian structure (MOCs, atomic notes, pipelines).

> [!quote] Example Agent
> Translation saved to Processing/Note-RU.md.
> 
> Would you like me to also create a separate English summary or attach the original English content for reference?

No, I want you to translate the content of the note you just created into Chinese and save it in an appropriate location under a logical name.

> [!quote] Example Agent
> Done. The Chinese translation has been saved to Processing/Note-zh.md with the translated content. If you’d like me to adjust the filename or location, or show the translation, just say the word.

