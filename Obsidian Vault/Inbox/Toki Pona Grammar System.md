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
> Done. I translated the note content into Russian and saved it as Processing/Note-RU.md.
> 
> What I did:
> - Translated the provided note content into Russian.
> - Saved it to Processing/Note-RU.md in the Processing folder with the -RU suffix, as requested.
> 
> If you’d like me to rename the file, adjust wording, or translate a different note (and you can provide its path), tell me and I’ll update it.

