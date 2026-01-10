import { App, TFile } from 'obsidian';
import { AgentConfig } from './config';

export interface InterpolationContext {
	app: App;
	contextFile?: TFile;
	agentName?: string;
	isAiChat?: boolean;
	messageCount?: number;
}

export function buildVariables(context: InterpolationContext): Record<string, string> {
	const variables: Record<string, string> = {
		date: new Date().toISOString().split('T')[0],
		time: new Date().toTimeString().split(' ')[0],
		datetime: new Date().toISOString(),
		vaultPath: (context.app.vault.adapter as any).basePath || '',
		vaultName: context.app.vault.getName(),
	};

	if (context.agentName) {
		variables['agentName'] = context.agentName;
	}

	if (context.contextFile) {
		variables['contextFile.name'] = context.contextFile.name;
		variables['contextFile.path'] = context.contextFile.path;
		variables['contextFile.basename'] = context.contextFile.basename;
		variables['contextFile.folder'] = context.contextFile.parent?.path || '';
	}

	if (context.isAiChat && context.messageCount !== undefined) {
		variables['messageCount'] = String(context.messageCount);
	}

	return variables;
}

export function interpolateText(text: string, variables: Record<string, string>): string {
	return text.replace(/\{\{(\w+(?:\.\w+)?)\}\}/g, (match, key) => {
		return variables[key] || match;
	});
}

export function interpolateAgentConfig(
	agent: AgentConfig,
	variables: Record<string, string>
): AgentConfig {
	const systemMessage = agent.systemMessage ? interpolateText(agent.systemMessage, variables) : agent.systemMessage;
	const instruction = interpolateText(agent.instruction, variables);

	return {
		...agent,
		systemMessage,
		instruction
	};
}
