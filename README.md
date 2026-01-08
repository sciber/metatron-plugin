# Metatron Plugin

An agentic Personal Knowledge Management (PKM) plugin for Obsidian that brings AI-powered automation to your vault through customizable agents.

## Philosophy

Metatron transforms your Obsidian vault into an intelligent workspace where AI agents act as specialized assistants. Instead of manually processing notes, you define agents with specific instructions and let them handle repetitive tasks, content transformation, and knowledge synthesis.

**Core Principles:**

- **Agent-Centric Design**: Each agent is a markdown file with instructions, making them easy to create, modify, and version control
- **Conversational Workflow**: Agents interact with notes through a chat-like interface, maintaining context across multiple exchanges
- **Tool-Augmented Intelligence**: Agents can read, write, and organize notes within your vault using a suite of built-in tools
- **Configurable & Transparent**: All agent definitions live in your vault as plain markdown files
- **Folder-Based Organization**: Automatic note routing through Inbox → Processing → completion workflow

## Features

### 🤖 Customizable AI Agents

Define agents as markdown files with frontmatter configuration:

```markdown
---
type: ai-instructions
model: gpt-5-nano
systemMessage: You are a helpful research assistant named {{agentName}}
tools:
  - read_note
  - write_note
  - list_dir
---

Your detailed agent instructions go here...
```

### 💬 Conversational Note Processing

- Agents can process any note in your vault
- Maintain multi-turn conversations within notes
- Automatic agent assignment via frontmatter
- Context-aware responses based on note content and conversation history

### 🛠️ Built-in Tools

Agents can use the following tools to interact with your vault:

#### File Operations

- **`read_note`**: Read the full text content of any note in the vault
- **`write_note`**: Create new notes with automatic parent directory creation. Returns error if file already exists
- **`modify_note`**: Replace the entire content of an existing note. Use `read_note` first to preserve existing content if needed
- **`delete_note`**: Permanently delete a note from the vault. Cannot be undone

#### Directory Operations

- **`list_dir`**: List all files and folders in a directory. Returns name, path, and type (file/folder) for each item
- **`create_folder`**: Create new folders with automatic parent directory creation. Returns error if folder already exists
- **`delete_folder`**: Permanently delete a folder and all its contents. Cannot be undone

#### External Tools

- **`web_search`**: Search the web for information using OpenAI's web search integration

### 📁 Workflow Automation

- **Inbox Folder**: Entry point for all work - both user notes and agent-generated chats start here
- **Processing Folder**: Notes automatically move here during agent processing, then return to Inbox when complete
- **Agent Folder**: Store all your agent instruction files
- Configurable folder paths in settings

### 🔄 Variable Interpolation

Both **agent instructions** and **user messages** support dynamic variable interpolation using `{{variableName}}` syntax.

**Available Variables:**

- `{{agentName}}`: Current agent name
- `{{date}}`, `{{time}}`, `{{datetime}}`: Timestamp information
- `{{vaultPath}}`, `{{vaultName}}`: Vault metadata
- `{{contextFile.name}}`, `{{contextFile.path}}`, `{{contextFile.basename}}`, `{{contextFile.folder}}`: Context file information
- `{{messageCount}}`: Number of messages in conversation (for chat notes)

**How it works:**

- **Agent instructions**: Variables in `systemMessage` and instruction text are interpolated when the agent runs
- **User messages**: Variables in your messages are automatically replaced with actual values before being sent to the agent and stored in the note

**Example user message:**

```markdown
Please summarize this and save it to {{contextFile.folder}}/summaries/{{contextFile.basename}}-summary.md

Today is {{date}}.
```

This gets interpolated to:

```markdown
Please summarize this and save it to Research/summaries/MyNote-summary.md

Today is 2026-01-07.
```

## Installation

### Manual Installation

```bash
# Clone the repository
git clone https://github.com/sciber/metatron-plugin.git

# Navigate to plugin directory
cd metatron-plugin/Obsidian\ Vault/.obsidian/plugins/metatron-plugin/

# Install dependencies
npm install

# Build the plugin
npm run build
```

## Configuration

### Plugin Settings

Navigate to Settings → Metatron Plugin:

1. **OpenAI API Key**: Your OpenAI API key (required)
2. **Agent Instructions Folder**: Path to folder containing agent files (default: `Meta/tron`)
3. **Inbox Folder**: Entry point for all notes - user notes and agent chats (default: `Inbox`)
4. **Processing Folder**: Temporary location for notes during agent processing (default: `Processing`)

### Creating an Agent

1. Create a markdown file in your Agent Instructions Folder (e.g., `Meta/tron/Summarizer.md`)
2. Add frontmatter configuration:

```markdown
---
type: ai-instructions
model: gpt-5-nano
systemMessage: You are a concise summarizer
tools:
  - read_note
  - write_note
---

Read the context file and create a concise summary highlighting key points.
Save the summary as a new note in the Research folder.
```

3. The agent will automatically appear in the agent selection modal

## Usage

### Running an Agent

**Method 1: Command Palette**

1. Open Command Palette (`Ctrl/Cmd + P`)
2. Run "Metatron Plugin: Run AI Agent"
3. Select an agent from the list
4. Agent processes the current note or starts a new chat

**Method 2: From a Note with Agent Assignment**

1. Add agent property to note frontmatter:
   ```yaml
   ---
   agent: Summarizer
   ---
   ```
2. Run "Run AI Agent" command
3. Agent automatically processes the note:
   - **First run**: Note content becomes the opening message
   - **Subsequent runs**: Continues the conversation with your new message

### Conversational Workflow

**Starting a conversation:**

- Assign an agent via frontmatter (`agent: AgentName`)
- Run the agent - your note content becomes the opening message
- Agent responds in a quote callout

**Continuing a conversation:**

1. Agent responds in quote callouts:

   ```markdown
   > [!quote] Agent Name
   > Agent response here
   ```

2. Add your reply below the agent's response
3. Run the agent again to continue the conversation
4. Agent maintains full conversation context and interpolates variables in your messages

### Example Use Cases

**Research Summarizer**

```markdown
---
type: ai-instructions
model: gpt-5-mini
systemMessage: You are a research analyst who creates clear, structured summaries
tools: [read_note, write_note]
---

Read research papers and create structured summaries with key findings.
```

**Translation Agent**

```markdown
---
type: ai-instructions
model: gpt-5.2
systemMessage: You are a professional translator maintaining tone, style, and cultural nuances
tools: [read_note, write_note]
---

Translate the context file to {{targetLanguage}} and save as {{contextFile.basename}}-{{langCode}}.md
```

**Knowledge Organizer**

```markdown
---
type: ai-instructions
model: gpt-5.2-pro
systemMessage: You are a knowledge architect who identifies conceptual relationships and optimal organizational structures
tools: [read_note, write_note, list_dir, create_folder]
---

Analyze notes in the Inbox and organize them into appropriate folders based on content.
```

## Development

### Project Structure

```
metatron-plugin/
├── main.ts           # Plugin entry point, settings UI
├── config.ts         # Type definitions and defaults
├── agents.ts         # Agent loading and execution logic
├── ai-chats.ts       # Chat note parsing and creation
├── tools.ts          # Tool definitions for agents
├── manifest.json     # Plugin metadata
└── tsconfig.json     # TypeScript configuration
```

### Key Components

- **`MetatronPlugin`**: Main plugin class handling initialization and commands
- **`loadAgents()`**: Scans agent folder and loads agent configurations
- **`runAgent()`**: Executes an agent with context and manages workflow
- **`parseAgentNote()`**: Parses conversation history from notes
- **`interpolateAgentConfig()`**: Replaces variables in agent instructions

### Building

```bash
npm run dev   # Development mode with watch
npm run build # Production build
```

## API Key Security

⚠️ **Important**: Your OpenAI API key is stored in `data.json` within the plugin directory. This file is gitignored by default. Never commit your API key to version control.

## Roadmap

### Metatron Framework Vision

Metatron unifies knowledge management and creation into a single workflow where **knowledge fuels creation, and creation generates knowledge**. The framework implements progressive formalization (note → zettel → MOC) with tag-based conceptual hierarchies, maintaining separate but interconnected PKM and Projects domains that share processing logic while enabling bidirectional insight flow between abstract understanding and concrete application.

**Core Development Goals:**

- [ ] Implement progressive formalization workflow (note → zettel → MOC transformation)
- [ ] Build dual-domain architecture separating PKM and Projects with shared processing logic
- [ ] Create tag-based conceptual hierarchy system with MOC-driven navigation
- [ ] Establish bidirectional knowledge-creation cycle with automatic insight extraction and promotion

## Contributing

Contributions are welcome! Please feel free to submit issues and pull requests.

## License

MIT License - see LICENSE file for details

## Author

**Sciber**  
GitHub: [@sciber](https://github.com/sciber)

## Acknowledgments

Built with:

- [Obsidian API](https://github.com/obsidianmd/obsidian-api)
- [Vercel AI SDK](https://sdk.vercel.ai/)
- [OpenAI](https://openai.com/)
