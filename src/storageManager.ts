import * as vscode from 'vscode';
import { RecentFile } from './fileTracker';

export class StorageManager {
    private context: vscode.ExtensionContext;
    private readonly STORAGE_KEY = 'recentFiles';
    private readonly MAX_RECENT_FILES = 50;

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
    }

    public async addRecentFile(file: RecentFile): Promise<void> {
        const recentFiles = await this.getRecentFiles();
        
        // Remove if the same file already exists
        const filteredFiles = recentFiles.filter(f => f.uri.fsPath !== file.uri.fsPath);
        
        // Preserve favorites
        const existingFile = recentFiles.find(f => f.uri.fsPath === file.uri.fsPath);
        if (existingFile?.isFavorite) {
            file.isFavorite = true;
        }
        
        // Add to the beginning
        filteredFiles.unshift(file);
        
        // Limit maximum file count
        if (filteredFiles.length > this.MAX_RECENT_FILES) {
            filteredFiles.splice(this.MAX_RECENT_FILES);
        }
        
        await this.saveRecentFiles(filteredFiles);
    }

    public async getRecentFiles(): Promise<RecentFile[]> {
        const workspaceKey = this.getWorkspaceKey();
        if (!workspaceKey) {
            return [];
        }

        const stored = this.context.workspaceState.get<any[]>(`${this.STORAGE_KEY}_${workspaceKey}`, []);
        
        // Convert stored data to RecentFile object
        const recentFiles: RecentFile[] = stored.map(item => ({
            uri: vscode.Uri.parse(item.uriString || item.uri?.toString()),
            fileName: item.fileName,
            relativePath: item.relativePath,
            lastAccessed: item.lastAccessed,
            isFavorite: item.isFavorite || false
        }));

        // Sort favorites first, then by date
        return recentFiles.sort((a, b) => {
            if (a.isFavorite && !b.isFavorite) {
                return -1;
            }
            if (!a.isFavorite && b.isFavorite) {
                return 1;
            }
            return b.lastAccessed - a.lastAccessed;
        });
    }

    public async toggleFavorite(uri: vscode.Uri): Promise<void> {
        const recentFiles = await this.getRecentFiles();
        const file = recentFiles.find(f => f.uri.fsPath === uri.fsPath);
        
        if (file) {
            file.isFavorite = !file.isFavorite;
            await this.saveRecentFiles(recentFiles);
        }
    }

    public async removeFile(uri: vscode.Uri): Promise<void> {
        const recentFiles = await this.getRecentFiles();
        const filteredFiles = recentFiles.filter(f => f.uri.fsPath !== uri.fsPath);
        await this.saveRecentFiles(filteredFiles);
    }

    public async clearAll(): Promise<void> {
        await this.saveRecentFiles([]);
    }

    public async setRecentFiles(files: RecentFile[]): Promise<void> {
        await this.saveRecentFiles(files);
    }

    private async saveRecentFiles(files: RecentFile[]): Promise<void> {
        const workspaceKey = this.getWorkspaceKey();
        if (!workspaceKey) {
            return;
        }

        // Serialize URI object
        const serialized = files.map(file => ({
            uriString: file.uri.toString(),
            fileName: file.fileName,
            relativePath: file.relativePath,
            lastAccessed: file.lastAccessed,
            isFavorite: file.isFavorite
        }));

        await this.context.workspaceState.update(`${this.STORAGE_KEY}_${workspaceKey}`, serialized);
    }

    private getWorkspaceKey(): string | undefined {
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            return undefined;
        }
        
        // Use workspace path as unique key
        return Buffer.from(workspaceFolder.uri.fsPath).toString('base64');
    }
}
