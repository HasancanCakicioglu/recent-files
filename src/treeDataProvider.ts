import * as vscode from 'vscode';
import * as path from 'path';
import { RecentFile, FileTracker } from './fileTracker';

export class RecentFilesTreeItem extends vscode.TreeItem {
    constructor(
        public readonly recentFile: RecentFile,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        // Add star before filename - this will always be visible
        const starSymbol = recentFile.isFavorite ? '★' : '☆';
        super(`${starSymbol} ${recentFile.fileName}`, collapsibleState);
        
        this.tooltip = recentFile.relativePath;
        // Only show path if it's different from filename (to avoid duplication)
        this.description = recentFile.relativePath !== recentFile.fileName ? recentFile.relativePath : undefined;
        
        // Main command - to open file (when label is clicked)
        this.command = {
            command: 'recent-files.openFile',
            title: 'Open File',
            arguments: [recentFile.uri]
        };

        this.resourceUri = recentFile.uri;
        
        // Set context value
        this.setContextValue();
    }

    private setContextValue(): void {
        // Set context value - no more inline actions, star click will work directly
        if (this.recentFile.isFavorite) {
            this.contextValue = 'favoriteRecentFile';
        } else {
            this.contextValue = 'recentFile';
        }
    }






}

export class RecentFilesTreeDataProvider implements vscode.TreeDataProvider<RecentFilesTreeItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<RecentFilesTreeItem | undefined | null | void> = new vscode.EventEmitter<RecentFilesTreeItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<RecentFilesTreeItem | undefined | null | void> = this._onDidChangeTreeData.event;



    constructor(private fileTracker: FileTracker) {
        // Listen to file tracker changes
        this.fileTracker.onDidChange(() => {
            this.refresh();
        });
    }

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    getTreeItem(element: RecentFilesTreeItem): vscode.TreeItem {
        return element;
    }

    async getChildren(element?: RecentFilesTreeItem): Promise<RecentFilesTreeItem[]> {
        if (!element) {
            // Root level - recent files list
            const recentFiles = await this.fileTracker.getRecentFiles();
            
            if (recentFiles.length === 0) {
                // Placeholder item for empty state
                const emptyItem = new vscode.TreeItem('📝 No recent files yet', vscode.TreeItemCollapsibleState.None);
                emptyItem.description = 'Open some files to see them here';
                emptyItem.tooltip = 'Recent files will appear here as you open them';
                emptyItem.contextValue = 'emptyState';
                emptyItem.iconPath = new vscode.ThemeIcon('files');
                return [emptyItem as RecentFilesTreeItem];
            }

            return recentFiles.map(file => 
                new RecentFilesTreeItem(file, vscode.TreeItemCollapsibleState.None)
            );
        }
        
        return [];
    }

    async getParent(element: RecentFilesTreeItem): Promise<RecentFilesTreeItem | null> {
        return null; // Flat list, no parent
    }
}
