import * as vscode from 'vscode';
import { StorageManager } from './storageManager';

export interface RecentFile {
    uri: vscode.Uri;
    fileName: string;
    relativePath: string;
    lastAccessed: number;
    isFavorite: boolean;
}

export class FileTracker {
    private storageManager: StorageManager;
    private onDidChangeEmitter = new vscode.EventEmitter<void>();
    private editorChangeDisposable: vscode.Disposable | undefined;
    private trackingInProgress = new Set<string>();
    
    public readonly onDidChange = this.onDidChangeEmitter.event;

    constructor(context: vscode.ExtensionContext) {
        this.storageManager = new StorageManager(context);
        this.setupFileTracking();
    }

    private setupFileTracking(): void {
        // Track active editor changes
        this.editorChangeDisposable = vscode.window.onDidChangeActiveTextEditor(editor => {
            if (editor?.document) {
                this.trackFile(editor.document.uri);
            }
        });

        // Also track the initially open file
        if (vscode.window.activeTextEditor) {
            this.trackFile(vscode.window.activeTextEditor.document.uri);
        }
    }

    private async trackFile(uri: vscode.Uri): Promise<void> {
        // Only track file URIs (excluding untitled, non-file schemes, etc.)
        if (uri.scheme !== 'file') {
            return;
        }

        // Prevent race conditions by checking if already tracking this file
        const uriString = uri.toString();
        if (this.trackingInProgress.has(uriString)) {
            return;
        }
        this.trackingInProgress.add(uriString);

        try {
            const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);
            if (!workspaceFolder) {
                return; // Don't track files outside of workspace
            }

            const fileName = uri.fsPath.split(/[\\/]/).pop() || '';
            const relativePath = vscode.workspace.asRelativePath(uri);

            const recentFile: RecentFile = {
                uri,
                fileName,
                relativePath,
                lastAccessed: Date.now(),
                isFavorite: false
            };

            await this.storageManager.addRecentFile(recentFile);
            this.onDidChangeEmitter.fire();
        } finally {
            this.trackingInProgress.delete(uriString);
        }
    }

    public async getRecentFiles(): Promise<RecentFile[]> {
        return this.storageManager.getRecentFiles();
    }

    public async toggleFavorite(uri: vscode.Uri): Promise<void> {
        await this.storageManager.toggleFavorite(uri);
        this.onDidChangeEmitter.fire();
    }

    public async removeFile(uri: vscode.Uri): Promise<void> {
        await this.storageManager.removeFile(uri);
        this.onDidChangeEmitter.fire();
    }

    public async clearAll(): Promise<void> {
        await this.storageManager.clearAll();
        this.onDidChangeEmitter.fire();
    }

    public dispose(): void {
        this.onDidChangeEmitter.dispose();
        this.editorChangeDisposable?.dispose();
    }
}
