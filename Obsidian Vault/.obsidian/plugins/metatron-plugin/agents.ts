import { App, Notice, TFile, TFolder, parseYaml } from 'obsidian';
import { createOpenAI } from '@ai-sdk/openai';
import { ToolLoopAgent, stepCountIs } from 'ai';
import { AgentConfig, MetatronSettings } from './config';
import { getTools } from './tools';
import { parseAgentNote, createChatNote, appendAgentResponse, buildAgentPrompt } from './ai-chats';

export async function loadAgents(app: App, settings: MetatronSettings): Promise<AgentConfig[]> {
	const agents: AgentConfig[] = [];
	const agentFolderPath = settings.agentFolder;
	const agentFolder = app.vault.getAbstractFileByPath(agentFolderPath);

	if (!(agentFolder instanceof TFolder)) {
		return agents;
	}

	const files = agentFolder.children.filter(f => f instanceof TFile && f.extension === 'md') as TFile[];

	for (const file of files) {
		try {
			const content = await app.vault.read(file);
			const { frontmatter, instruction } = parseFrontmatter(content);
			
			// Only load files with type: ai-instructions
			if (frontmatter?.type !== 'ai-instructions') {
				continue;
			}
			
			const agentName = file.basename;
			agents.push({
				name: agentName,
				filePath: file.path,
				modelId: frontmatter?.model || 'gpt-5-nano',
				systemMessage: frontmatter?.systemMessage,
				tools: frontmatter?.tools || [],
				instruction: instruction
			});
		} catch (error) {
			console.error(`Error loading agent ${file.path}:`, error);
		}
	}

	return agents;
}

export function parseFrontmatter(content: string): { frontmatter: any, instruction: string } {
	const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
	const match = content.match(frontmatterRegex);

	if (match) {
		try {
			const frontmatter = parseYaml(match[1]);
			const instruction = match[2].trim();
			return { frontmatter, instruction };
		} catch (error) {
			console.error('Error parsing frontmatter:', error);
		}
	}

	return { frontmatter: null, instruction: content.trim() };
}

function interpolateAgentConfig(
	agent: AgentConfig,
	app: App,
	contextFile?: TFile,
	isAiChat?: boolean,
	messageCount?: number
): { agent: AgentConfig; variables: Record<string, string> } {
	const variables: Record<string, string> = {
		agentName: agent.name,
		date: new Date().toISOString().split('T')[0],
		time: new Date().toTimeString().split(' ')[0],
		datetime: new Date().toISOString(),
		vaultPath: (app.vault.adapter as any).basePath || '',
		vaultName: app.vault.getName(),
	};

	if (contextFile) {
		variables['contextFile.name'] = contextFile.name;
		variables['contextFile.path'] = contextFile.path;
		variables['contextFile.basename'] = contextFile.basename;
		variables['contextFile.folder'] = contextFile.parent?.path || '';
	}

	if (isAiChat && messageCount !== undefined) {
		variables['messageCount'] = String(messageCount);
	}

	const interpolate = (text: string): string => {
		return text.replace(/\{\{(\w+(?:\.\w+)?)\}\}/g, (match, key) => {
			return variables[key] || match;
		});
	};

	const systemMessage = agent.systemMessage ? interpolate(agent.systemMessage) : agent.systemMessage;

	console.log(">>> systemMessage:")
	console.log(systemMessage)
	console.log("<<<")

	return {
		agent: {
			...agent,
			systemMessage: systemMessage,
			instruction: interpolate(agent.instruction)
		},
		variables
	};
}

export async function runAgent(
	app: App,
	settings: MetatronSettings,
	agent: AgentConfig,
	contextFile?: TFile
) {
	if (!settings.openaiApiKey) {
		new Notice('Please set your OpenAI API Key in the settings.');
		return;
	}

	new Notice(`Running agent: ${agent.name}...`);

	try {
		let prompt: string;
		let targetFile: TFile | undefined;
		let movedToProcessing = false;

		if (contextFile) {
			// Move to Processing folder FIRST, before any interpolation
			if (contextFile.parent?.path === settings.inboxFolder) {
				const processingFolder = app.vault.getAbstractFileByPath(settings.processingFolder);
				if (!processingFolder) {
					await app.vault.createFolder(settings.processingFolder);
				}
				
				const newPath = `${settings.processingFolder}/${contextFile.name}`;
				await app.fileManager.renameFile(contextFile, newPath);
				contextFile = app.vault.getAbstractFileByPath(newPath) as TFile;
				movedToProcessing = true;
				
				// Find and open next note in Inbox
				const inboxFolder = app.vault.getAbstractFileByPath(settings.inboxFolder);
				if (inboxFolder instanceof TFolder) {
					const inboxFiles = inboxFolder.children.filter(f => f instanceof TFile && f.extension === 'md') as TFile[];
					if (inboxFiles.length > 0) {
						await app.workspace.getLeaf().openFile(inboxFiles[0]);
					}
				}
			}
			
			// Try to parse as agent note
			const agentNote = await parseAgentNote(app, contextFile);
			
			if (agentNote) {
				// Note has agent property - check if it matches or needs update
				if (agentNote.agentName !== agent.name) {
					new Notice(`Note is assigned to ${agentNote.agentName}, but you invoked ${agent.name}. Switching agent...`);
				}
				
				if (agentNote.lastUserMessage) {
					// Continue conversation
					// Interpolate agent config
					const { agent: interpolatedAgent, variables } = interpolateAgentConfig(agent, app, contextFile, true, agentNote.messages.length);
					agent = interpolatedAgent;
					
					// Interpolate user message and replace it in the note
					const { interpolateText } = await import('./ai-chats');
					const interpolatedUserMessage = interpolateText(agentNote.lastUserMessage, variables);
					
					// Only replace if interpolation actually changed something
					if (interpolatedUserMessage !== agentNote.lastUserMessage) {
						const currentContent = await app.vault.read(contextFile);
						const updatedContent = currentContent.replace(agentNote.lastUserMessage, interpolatedUserMessage);
						await app.vault.modify(contextFile, updatedContent);
						agentNote.lastUserMessage = interpolatedUserMessage;
					}
					
					prompt = await buildAgentPrompt(agent, agentNote, variables);
					targetFile = contextFile;
				} else {
					// No new user message - treat note content as opening message
					const { agent: interpolatedAgent, variables } = interpolateAgentConfig(agent, app, contextFile, true, agentNote.messages.length);
					agent = interpolatedAgent;
					
					if (agentNote.noteContent) {
						prompt = agent.instruction + `\n\nNote content:\n${agentNote.noteContent}`;
					} else {
						prompt = agent.instruction;
					}
					targetFile = contextFile;
				}
			} else {
				// Note doesn't have agent property - treat as regular note, will set agent property when appending
				const content = await app.vault.read(contextFile);
				
				// Interpolate agent config
				const { agent: interpolatedAgent, variables } = interpolateAgentConfig(agent, app, contextFile, false);
				agent = interpolatedAgent;
				prompt = agent.instruction + `\n\nNote content:\n${content}`;
				targetFile = contextFile;
			}
		} else {
			// No context file - will create new chat note
			const { agent: interpolatedAgent, variables } = interpolateAgentConfig(agent, app);
			agent = interpolatedAgent;
			prompt = agent.instruction;
		}

		const openaiProvider = createOpenAI({
			apiKey: settings.openaiApiKey,
		});

		const tools = getTools(app, agent.tools || []);

		const agentInstance = new ToolLoopAgent({
			model: openaiProvider(agent.modelId || 'gpt-5-nano'),
			instructions: agent.systemMessage || 'You are a helpful assistant.',
			tools: tools,
			stopWhen: stepCountIs(20),
		});

		console.log(">>> Prompt:")
		console.log(prompt)
		console.log("<<<")

		const result = await agentInstance.generate({
			prompt: prompt,
		});

		// Append response to note or create new chat
		if (targetFile) {
			// Append to existing note
			await appendAgentResponse(app, targetFile, agent.name, result.text);
			
			// Move back to Inbox if it was moved to Processing
			if (movedToProcessing && targetFile.parent?.path === settings.processingFolder) {
				const inboxFolder = app.vault.getAbstractFileByPath(settings.inboxFolder);
				if (!inboxFolder) {
					await app.vault.createFolder(settings.inboxFolder);
				}
				
				const newPath = `${settings.inboxFolder}/${targetFile.name}`;
				await app.fileManager.renameFile(targetFile, newPath);
				targetFile = app.vault.getAbstractFileByPath(newPath) as TFile;
			}
			
			new Notice(`Note updated: ${targetFile.basename}`);
		} else {
			// Create new chat note
			const newChat = await createChatNote(app, settings, agent, result.text);
			new Notice(`Chat created: ${newChat.basename}`);
			await app.workspace.getLeaf().openFile(newChat);
		}

		console.log('Agent result:', { text: result.text, toolCalls: result.toolCalls, toolResults: result.toolResults });
	} catch (error) {
		console.error('Error running agent:', error);
		new Notice('Error running agent. Check console for details.');
	}
}
