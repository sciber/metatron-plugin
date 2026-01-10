export interface MetatronSettings {
	openaiApiKey: string;
	agentFolder: string;
	inboxFolder: string;
	processingFolder: string;
}

export const DEFAULT_SETTINGS: MetatronSettings = {
	openaiApiKey: '',
	agentFolder: 'Meta/Agents',
	inboxFolder: 'Inbox',
	processingFolder: 'Processing'
}

export interface AgentConfig {
	name: string;
	filePath: string;
	modelId?: string;
	systemMessage?: string;
	tools?: string[];
	instruction: string;
}
