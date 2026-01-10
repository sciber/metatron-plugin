import { App, TFile, parseYaml, stringifyYaml } from "obsidian";
import { AgentConfig, MetatronSettings } from "./config";
import { interpolateText } from "./interpolation";

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AgentNote {
  agentName: string;
  messages: AiChatMessage[];
  lastUserMessage?: string;
  noteContent?: string;
}

export async function parseAgentNote(
  app: App,
  file: TFile,
): Promise<AgentNote | null> {
  const content = await app.vault.read(file);
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
  const match = content.match(frontmatterRegex);

  if (!match) {
    return null;
  }

  try {
    const frontmatter = parseYaml(match[1]);
    const body = match[2];

    // Check if note has agent property
    if (!frontmatter.agent) {
      return null;
    }

    // Parse conversation: quote callouts are assistant messages
    const sortedMessages: AiChatMessage[] = [];
    const calloutRegex = /> \[!quote\](?:\s+[^\n]*)?\n((?:> .*\n?)*)/g;
    let calloutMatch;
    while ((calloutMatch = calloutRegex.exec(body)) !== null) {
      const msgContent = calloutMatch[1]
        .split("\n")
        .map((line) => line.replace(/^> /, ""))
        .join("\n")
        .trim();
      if (msgContent) {
        sortedMessages.push({ role: "assistant", content: msgContent });
      }
    }

    // Extract note content (before first quote callout)
    const firstCalloutIndex = body.indexOf("> [!quote");
    const noteContent =
      firstCalloutIndex !== -1
        ? body.substring(0, firstCalloutIndex).trim()
        : body.trim();

    // Extract last user message if it exists (text after last callout)
    const lastCalloutIndex = body.lastIndexOf("> [!");
    let lastUserMessage: string | undefined;
    if (lastCalloutIndex !== -1) {
      const afterLastCallout = body.substring(lastCalloutIndex);
      const endOfCallout = afterLastCallout.indexOf("\n\n");
      if (endOfCallout !== -1) {
        lastUserMessage = afterLastCallout.substring(endOfCallout + 2).trim();
      }
    }

    return {
      agentName: frontmatter.agent,
      messages: sortedMessages,
      lastUserMessage,
      noteContent,
    };
  } catch (error) {
    console.error("Error parsing agent note:", error);
    return null;
  }
}

export async function createChatNote(
  app: App,
  settings: MetatronSettings,
  agent: AgentConfig,
  assistantResponse: string
): Promise<TFile> {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
  const filename = `${settings.inboxFolder}/${agent.name}-${timestamp}.md`;

  const frontmatter = {
    type: 'chat',
    agent: agent.name,
    created: new Date().toISOString()
  };

  let content = `---\n${stringifyYaml(frontmatter)}---\n\n`;
  content += `> [!quote] ${agent.name}\n`;
  content += assistantResponse.split('\n').map(line => `> ${line}`).join('\n');
  content += '\n\n';

  // Create parent directory if needed
  const folder = app.vault.getAbstractFileByPath(settings.inboxFolder);
  if (!folder) {
    await app.vault.createFolder(settings.inboxFolder);
  }

  return await app.vault.create(filename, content);
}

export async function appendAgentResponse(
  app: App,
  file: TFile,
  agentName: string,
  assistantResponse: string,
  preserveAgentProperty?: boolean
): Promise<void> {
  const content = await app.vault.read(file);
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
  const match = content.match(frontmatterRegex);

  let newContent: string;

  if (!match) {
    // No frontmatter - create it with agent property (unless preserving)
    const frontmatter: any = {};
    if (!preserveAgentProperty) {
      frontmatter.agent = agentName;
    }
    newContent = `---\n${stringifyYaml(frontmatter)}---\n${content}`;
    newContent = newContent.trimEnd() + "\n\n";
    newContent += `> [!quote] ${agentName}\n`;
    newContent += assistantResponse
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    newContent += "\n\n";
    await app.vault.modify(file, newContent);
    return;
  }

  let frontmatter: any;
  try {
    frontmatter = parseYaml(match[1]);
  } catch (error) {
    console.error("Error parsing frontmatter:", error);
    return;
  }

  // Set agent property if missing (unless preserving)
  if (!frontmatter.agent && !preserveAgentProperty) {
    frontmatter.agent = agentName;
    const body = match[2];
    newContent = `---\n${stringifyYaml(frontmatter)}---\n${body}`;
    newContent = newContent.trimEnd() + "\n\n";
    newContent += `> [!quote] ${agentName}\n`;
    newContent += assistantResponse
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    newContent += "\n\n";
    await app.vault.modify(file, newContent);
  } else {
    // Agent property already exists
    // Update it only if not preserving
    if (!preserveAgentProperty && frontmatter.agent !== agentName) {
      frontmatter.agent = agentName;
      const body = match[2];
      newContent = `---\n${stringifyYaml(frontmatter)}---\n${body}`;
      newContent = newContent.trimEnd() + "\n\n";
    } else {
      // Just append response without modifying frontmatter
      newContent = content.trimEnd() + "\n\n";
    }
    newContent += `> [!quote] ${agentName}\n`;
    newContent += assistantResponse
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    newContent += "\n\n";
    await app.vault.modify(file, newContent);
  }
}

export async function buildAgentPrompt(
  agentConfig: AgentConfig,
  agentNote: AgentNote,
  variables: Record<string, string>
): Promise<string> {
  let prompt = agentConfig.instruction + "\n\n";

  // Include note content as context
  if (agentNote.noteContent) {
    prompt += `Note content:\n${agentNote.noteContent}\n\n`;
  }

  // Include conversation history
  if (agentNote.messages.length > 0) {
    prompt += "Previous conversation:\n\n";
    for (const msg of agentNote.messages) {
      if (msg.role === "user") {
        const interpolatedContent = interpolateText(msg.content, variables);
        prompt += `User: ${interpolatedContent}\n\n`;
      } else {
        prompt += `Assistant (${agentNote.agentName}): ${msg.content}\n\n`;
      }
    }
  }

  // Include last user message with interpolation
  if (agentNote.lastUserMessage) {
    const interpolatedMessage = interpolateText(agentNote.lastUserMessage, variables);
    prompt += `User: ${interpolatedMessage}`;
  }

  return prompt;
}
