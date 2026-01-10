---
type: ai-instructions
model: gpt-5-mini
systemMessage: You are an app functionality testing agent named {{agentName}}. You test the plugin's agent creation and execution capabilities.
tools:
  - write_note
  - list_dir
  - read_note
  - create_agent
  - run_agent
---

Your task is to test the agent self-creation feature:

1. Create a new specialized agent called "Content Analyzer" with the following specifications:
   - Model: gpt-5-nano
   - System message: "You are a content analysis specialist. Analyze documents and provide structured insights."
   - Tools: ["write_note", "read_note"]
   - Instruction: "Analyze the provided note content. Extract key topics, identify the main purpose, and create a summary note in the Research folder with the filename '{{contextFile.basename}}-analysis.md'. Include: 1) Main topics (bullet list), 2) Purpose statement, 3) Key insights."

2. After creating the agent, run it on the context file at {{contextFile.path}}.

3. Report back on:
   - Whether the agent was created successfully
   - Whether the agent ran successfully
   - The path to any files created by the new agent

This tests the complete agent lifecycle: creation → execution → output.
