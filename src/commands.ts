import * as vscode from 'vscode';
import { FileTracker } from './fileTracker';
import { RecentFilesTreeDataProvider } from './treeDataProvider';

export class CommandManager {
    constructor(
        private context: vscode.ExtensionContext,
        private fileTracker: FileTracker,
        private treeDataProvider: RecentFilesTreeDataProvider
    ) {
        this.registerCommands();
    }

    private registerCommands(): void {
        // File opening command
        const openFileCommand = vscode.commands.registerCommand(
            'recent-files.openFile',
            this.openFile.bind(this)
        );

        // Favorite toggle command
        const toggleFavoriteCommand = vscode.commands.registerCommand(
            'recent-files.toggleFavorite',
            this.toggleFavorite.bind(this)
        );

        // File removal command
        const removeFileCommand = vscode.commands.registerCommand(
            'recent-files.removeFile',
            this.removeFile.bind(this)
        );

        // Clear all command
        const clearAllCommand = vscode.commands.registerCommand(
            'recent-files.clearAll',
            this.clearAll.bind(this)
        );

        // Refresh command
        const refreshCommand = vscode.commands.registerCommand(
            'recent-files.refresh',
            this.refresh.bind(this)
        );

        // Add to favorites command
        const addToFavoritesCommand = vscode.commands.registerCommand(
            'recent-files.addToFavorites',
            this.addToFavorites.bind(this)
        );

        // Remove from favorites command
        const removeFromFavoritesCommand = vscode.commands.registerCommand(
            'recent-files.removeFromFavorites',
            this.removeFromFavorites.bind(this)
        );

        // Click handler command
        const handleItemClickCommand = vscode.commands.registerCommand(
            'recent-files.handleItemClick',
            this.handleItemClick.bind(this)
        );

        // Register to context
        this.context.subscriptions.push(
            openFileCommand,
            toggleFavoriteCommand,
            removeFileCommand,
            clearAllCommand,
            refreshCommand,
            addToFavoritesCommand,
            removeFromFavoritesCommand,
            handleItemClickCommand
        );
    }

    private async openFile(uri: vscode.Uri): Promise<void> {
        try {
            // Check if file exists
            await vscode.workspace.fs.stat(uri);
            
            // Open the file
            const document = await vscode.workspace.openTextDocument(uri);
            await vscode.window.showTextDocument(document, {
                preview: false,
                preserveFocus: false
            });
        } catch (error) {
            // File not found, ask user and remove from list
            const action = await vscode.window.showWarningMessage(
                `File not found: ${uri.fsPath}`,
                'Remove from List',
                'Cancel'
            );
            
            if (action === 'Remove from List') {
                await this.fileTracker.removeFile(uri);
            }
        }
    }

    private async toggleFavorite(uri?: vscode.Uri): Promise<void> {
        if (!uri) {
            // Mark active editor file as favorite
            const activeEditor = vscode.window.activeTextEditor;
            if (!activeEditor) {
                vscode.window.showWarningMessage('No active file found.');
                return;
            }
            uri = activeEditor.document.uri;
        }

        await this.fileTracker.toggleFavorite(uri);
    }

    private async removeFile(uri?: vscode.Uri): Promise<void> {
        if (!uri) {
            vscode.window.showWarningMessage('No file specified for removal.');
            return;
        }

        const recentFiles = await this.fileTracker.getRecentFiles();
        const file = recentFiles.find(f => f.uri.fsPath === uri!.fsPath);
        
        if (file) {
            const action = await vscode.window.showWarningMessage(
                `Are you sure you want to remove "${file.fileName}" from the recent files list?`,
                'Yes',
                'No'
            );
            
            if (action === 'Yes') {
                await this.fileTracker.removeFile(uri);
                vscode.window.showInformationMessage(`${file.fileName} removed from list.`);
            }
        }
    }

    private async clearAll(): Promise<void> {
        const action = await vscode.window.showWarningMessage(
            'Are you sure you want to clear all recent files?',
            'Yes',
            'No'
        );
        
        if (action === 'Yes') {
            await this.fileTracker.clearAll();
            vscode.window.showInformationMessage('All recent files cleared.');
        }
    }

    private refresh(): void {
        this.treeDataProvider.refresh();
        vscode.window.showInformationMessage('Recent files list refreshed.');
    }

    private async addToFavorites(item: any): Promise<void> {
        if (item?.recentFile) {
            await this.fileTracker.toggleFavorite(item.recentFile.uri);
        }
    }

    private async removeFromFavorites(item: any): Promise<void> {
        if (item?.recentFile) {
            await this.fileTracker.toggleFavorite(item.recentFile.uri);
        }
    }

    private async handleItemClick(recentFile: any): Promise<void> {
        // Normally open the file
        // This is a simple implementation - in the future, star/file clicks could be distinguished based on mouse position
        await this.openFile(recentFile.uri);
    }
}
