import { App, Notice, Plugin, PluginSettingTab, Setting, FuzzySuggestModal } from 'obsidian';
import { MetatronSettings, DEFAULT_SETTINGS, AgentConfig } from './config';
import { loadAgents, runAgent } from './agents';
import { parseAgentNote } from './ai-chats';

export default class MetatronPlugin extends Plugin {
	settings!: MetatronSettings;

	async onload() {
		await this.loadSettings();

		this.addSettingTab(new MetatronSettingTab(this.app, this));

		this.addCommand({
			id: 'run-ai-agent',
			name: 'Run AI Agent',
			callback: async () => {
				const activeFile = this.app.workspace.getActiveFile();

				// Check if active file has an agent assigned
				if (activeFile) {
					const agentNote = await parseAgentNote(this.app, activeFile);
					if (agentNote) {
						// File has agent property - load that agent and run
						const agents = await loadAgents(this.app, this.settings);
						const agent = agents.find(a => a.name === agentNote.agentName);
						if (agent) {
							await runAgent(this.app, this.settings, agent, activeFile);
							return;
						} else {
							new Notice(`Agent "${agentNote.agentName}" not found in ${this.settings.agentFolder}`);
							return;
						}
					}
				}

				// No agent assigned - show agent selection modal
				const agents = await loadAgents(this.app, this.settings);
				if (agents.length === 0) {
					new Notice(`No agents found in ${this.settings.agentFolder}`);
					return;
				}

				new AgentSuggestModal(this.app, agents, async (agent) => {
					await runAgent(this.app, this.settings, agent, activeFile || undefined);
				}).open();
			}
		});
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

}

class MetatronSettingTab extends PluginSettingTab {
	plugin: MetatronPlugin;

	constructor(app: App, plugin: MetatronPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('OpenAI API Key')
			.setDesc('Enter your OpenAI API Key')
			.addText(text => text
				.setPlaceholder('sk-...')
				.setValue(this.plugin.settings.openaiApiKey)
				.onChange(async (value) => {
					this.plugin.settings.openaiApiKey = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Agent Instructions Folder')
			.setDesc('Path to the folder containing agent instruction files (relative to vault root)')
			.addText(text => text
				.setPlaceholder('Meta/tron')
				.setValue(this.plugin.settings.agentFolder)
				.onChange(async (value) => {
					this.plugin.settings.agentFolder = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Inbox Folder')
			.setDesc('Path to the folder for incoming AI chat notes (relative to vault root)')
			.addText(text => text
				.setPlaceholder('Inbox')
				.setValue(this.plugin.settings.inboxFolder)
				.onChange(async (value) => {
					this.plugin.settings.inboxFolder = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Processing Folder')
			.setDesc('Path to the folder for AI chats being processed by agents (relative to vault root)')
			.addText(text => text
				.setPlaceholder('Processing')
				.setValue(this.plugin.settings.processingFolder)
				.onChange(async (value) => {
					this.plugin.settings.processingFolder = value;
					await this.plugin.saveSettings();
				}));
	}
}

class AgentSuggestModal extends FuzzySuggestModal<AgentConfig> {
	agents: AgentConfig[];
	onSelect: (agent: AgentConfig) => void;

	constructor(app: App, agents: AgentConfig[], onSelect: (agent: AgentConfig) => void) {
		super(app);
		this.agents = agents;
		this.onSelect = onSelect;
	}

	getItems(): AgentConfig[] {
		return this.agents;
	}

	getItemText(agent: AgentConfig): string {
		return agent.name;
	}

	onChooseItem(agent: AgentConfig, evt: MouseEvent | KeyboardEvent): void {
		this.onSelect(agent);
	}
}
