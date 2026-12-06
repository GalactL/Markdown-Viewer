import type { LanguageSetting } from "../state/settings.ts";

export type ResolvedLanguage = "en" | "fr";

export interface Translations {
  toolbar: {
    ariaLabel: string;
    open: string;
    openAria: string;
    openTitle: string;
    save: string;
    saveAria: string;
    saveDirtyTitle: string;
    saveCleanTitle: string;
    viewModeGroupAria: string;
    reader: string;
    readerAria: string;
    readerTitle: string;
    rich: string;
    richAria: string;
    richTitle: string;
    split: string;
    splitAria: string;
    splitTitle: string;
    outline: string;
    outlineAria: string;
    outlineTitle: string;
    find: string;
    findAria: string;
    findTitle: string;
    zoomAria: (zoom: number) => string;
    zoomTitle: (zoom: number) => string;
    zoomControlsAria: string;
    zoomOutAria: string;
    zoomOutTitle: string;
    zoomLevelAria: string;
    zoomInAria: string;
    zoomInTitle: string;
    zoomResetAria: string;
    zoomResetTitle: string;
    export: string;
    exportAria: string;
    exportTitle: string;
    exportOptionsAria: string;
    exportHtml: string;
    exportPdf: string;
    switchToDark: string;
    switchToLight: string;
    updatePill: (version: string) => string;
    updatePillAria: (version: string) => string;
    updatePillTitle: (version: string) => string;
    settingsAria: string;
    settingsTitle: string;
  };
  settings: {
    title: string;
    closeAria: string;
    closeTitle: string;
    categoriesAria: string;
    tabs: {
      appearance: string;
      behavior: string;
      editor: string;
    };
    theme: string;
    themeHint: string;
    themeOptions: {
      light: string;
      dark: string;
      system: string;
    };
    fontFamily: string;
    fontFamilyHint: string;
    fontFamilyOptions: {
      sans: string;
      serif: string;
      mono: string;
    };
    fontSize: string;
    fontSizeHint: string;
    lineHeight: string;
    lineHeightHint: string;
    maxWidth: string;
    maxWidthHint: string;
    zoom: string;
    zoomHint: (min: number, max: number) => string;
    language: string;
    languageHint: string;
    languageOptions: {
      system: string;
      en: string;
      fr: string;
    };
    defaultMode: string;
    defaultModeHint: string;
    defaultModeOptions: {
      reader: string;
      split: string;
    };
    liveReload: string;
    liveReloadHint: string;
    restoreTabs: string;
    restoreTabsHint: string;
    openExternalLinks: string;
    openExternalLinksHint: string;
    checkUpdatesOnStartup: string;
    checkUpdatesOnStartupHint: string;
    updates: string;
    updatesHint: string;
    viewPatchNotes: string;
    checkForUpdates: string;
    lineNumbers: string;
    lineNumbersHint: string;
    wordWrap: string;
    wordWrapHint: string;
    tabSize: string;
    tabSizeHint: string;
    autoSave: string;
    autoSaveHint: string;
    resetToDefaults: string;
    done: string;
  };
  statusBar: {
    ariaLabel: string;
    stats: (words: number, lines: number) => string;
    zoomHint: string;
    zoomOutAria: string;
    zoomOutTitle: string;
    zoomResetAria: string;
    zoomResetTitle: string;
    zoomInAria: string;
    zoomInTitle: string;
  };
  tabBar: {
    tablistAria: string;
    unsavedChanges: string;
    closeTab: (name: string) => string;
    scrollLeft: string;
    scrollRight: string;
  };
  searchBar: {
    ariaLabel: string;
    placeholder: string;
    zeroResults: string;
    prevMatch: string;
    nextMatch: string;
    closeAria: string;
    closeTitle: string;
  };
  outline: {
    asideAria: string;
    title: string;
    collapseAria: string;
    collapseTitle: string;
    empty: string;
    headingsAria: string;
  };
  conflict: {
    changedSuffix: string;
    changedGeneric: string;
    reloadFromDisk: string;
    keepMyEdits: string;
  };
  richEditor: {
    editorAria: string;
    toolbarAria: string;
    bold: string;
    italic: string;
    strikethrough: string;
    heading1: string;
    heading2: string;
    heading3: string;
    bulletList: string;
    orderedList: string;
    checklist: string;
    blockquote: string;
    inlineCode: string;
    codeBlock: string;
    insertOrEditLink: string;
    linkUrlAria: string;
    applyLink: string;
    removeLink: string;
    cancelLinkAria: string;
    cancelTitle: string;
    invalidLinkError: string;
    undo: string;
    redo: string;
  };
  updatePrompt: {
    regionAria: (version: string) => string;
    title: (version: string) => string;
    dismissAria: string;
    later: string;
    noReleaseNotes: string;
    installing: string;
    updateAndRestart: string;
    downloadUpdate: string;
    skipVersion: string;
  };
  contextMenu: {
    openContainingFolder: string;
    copyPath: string;
    close: string;
    closeAll: string;
  };
  welcome: {
    ariaLabel: string;
    title: string;
    subtitle: string;
    openFile: string;
    dropHintBefore: string;
    dropHintAfter: string;
    recentFiles: string;
    clear: string;
    removeFromRecentAria: (name: string) => string;
    removeFromRecentTitle: string;
    dropOverlay: string;
  };
  dialogs: {
    unsavedTitle: string;
    exitBody: (count: number) => string;
    cancel: string;
    discardAllAndExit: string;
    closeTabBodySuffix: string;
    discardAndClose: string;
    saveAndClose: string;
    closeAllBody: (count: number) => string;
    discardAllAndClose: string;
    saveAllAndClose: string;
  };
  status: {
    couldNotOpenFile: (message: string) => string;
    fileOpenFailed: (message: string) => string;
    couldNotReadFile: (name: string) => string;
    savedFile: (name: string) => string;
    savedMultiple: (count: number) => string;
    saveFailed: (message: string) => string;
    checkingUpdates: string;
    updateAvailable: (version: string) => string;
    upToDate: string;
    updatesDesktopOnly: string;
    updateCheckFailed: (message: string) => string;
    updateFailed: (message: string) => string;
    couldNotOpenDownload: (message: string) => string;
    exportedFile: (name: string) => string;
    exportHtmlFailed: (message: string) => string;
    failedOpenFolder: (message: string) => string;
    failedCopyPath: (message: string) => string;
    reloadedFromDisk: (name: string) => string;
  };
  panes: {
    markdownEditorAria: string;
    renderedDocumentAria: string;
    richEditorAria: string;
  };
}

export const en: Translations = {
  toolbar: {
    ariaLabel: "Document actions",
    open: "Open",
    openAria: "Open Markdown file (Ctrl+O)",
    openTitle: "Open file (Ctrl+O)",
    save: "Save",
    saveAria: "Save file (Ctrl+S)",
    saveDirtyTitle: "Save changes (Ctrl+S)",
    saveCleanTitle: "No unsaved changes",
    viewModeGroupAria: "View mode",
    reader: "Reader",
    readerAria: "Reader mode",
    readerTitle: "Reader mode (Ctrl+E to cycle)",
    rich: "Visual",
    richAria: "Visual edit mode",
    richTitle: "Visual WYSIWYG editor (Ctrl+E to cycle)",
    split: "Split",
    splitAria: "Split edit mode",
    splitTitle: "Split Markdown & preview mode (Ctrl+E to cycle)",
    outline: "Outline",
    outlineAria: "Toggle outline sidebar (Ctrl+Shift+O)",
    outlineTitle: "Toggle outline (Ctrl+Shift+O)",
    find: "Find",
    findAria: "Find in document (Ctrl+F)",
    findTitle: "Find in document (Ctrl+F)",
    zoomAria: (zoom) => `Zoom: ${zoom}%`,
    zoomTitle: (zoom) => `Zoom: ${zoom}% (Ctrl+/-/0)`,
    zoomControlsAria: "Zoom controls",
    zoomOutAria: "Zoom out",
    zoomOutTitle: "Zoom out (Ctrl+-)",
    zoomLevelAria: "Zoom level",
    zoomInAria: "Zoom in",
    zoomInTitle: "Zoom in (Ctrl++)",
    zoomResetAria: "Reset zoom to 100%",
    zoomResetTitle: "Reset zoom (Ctrl+0)",
    export: "Export",
    exportAria: "Export document",
    exportTitle: "Export document",
    exportOptionsAria: "Export options",
    exportHtml: "Export HTML",
    exportPdf: "Export PDF",
    switchToDark: "Switch to Dark theme",
    switchToLight: "Switch to Light theme",
    updatePill: (version) => `Update ${version}`,
    updatePillAria: (version) => `Update ${version} available`,
    updatePillTitle: (version) =>
      `Update ${version} available — view patch notes`,
    settingsAria: "Open settings (Ctrl+,)",
    settingsTitle: "Settings (Ctrl+,)",
  },
  settings: {
    title: "Settings",
    closeAria: "Close settings",
    closeTitle: "Close (Esc)",
    categoriesAria: "Settings categories",
    tabs: {
      appearance: "Appearance",
      behavior: "Behavior",
      editor: "Editor",
    },
    theme: "Theme",
    themeHint: "Choose a color theme or follow your OS preference.",
    themeOptions: {
      light: "Light",
      dark: "Dark",
      system: "System",
    },
    fontFamily: "Font Family",
    fontFamilyHint: "Typeface used for reading Markdown documents.",
    fontFamilyOptions: {
      sans: "Sans",
      serif: "Serif",
      mono: "Mono",
    },
    fontSize: "Font Size",
    fontSizeHint: "Base text size for rendered Markdown.",
    lineHeight: "Line Height",
    lineHeightHint: "Vertical spacing between lines of prose.",
    maxWidth: "Max Width",
    maxWidthHint: "Maximum horizontal measure of the document column.",
    zoom: "Zoom",
    zoomHint: (min, max) => `Scale document view (${min}% to ${max}%).`,
    language: "Language",
    languageHint: "Choose the interface language or follow your OS preference.",
    languageOptions: {
      system: "System",
      en: "English",
      fr: "Français",
    },
    defaultMode: "Default Mode",
    defaultModeHint: "Initial view mode when opening a file.",
    defaultModeOptions: {
      reader: "Reader",
      split: "Split",
    },
    liveReload: "Live Reload",
    liveReloadHint: "Automatically refresh when the file changes on disk.",
    restoreTabs: "Restore Tabs",
    restoreTabsHint: "Reopen previously open files on startup.",
    openExternalLinks: "Open External Links",
    openExternalLinksHint: "Open http/https links in your default browser.",
    checkUpdatesOnStartup: "Check for updates on startup",
    checkUpdatesOnStartupHint:
      "Automatically check for new versions when launching the app.",
    updates: "Updates",
    updatesHint: "Check GitHub Releases for a newer version.",
    viewPatchNotes: "View patch notes",
    checkForUpdates: "Check for updates",
    lineNumbers: "Line Numbers",
    lineNumbersHint: "Show line numbers in the split editor gutter.",
    wordWrap: "Word Wrap",
    wordWrapHint: "Wrap long lines inside the Markdown editor.",
    tabSize: "Tab Size",
    tabSizeHint: "Number of spaces inserted per indentation level.",
    autoSave: "Auto-save",
    autoSaveHint: "Automatically save edits after a brief pause.",
    resetToDefaults: "Reset to defaults",
    done: "Done",
  },
  statusBar: {
    ariaLabel: "Status bar",
    stats: (words, lines) =>
      `${words} ${words === 1 ? "word" : "words"} · ${lines} ${lines === 1 ? "line" : "lines"}`,
    zoomHint: "Ctrl+Wheel / Ctrl+± to zoom",
    zoomOutAria: "Zoom out",
    zoomOutTitle: "Zoom out (Ctrl+-)",
    zoomResetAria: "Reset zoom to 100%",
    zoomResetTitle: "Reset zoom (Ctrl+0) · Ctrl+Wheel to zoom",
    zoomInAria: "Zoom in",
    zoomInTitle: "Zoom in (Ctrl+=)",
  },
  tabBar: {
    tablistAria: "Open documents",
    unsavedChanges: "Unsaved changes",
    closeTab: (name) => `Close ${name}`,
    scrollLeft: "Scroll tabs left",
    scrollRight: "Scroll tabs right",
  },
  searchBar: {
    ariaLabel: "Find in document",
    placeholder: "Find in document…",
    zeroResults: "0 results",
    prevMatch: "Previous match (Shift+Enter)",
    nextMatch: "Next match (Enter)",
    closeAria: "Close search (Escape)",
    closeTitle: "Close (Escape)",
  },
  outline: {
    asideAria: "Document outline",
    title: "Outline",
    collapseAria: "Collapse outline sidebar",
    collapseTitle: "Collapse outline (Ctrl+Shift+O)",
    empty: "No headings in this document",
    headingsAria: "Headings",
  },
  conflict: {
    changedSuffix: "changed on disk while you have unsaved edits.",
    changedGeneric: "This file changed on disk while you have unsaved edits.",
    reloadFromDisk: "Reload from disk",
    keepMyEdits: "Keep my edits",
  },
  richEditor: {
    editorAria: "Rich Markdown editor",
    toolbarAria: "Rich text formatting",
    bold: "Bold (Ctrl+B)",
    italic: "Italic (Ctrl+I)",
    strikethrough: "Strikethrough",
    heading1: "Heading 1",
    heading2: "Heading 2",
    heading3: "Heading 3",
    bulletList: "Bullet list",
    orderedList: "Ordered list",
    checklist: "Checklist",
    blockquote: "Blockquote",
    inlineCode: "Inline code",
    codeBlock: "Code block",
    insertOrEditLink: "Insert or edit link",
    linkUrlAria: "Link URL",
    applyLink: "Apply link",
    removeLink: "Remove link",
    cancelLinkAria: "Cancel link",
    cancelTitle: "Cancel",
    invalidLinkError: "Enter a valid http(s), mailto, or relative URL.",
    undo: "Undo (Ctrl+Z)",
    redo: "Redo (Ctrl+Y)",
  },
  updatePrompt: {
    regionAria: (version) => `Update available ${version}`,
    title: (version) => `Update available: ${version}`,
    dismissAria: "Dismiss update notification",
    later: "Later",
    noReleaseNotes: "No release notes provided.",
    installing: "Installing…",
    updateAndRestart: "Update & Restart",
    downloadUpdate: "Download update",
    skipVersion: "Skip this version",
  },
  contextMenu: {
    openContainingFolder: "Open containing folder",
    copyPath: "Copy path",
    close: "Close",
    closeAll: "Close all tabs",
  },
  welcome: {
    ariaLabel: "Welcome",
    title: "Markdown Viewer",
    subtitle:
      "Fast, clean Markdown reading with GFM, math, Mermaid diagrams, and split editing.",
    openFile: "Open File",
    dropHintBefore: "Or drag and drop",
    dropHintAfter: "files anywhere in this window",
    recentFiles: "Recent Files",
    clear: "Clear",
    removeFromRecentAria: (name) => `Remove ${name} from recent files`,
    removeFromRecentTitle: "Remove from recent files",
    dropOverlay: "Drop Markdown files to open",
  },
  dialogs: {
    unsavedTitle: "Unsaved changes",
    exitBody: (count) =>
      `You have unsaved changes in ${count} ${count === 1 ? "tab" : "tabs"}. Do you want to discard all changes and exit?`,
    cancel: "Cancel",
    discardAllAndExit: "Discard All & Exit",
    closeTabBodySuffix: "has unsaved changes. Do you want to save before closing?",
    discardAndClose: "Discard & Close",
    saveAndClose: "Save & Close",
    closeAllBody: (count) =>
      `${count} ${count === 1 ? "tab has" : "tabs have"} unsaved changes. Do you want to save before closing all tabs?`,
    discardAllAndClose: "Close All Without Saving",
    saveAllAndClose: "Save All & Close",
  },
  status: {
    couldNotOpenFile: (message) => `Could not open file: ${message}`,
    fileOpenFailed: (message) => `File open failed: ${message}`,
    couldNotReadFile: (name) => `Could not read ${name}`,
    savedFile: (name) => `Saved ${name}`,
    savedMultiple: (count) => `Saved ${count} files`,
    saveFailed: (message) => `Save failed: ${message}`,
    checkingUpdates: "Checking…",
    updateAvailable: (version) => `Update available: ${version}`,
    upToDate: "Up to date",
    updatesDesktopOnly: "Updates are only available in the desktop app",
    updateCheckFailed: (message) => `Update check failed: ${message}`,
    updateFailed: (message) => `Update failed: ${message}`,
    couldNotOpenDownload: (message) => `Could not open download page: ${message}`,
    exportedFile: (name) => `Exported ${name}`,
    exportHtmlFailed: (message) => `Export HTML failed: ${message}`,
    failedOpenFolder: (message) => `Failed to open folder: ${message}`,
    failedCopyPath: (message) => `Failed to copy path: ${message}`,
    reloadedFromDisk: (name) => `Reloaded ${name} from disk`,
  },
  panes: {
    markdownEditorAria: "Markdown editor",
    renderedDocumentAria: "Rendered Markdown document",
    richEditorAria: "Rich Markdown editor",
  },
};

export const fr: Translations = {
  toolbar: {
    ariaLabel: "Actions du document",
    open: "Ouvrir",
    openAria: "Ouvrir un fichier Markdown (Ctrl+O)",
    openTitle: "Ouvrir un fichier (Ctrl+O)",
    save: "Enregistrer",
    saveAria: "Enregistrer le fichier (Ctrl+S)",
    saveDirtyTitle: "Enregistrer les modifications (Ctrl+S)",
    saveCleanTitle: "Aucune modification non enregistrée",
    viewModeGroupAria: "Mode d'affichage",
    reader: "Lecture",
    readerAria: "Mode lecture",
    readerTitle: "Mode lecture (Ctrl+E pour basculer)",
    rich: "Éditeur",
    richAria: "Mode éditeur visuel",
    richTitle: "Éditeur visuel WYSIWYG (Ctrl+E pour basculer)",
    split: "Split",
    splitAria: "Mode Split (Markdown et aperçu)",
    splitTitle: "Mode Split — code Markdown et aperçu côte à côte (Ctrl+E pour basculer)",
    outline: "Plan",
    outlineAria: "Afficher ou masquer le plan (Ctrl+Shift+O)",
    outlineTitle: "Afficher/masquer le plan (Ctrl+Shift+O)",
    find: "Rechercher",
    findAria: "Rechercher dans le document (Ctrl+F)",
    findTitle: "Rechercher dans le document (Ctrl+F)",
    zoomAria: (zoom) => `Zoom : ${zoom} %`,
    zoomTitle: (zoom) => `Zoom : ${zoom} % (Ctrl+/-/0)`,
    zoomControlsAria: "Contrôles de zoom",
    zoomOutAria: "Zoom arrière",
    zoomOutTitle: "Zoom arrière (Ctrl+-)",
    zoomLevelAria: "Niveau de zoom",
    zoomInAria: "Zoom avant",
    zoomInTitle: "Zoom avant (Ctrl++)",
    zoomResetAria: "Réinitialiser le zoom à 100 %",
    zoomResetTitle: "Réinitialiser le zoom (Ctrl+0)",
    export: "Exporter",
    exportAria: "Exporter le document",
    exportTitle: "Exporter le document",
    exportOptionsAria: "Options d'export",
    exportHtml: "Exporter en HTML",
    exportPdf: "Exporter en PDF",
    switchToDark: "Passer au thème sombre",
    switchToLight: "Passer au thème clair",
    updatePill: (version) => `Mise à jour ${version}`,
    updatePillAria: (version) => `Mise à jour ${version} disponible`,
    updatePillTitle: (version) =>
      `Mise à jour ${version} disponible — voir les notes de version`,
    settingsAria: "Ouvrir les paramètres (Ctrl+,)",
    settingsTitle: "Paramètres (Ctrl+,)",
  },
  settings: {
    title: "Paramètres",
    closeAria: "Fermer les paramètres",
    closeTitle: "Fermer (Échap)",
    categoriesAria: "Catégories de paramètres",
    tabs: {
      appearance: "Apparence",
      behavior: "Comportement",
      editor: "Éditeur",
    },
    theme: "Thème",
    themeHint: "Choisissez un thème ou suivez la préférence du système.",
    themeOptions: {
      light: "Clair",
      dark: "Sombre",
      system: "Système",
    },
    fontFamily: "Police",
    fontFamilyHint: "Police utilisée pour la lecture des documents Markdown.",
    fontFamilyOptions: {
      sans: "Sans",
      serif: "Serif",
      mono: "Mono",
    },
    fontSize: "Taille du texte",
    fontSizeHint: "Taille de texte de base pour le rendu Markdown.",
    lineHeight: "Interligne",
    lineHeightHint: "Espacement vertical entre les lignes.",
    maxWidth: "Largeur maximale",
    maxWidthHint: "Largeur maximale de la zone de lecture.",
    zoom: "Zoom",
    zoomHint: (min, max) => `Échelle d'affichage du document (${min} % à ${max} %).`,
    language: "Langue",
    languageHint:
      "Choisissez la langue de l'interface ou suivez celle du système.",
    languageOptions: {
      system: "Système",
      en: "English",
      fr: "Français",
    },
    defaultMode: "Mode par défaut",
    defaultModeHint: "Mode d'affichage initial à l'ouverture d'un fichier.",
    defaultModeOptions: {
      reader: "Lecture",
      split: "Split",
    },
    liveReload: "Actualisation auto",
    liveReloadHint:
      "Recharge le fichier dès qu'il est modifié sur le disque.",
    restoreTabs: "Restaurer les onglets",
    restoreTabsHint: "Rouvre les fichiers précédemment ouverts au démarrage.",
    openExternalLinks: "Ouvrir les liens externes",
    openExternalLinksHint:
      "Ouvre les liens http/https dans votre navigateur par défaut.",
    checkUpdatesOnStartup: "Vérifier les mises à jour au démarrage",
    checkUpdatesOnStartupHint:
      "Vérifie automatiquement les nouvelles versions au lancement.",
    updates: "Mises à jour",
    updatesHint:
      "Vérifier sur GitHub Releases si une nouvelle version est disponible.",
    viewPatchNotes: "Voir les notes de version",
    checkForUpdates: "Vérifier les mises à jour",
    lineNumbers: "Numéros de ligne",
    lineNumbersHint:
      "Affiche les numéros de ligne dans la marge de l'éditeur divisé.",
    wordWrap: "Retour à la ligne",
    wordWrapHint:
      "Renvoie les lignes longues à la ligne dans l'éditeur Markdown.",
    tabSize: "Taille de tabulation",
    tabSizeHint: "Nombre d'espaces insérés par niveau d'indentation.",
    autoSave: "Enregistrement automatique",
    autoSaveHint:
      "Enregistre automatiquement les modifications après une courte pause.",
    resetToDefaults: "Réinitialiser",
    done: "Terminé",
  },
  statusBar: {
    ariaLabel: "Barre d'état",
    stats: (words, lines) =>
      `${words} ${words === 1 ? "mot" : "mots"} · ${lines} ${lines === 1 ? "ligne" : "lignes"}`,
    zoomHint: "Ctrl+Molette / Ctrl+± pour zoomer",
    zoomOutAria: "Zoom arrière",
    zoomOutTitle: "Zoom arrière (Ctrl+-)",
    zoomResetAria: "Réinitialiser le zoom à 100 %",
    zoomResetTitle: "Réinitialiser le zoom (Ctrl+0) · Ctrl+Molette pour zoomer",
    zoomInAria: "Zoom avant",
    zoomInTitle: "Zoom avant (Ctrl+=)",
  },
  tabBar: {
    tablistAria: "Documents ouverts",
    unsavedChanges: "Modifications non enregistrées",
    closeTab: (name) => `Fermer ${name}`,
    scrollLeft: "Défiler les onglets à gauche",
    scrollRight: "Défiler les onglets à droite",
  },
  searchBar: {
    ariaLabel: "Rechercher dans le document",
    placeholder: "Rechercher dans le document…",
    zeroResults: "0 résultat",
    prevMatch: "Résultat précédent (Shift+Entrée)",
    nextMatch: "Résultat suivant (Entrée)",
    closeAria: "Fermer la recherche (Échap)",
    closeTitle: "Fermer (Échap)",
  },
  outline: {
    asideAria: "Plan du document",
    title: "Plan",
    collapseAria: "Masquer le panneau du plan",
    collapseTitle: "Masquer le plan (Ctrl+Shift+O)",
    empty: "Aucun titre dans ce document",
    headingsAria: "Titres",
  },
  conflict: {
    changedSuffix:
      "a été modifié sur le disque alors que vous avez des modifications non enregistrées.",
    changedGeneric:
      "Ce fichier a été modifié sur le disque alors que vous avez des modifications non enregistrées.",
    reloadFromDisk: "Recharger depuis le disque",
    keepMyEdits: "Conserver mes modifications",
  },
  richEditor: {
    editorAria: "Éditeur Markdown riche",
    toolbarAria: "Mise en forme du texte",
    bold: "Gras (Ctrl+B)",
    italic: "Italique (Ctrl+I)",
    strikethrough: "Barré",
    heading1: "Titre 1",
    heading2: "Titre 2",
    heading3: "Titre 3",
    bulletList: "Liste à puces",
    orderedList: "Liste numérotée",
    checklist: "Checklist",
    blockquote: "Citation",
    inlineCode: "Code inline",
    codeBlock: "Bloc de code",
    insertOrEditLink: "Insérer ou modifier un lien",
    linkUrlAria: "URL du lien",
    applyLink: "Appliquer le lien",
    removeLink: "Supprimer le lien",
    cancelLinkAria: "Annuler le lien",
    cancelTitle: "Annuler",
    invalidLinkError: "Saisissez une URL http(s), mailto ou relative valide.",
    undo: "Annuler (Ctrl+Z)",
    redo: "Rétablir (Ctrl+Y)",
  },
  updatePrompt: {
    regionAria: (version) => `Mise à jour disponible ${version}`,
    title: (version) => `Mise à jour disponible : ${version}`,
    dismissAria: "Fermer la notification de mise à jour",
    later: "Plus tard",
    noReleaseNotes: "Aucune note de version fournie.",
    installing: "Installation…",
    updateAndRestart: "Mettre à jour et redémarrer",
    downloadUpdate: "Télécharger la mise à jour",
    skipVersion: "Ignorer cette version",
  },
  contextMenu: {
    openContainingFolder: "Ouvrir le dossier",
    copyPath: "Copier le chemin",
    close: "Fermer",
    closeAll: "Fermer tous les onglets",
  },
  welcome: {
    ariaLabel: "Bienvenue",
    title: "Markdown Viewer",
    subtitle:
      "Lecteur Markdown rapide et épuré avec GFM, formules mathématiques, diagrammes Mermaid et mode Split.",
    openFile: "Ouvrir un fichier",
    dropHintBefore: "Ou glissez-déposez des fichiers",
    dropHintAfter: "n'importe où dans cette fenêtre",
    recentFiles: "Fichiers récents",
    clear: "Effacer",
    removeFromRecentAria: (name) => `Retirer ${name} des fichiers récents`,
    removeFromRecentTitle: "Retirer des fichiers récents",
    dropOverlay: "Déposez des fichiers Markdown pour les ouvrir",
  },
  dialogs: {
    unsavedTitle: "Modifications non enregistrées",
    exitBody: (count) =>
      `Vous avez des modifications non enregistrées dans ${count} ${count === 1 ? "onglet" : "onglets"}. Voulez-vous abandonner toutes les modifications et quitter ?`,
    cancel: "Annuler",
    discardAllAndExit: "Tout abandonner et quitter",
    closeTabBodySuffix:
      "contient des modifications non enregistrées. Voulez-vous enregistrer avant de fermer ?",
    discardAndClose: "Abandonner et fermer",
    saveAndClose: "Enregistrer et fermer",
    closeAllBody: (count) =>
      `${count} ${count === 1 ? "onglet contient" : "onglets contiennent"} des modifications non enregistrées. Voulez-vous les enregistrer avant de fermer tous les onglets ?`,
    discardAllAndClose: "Tout fermer sans enregistrer",
    saveAllAndClose: "Tout enregistrer et fermer",
  },
  status: {
    couldNotOpenFile: (message) => `Impossible d'ouvrir le fichier : ${message}`,
    fileOpenFailed: (message) => `Échec de l'ouverture du fichier : ${message}`,
    couldNotReadFile: (name) => `Impossible de lire ${name}`,
    savedFile: (name) => `Enregistré : ${name}`,
    savedMultiple: (count) => `${count} fichiers enregistrés`,
    saveFailed: (message) => `Échec de l'enregistrement : ${message}`,
    checkingUpdates: "Vérification…",
    updateAvailable: (version) => `Mise à jour disponible : ${version}`,
    upToDate: "À jour",
    updatesDesktopOnly:
      "Les mises à jour ne sont disponibles que dans l'application de bureau",
    updateCheckFailed: (message) =>
      `Échec de la vérification des mises à jour : ${message}`,
    updateFailed: (message) => `Échec de la mise à jour : ${message}`,
    couldNotOpenDownload: (message) =>
      `Impossible d'ouvrir la page de téléchargement : ${message}`,
    exportedFile: (name) => `Exporté : ${name}`,
    exportHtmlFailed: (message) => `Échec de l'export HTML : ${message}`,
    failedOpenFolder: (message) => `Impossible d'ouvrir le dossier : ${message}`,
    failedCopyPath: (message) => `Impossible de copier le chemin : ${message}`,
    reloadedFromDisk: (name) => `${name} rechargé depuis le disque`,
  },
  panes: {
    markdownEditorAria: "Éditeur Markdown",
    renderedDocumentAria: "Document Markdown rendu",
    richEditorAria: "Éditeur Markdown riche",
  },
};

export const TRANSLATIONS: Record<ResolvedLanguage, Translations> = {
  en,
  fr,
};

/**
 * Resolves a LanguageSetting ("system" | "en" | "fr") to a concrete UI language.
 * For "system", uses `navigator.language` (French for any "fr*" locale, English otherwise).
 */
export function resolveLanguage(
  setting: LanguageSetting,
  navigatorLanguage?: string,
): ResolvedLanguage {
  if (setting === "en" || setting === "fr") {
    return setting;
  }
  const detected =
    navigatorLanguage ??
    (typeof navigator !== "undefined" ? navigator.language : undefined);
  if (typeof detected === "string" && detected.toLowerCase().startsWith("fr")) {
    return "fr";
  }
  return "en";
}

export function getTranslations(lang: ResolvedLanguage): Translations {
  return TRANSLATIONS[lang];
}
