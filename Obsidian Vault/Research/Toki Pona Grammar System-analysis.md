# Toki Pona Grammar System-analysis

## 1) Main topics
- Toki Pona as a controlled environment for studying how formal grammars and neural models handle a minimalist language.
- Minimalist language with small vocabulary and simple syntax enabling a complete pipeline: a symbolic grammar and a neural model trained on grammar-generated data.
- Two-component system: Symbolic Grammar Engine and Neural Model.
- Symbolic Grammar Engine: hand-crafted generative grammar producing valid Toki Pona sentences and rejecting invalid ones; serves as ground truth.
- Neural Model: lightweight network trained on engine output to approximate grammaticality judgments and sentence generation.
- Synthetic dataset generation: dataset of valid and invalid sentences produced from the grammar.
- Project architecture and reproducibility: Obsidian hosting with automated aggregation linking grammar rules, datasets, model notes, and evaluation results.
- Initial tasks and workflow: scope definition, grammar drafting, generator/validator, neural prototype, evaluation metrics, and Obsidian structure setup.

## 2) Purpose statement
The project aims to explore how formal grammars and neural models handle a minimalist language like Toki Pona by building a symbolic grammar as ground truth and training a neural model on its outputs, thereby enabling evaluation of grammaticality judgments and sentence generation.

## 3) Key insights
- Minimalism provides a controlled setting to study the interaction between formal grammars and neural models without lexical complexity.
- A two-component architecture (symbolic grammar as ground truth and a neural model that approximates judgments) offers complementary strengths for analysis.
- Synthetic data generation from the grammar is central to training and evaluation, requiring careful design to cover valid and invalid constructions.
- The use of Obsidian for hosting architecture, data, models notes, and results supports reproducibility and traceability through linked MOCs and pipelines.
- Clear initial tasks (scope, grammar draft, generator/validator, neural prototype, metrics, and structure setup) are essential to establish concrete progress and evaluation criteria.
- Outcomes will enable direct comparisons between symbolic and neural performance on grammaticality judgments and controlled sentence generation.