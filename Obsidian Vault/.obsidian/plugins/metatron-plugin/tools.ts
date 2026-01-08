import { App, TFile, TFolder } from 'obsidian';
import { tool } from 'ai';
import { openai } from '@ai-sdk/openai'
import { z } from 'zod';

export function getTools(app: App, toolNames: string[]) {
	const availableTools: Record<string, any> = {
		write_note: tool({
			description: 'Write content to a new note in the vault. Automatically creates parent directories if they do not exist. Use .md extension for markdown files.',
			inputSchema: z.object({
				path: z.string().describe('Path where to create the note (relative to vault root, e.g., "Research/Summary.md")'),
				content: z.string().describe('Content to write to the note')
			}),
			execute: async ({ path, content }: { path: string; content: string }) => {
				try {
					const file = app.vault.getAbstractFileByPath(path);
					if (file instanceof TFile) {
						return { success: false, error: 'File already exists', path: undefined };
					}
					
					// Create parent directories if they don't exist
					const pathParts = path.split('/');
					if (pathParts.length > 1) {
						const folderPath = pathParts.slice(0, -1).join('/');
						const folder = app.vault.getAbstractFileByPath(folderPath);
						if (!folder) {
							await app.vault.createFolder(folderPath);
						}
					}
					
					await app.vault.create(path, content);
					return { success: true, path, error: undefined };
				} catch (error) {
					return { success: false, error: String(error), path: undefined };
				}
			}
		}),
		create_folder: tool({
			description: 'Create a new folder in the vault. Creates parent directories if needed. Use this before writing notes to new folders if you want explicit control.',
			inputSchema: z.object({
				path: z.string().describe('Folder path to create (relative to vault root, e.g., "Research/Datasets")')
			}),
			execute: async ({ path }: { path: string }) => {
				try {
					const folder = app.vault.getAbstractFileByPath(path);
					if (folder instanceof TFolder) {
						return { success: false, error: 'Folder already exists', path: undefined };
					}
					await app.vault.createFolder(path);
					return { success: true, path, error: undefined };
				} catch (error) {
					return { success: false, error: String(error), path: undefined };
				}
			}
		}),
		list_dir: tool({
			description: 'List files and folders in a directory. Returns name, path, and type (file/folder) for each item.',
			inputSchema: z.object({
				path: z.string().describe('Directory path to list (relative to vault root, use empty string "" for root)')
			}),
			execute: async ({ path }: { path: string }) => {
				try {
					const folder = path ? app.vault.getAbstractFileByPath(path) : app.vault.getRoot();
					if (!(folder instanceof TFolder)) {
						return { success: false, error: 'Not a folder', items: undefined };
					}
					const items = folder.children.map(child => ({
						name: child.name,
						path: child.path,
						type: child instanceof TFolder ? 'folder' : 'file'
					}));
					return { success: true, items, error: undefined };
				} catch (error) {
					return { success: false, error: String(error), items: undefined };
				}
			}
		}),
		read_note: tool({
			description: 'Read the content of a note. Returns the full text content of the file.',
			inputSchema: z.object({
				path: z.string().describe('Path to the note to read (relative to vault root, e.g., "Inbox/Note.md")')
			}),
			execute: async ({ path }: { path: string }) => {
				try {
					const file = app.vault.getAbstractFileByPath(path);
					if (!(file instanceof TFile)) {
						return { success: false, error: 'File not found', content: undefined };
					}
					const content = await app.vault.read(file);
					return { success: true, content, error: undefined };
				} catch (error) {
					return { success: false, error: String(error), content: undefined };
				}
			}
		}),
		modify_note: tool({
			description: 'Modify the content of an existing note. Completely replaces the file content. Use read_note first to preserve existing content if needed.',
			inputSchema: z.object({
				path: z.string().describe('Path to the note to modify (relative to vault root, e.g., "Research/Summary.md")'),
				content: z.string().describe('New content that will replace the entire file')
			}),
			execute: async ({ path, content }: { path: string; content: string }) => {
				try {
					const file = app.vault.getAbstractFileByPath(path);
					if (!(file instanceof TFile)) {
						return { success: false, error: 'File not found', path: undefined };
					}
					await app.vault.modify(file, content);
					return { success: true, path, error: undefined };
				} catch (error) {
					return { success: false, error: String(error), path: undefined };
				}
			}
		}),
		delete_note: tool({
			description: 'Delete a note from the vault. This action is permanent and cannot be undone.',
			inputSchema: z.object({
				path: z.string().describe('Path to the note to delete (relative to vault root, e.g., "Archive/OldNote.md")')
			}),
			execute: async ({ path }: { path: string }) => {
				try {
					const file = app.vault.getAbstractFileByPath(path);
					if (!(file instanceof TFile)) {
						return { success: false, error: 'File not found', path: undefined };
					}
					await app.vault.delete(file);
					return { success: true, path, error: undefined };
				} catch (error) {
					return { success: false, error: String(error), path: undefined };
				}
			}
		}),
		delete_folder: tool({
			description: 'Delete a folder and all its contents from the vault. This action is permanent and cannot be undone. Use with caution.',
			inputSchema: z.object({
				path: z.string().describe('Folder path to delete (relative to vault root, e.g., "Archive/Old")')
			}),
			execute: async ({ path }: { path: string }) => {
				try {
					const folder = app.vault.getAbstractFileByPath(path);
					if (!(folder instanceof TFolder)) {
						return { success: false, error: 'Folder not found', path: undefined };
					}
					await app.vault.delete(folder, true);
					return { success: true, path, error: undefined };
				} catch (error) {
					return { success: false, error: String(error), path: undefined };
				}
			}
		}),
		web_search: openai.tools.webSearch({
			searchContextSize: 'low',
		})
	};

	const tools: Record<string, any> = {};
	for (const toolName of toolNames) {
		if (availableTools[toolName]) {
			tools[toolName] = availableTools[toolName];
		}
	}

	return tools;
}
