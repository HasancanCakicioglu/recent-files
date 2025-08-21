import * as vscode from 'vscode';
import { FileTracker } from './fileTracker';
import { RecentFilesTreeDataProvider } from './treeDataProvider';
import { CommandManager } from './commands';

let fileTracker: FileTracker;
let treeDataProvider: RecentFilesTreeDataProvider;
let commandManager: CommandManager;
let treeView: vscode.TreeView<any>;

export function activate(context: vscode.ExtensionContext) {
    try {
        // Initialize FileTracker
        fileTracker = new FileTracker(context);
        
        // Create Tree Data Provider
        treeDataProvider = new RecentFilesTreeDataProvider(fileTracker);
        
        // Register Tree View
        treeView = vscode.window.createTreeView('recentFilesExplorer', {
            treeDataProvider: treeDataProvider,
            showCollapseAll: false,
            canSelectMany: false
        });
        
        // Initialize Command Manager
        commandManager = new CommandManager(context, fileTracker, treeDataProvider);
        
    } catch (error) {
        vscode.window.showErrorMessage(`Recent Files extension failed to activate: ${error}`);
    }
    
    // Additional registrations for context menu commands
    context.subscriptions.push(
        treeView,
        fileTracker,
        
        // Context menu commands
        vscode.commands.registerCommand('recent-files.toggleFavoriteFromContext', async (item) => {
            if (item?.recentFile) {
                await fileTracker.toggleFavorite(item.recentFile.uri);
            }
        }),
        
        vscode.commands.registerCommand('recent-files.removeFileFromContext', async (item) => {
            if (item?.recentFile) {
                await fileTracker.removeFile(item.recentFile.uri);
            }
        }),
        
        // Global commands
        vscode.commands.registerCommand('recent-files.toggleFavoriteActive', async () => {
            const activeEditor = vscode.window.activeTextEditor;
            if (activeEditor) {
                await fileTracker.toggleFavorite(activeEditor.document.uri);
            } else {
                vscode.window.showWarningMessage('No active file found.');
            }
        })
    );

    // Welcome message
    // Extension loaded successfully
}

export function deactivate() {
    if (fileTracker) {
        fileTracker.dispose();
    }
}
