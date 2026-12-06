import type { LanguageSetting } from "../state/settings.ts";

export type ResolvedLanguage =
  | "en"
  | "fr"
  | "de"
  | "es"
  | "pl"
  | "it"
  | "pt"
  | "nl";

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
      de: string;
      es: string;
      pl: string;
      it: string;
      pt: string;
      nl: string;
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
      de: "Deutsch",
      es: "Español",
      pl: "Polski",
      it: "Italiano",
      pt: "Português",
      nl: "Nederlands",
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
      de: "Deutsch",
      es: "Español",
      pl: "Polski",
      it: "Italiano",
      pt: "Português",
      nl: "Nederlands",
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

function plPlural(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n);
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (abs === 1) {
    return one;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few;
  }
  return many;
}

export const de: Translations = {
  toolbar: {
    ariaLabel: "Dokumentaktionen",
    open: "Öffnen",
    openAria: "Markdown-Datei öffnen (Strg+O)",
    openTitle: "Datei öffnen (Strg+O)",
    save: "Speichern",
    saveAria: "Datei speichern (Strg+S)",
    saveDirtyTitle: "Änderungen speichern (Strg+S)",
    saveCleanTitle: "Keine ungespeicherten Änderungen",
    viewModeGroupAria: "Ansichtsmodus",
    reader: "Lesen",
    readerAria: "Lesemodus",
    readerTitle: "Lesemodus (Strg+E zum Wechseln)",
    rich: "Visuell",
    richAria: "Visueller Bearbeitungsmodus",
    richTitle: "Visueller WYSIWYG-Editor (Strg+E zum Wechseln)",
    split: "Geteilt",
    splitAria: "Geteilter Bearbeitungsmodus",
    splitTitle: "Geteilte Ansicht — Markdown und Vorschau (Strg+E zum Wechseln)",
    outline: "Gliederung",
    outlineAria: "Gliederungsleiste ein-/ausblenden (Strg+Umschalt+O)",
    outlineTitle: "Gliederung ein-/ausblenden (Strg+Umschalt+O)",
    find: "Suchen",
    findAria: "Im Dokument suchen (Strg+F)",
    findTitle: "Im Dokument suchen (Strg+F)",
    zoomAria: (zoom) => `Zoom: ${zoom} %`,
    zoomTitle: (zoom) => `Zoom: ${zoom} % (Strg+/-/0)`,
    zoomControlsAria: "Zoom-Steuerung",
    zoomOutAria: "Verkleinern",
    zoomOutTitle: "Verkleinern (Strg+-)",
    zoomLevelAria: "Zoomstufe",
    zoomInAria: "Vergrößern",
    zoomInTitle: "Vergrößern (Strg++)",
    zoomResetAria: "Zoom auf 100 % zurücksetzen",
    zoomResetTitle: "Zoom zurücksetzen (Strg+0)",
    export: "Exportieren",
    exportAria: "Dokument exportieren",
    exportTitle: "Dokument exportieren",
    exportOptionsAria: "Exportoptionen",
    exportHtml: "Als HTML exportieren",
    exportPdf: "Als PDF exportieren",
    switchToDark: "Zum dunklen Design wechseln",
    switchToLight: "Zum hellen Design wechseln",
    updatePill: (version) => `Update ${version}`,
    updatePillAria: (version) => `Update ${version} verfügbar`,
    updatePillTitle: (version) =>
      `Update ${version} verfügbar — Versionshinweise anzeigen`,
    settingsAria: "Einstellungen öffnen (Strg+,)",
    settingsTitle: "Einstellungen (Strg+,)",
  },
  settings: {
    title: "Einstellungen",
    closeAria: "Einstellungen schließen",
    closeTitle: "Schließen (Esc)",
    categoriesAria: "Einstellungskategorien",
    tabs: {
      appearance: "Darstellung",
      behavior: "Verhalten",
      editor: "Editor",
    },
    theme: "Design",
    themeHint: "Wählen Sie ein Farbdesign oder folgen Sie der Systemeinstellung.",
    themeOptions: {
      light: "Hell",
      dark: "Dunkel",
      system: "System",
    },
    fontFamily: "Schriftart",
    fontFamilyHint: "Schriftart zum Lesen von Markdown-Dokumenten.",
    fontFamilyOptions: {
      sans: "Sans",
      serif: "Serif",
      mono: "Mono",
    },
    fontSize: "Schriftgröße",
    fontSizeHint: "Basisschriftgröße für gerendertes Markdown.",
    lineHeight: "Zeilenhöhe",
    lineHeightHint: "Vertikaler Abstand zwischen Textzeilen.",
    maxWidth: "Maximale Breite",
    maxWidthHint: "Maximale Breite der Dokumentenspalte.",
    zoom: "Zoom",
    zoomHint: (min, max) => `Dokumentansicht skalieren (${min} % bis ${max} %).`,
    language: "Sprache",
    languageHint:
      "Wählen Sie die Oberflächensprache oder folgen Sie der Systemeinstellung.",
    languageOptions: {
      system: "System",
      en: "English",
      fr: "Français",
      de: "Deutsch",
      es: "Español",
      pl: "Polski",
      it: "Italiano",
      pt: "Português",
      nl: "Nederlands",
    },
    defaultMode: "Standardmodus",
    defaultModeHint: "Anfänglicher Ansichtsmodus beim Öffnen einer Datei.",
    defaultModeOptions: {
      reader: "Lesen",
      split: "Geteilt",
    },
    liveReload: "Automatisches Neuladen",
    liveReloadHint:
      "Aktualisiert automatisch, wenn die Datei auf dem Datenträger geändert wird.",
    restoreTabs: "Tabs wiederherstellen",
    restoreTabsHint: "Beim Start zuletzt geöffnete Dateien wieder öffnen.",
    openExternalLinks: "Externe Links öffnen",
    openExternalLinksHint: "Öffnet http/https-Links im Standardbrowser.",
    checkUpdatesOnStartup: "Beim Start nach Updates suchen",
    checkUpdatesOnStartupHint:
      "Sucht beim Starten der App automatisch nach neuen Versionen.",
    updates: "Updates",
    updatesHint: "Auf GitHub Releases nach einer neueren Version suchen.",
    viewPatchNotes: "Versionshinweise anzeigen",
    checkForUpdates: "Nach Updates suchen",
    lineNumbers: "Zeilennummern",
    lineNumbersHint: "Zeilennummern am Rand des geteilten Editors anzeigen.",
    wordWrap: "Zeilenumbruch",
    wordWrapHint: "Lange Zeilen im Markdown-Editor automatisch umbrechen.",
    tabSize: "Tabulatorgröße",
    tabSizeHint: "Anzahl der Leerzeichen pro Einrückungsebene.",
    autoSave: "Automatisch speichern",
    autoSaveHint: "Änderungen nach einer kurzen Pause automatisch speichern.",
    resetToDefaults: "Zurücksetzen",
    done: "Fertig",
  },
  statusBar: {
    ariaLabel: "Statusleiste",
    stats: (words, lines) =>
      `${words} ${words === 1 ? "Wort" : "Wörter"} · ${lines} ${lines === 1 ? "Zeile" : "Zeilen"}`,
    zoomHint: "Strg+Mausrad / Strg+± zum Zoomen",
    zoomOutAria: "Verkleinern",
    zoomOutTitle: "Verkleinern (Strg+-)",
    zoomResetAria: "Zoom auf 100 % zurücksetzen",
    zoomResetTitle: "Zoom zurücksetzen (Strg+0) · Strg+Mausrad zum Zoomen",
    zoomInAria: "Vergrößern",
    zoomInTitle: "Vergrößern (Strg+=)",
  },
  tabBar: {
    tablistAria: "Geöffnete Dokumente",
    unsavedChanges: "Ungespeicherte Änderungen",
    closeTab: (name) => `${name} schließen`,
    scrollLeft: "Tabs nach links scrollen",
    scrollRight: "Tabs nach rechts scrollen",
  },
  searchBar: {
    ariaLabel: "Im Dokument suchen",
    placeholder: "Im Dokument suchen…",
    zeroResults: "0 Ergebnisse",
    prevMatch: "Vorheriger Treffer (Umschalt+Eingabe)",
    nextMatch: "Nächster Treffer (Eingabe)",
    closeAria: "Suche schließen (Esc)",
    closeTitle: "Schließen (Esc)",
  },
  outline: {
    asideAria: "Dokumentgliederung",
    title: "Gliederung",
    collapseAria: "Gliederungsleiste einklappen",
    collapseTitle: "Gliederung einklappen (Strg+Umschalt+O)",
    empty: "Keine Überschriften in diesem Dokument",
    headingsAria: "Überschriften",
  },
  conflict: {
    changedSuffix:
      "wurde auf dem Datenträger geändert, während ungespeicherte Änderungen vorliegen.",
    changedGeneric:
      "Diese Datei wurde auf dem Datenträger geändert, während ungespeicherte Änderungen vorliegen.",
    reloadFromDisk: "Neu laden",
    keepMyEdits: "Meine Änderungen behalten",
  },
  richEditor: {
    editorAria: "Visueller Markdown-Editor",
    toolbarAria: "Textformatierung",
    bold: "Fett (Strg+B)",
    italic: "Kursiv (Strg+I)",
    strikethrough: "Durchgestrichen",
    heading1: "Überschrift 1",
    heading2: "Überschrift 2",
    heading3: "Überschrift 3",
    bulletList: "Aufzählung",
    orderedList: "Nummerierte Liste",
    checklist: "Checkliste",
    blockquote: "Zitat",
    inlineCode: "Inline-Code",
    codeBlock: "Codeblock",
    insertOrEditLink: "Link einfügen oder bearbeiten",
    linkUrlAria: "Link-URL",
    applyLink: "Link übernehmen",
    removeLink: "Link entfernen",
    cancelLinkAria: "Link abbrechen",
    cancelTitle: "Abbrechen",
    invalidLinkError:
      "Geben Sie eine gültige http(s)-, mailto- oder relative URL ein.",
    undo: "Rückgängig (Strg+Z)",
    redo: "Wiederholen (Strg+Y)",
  },
  updatePrompt: {
    regionAria: (version) => `Update verfügbar ${version}`,
    title: (version) => `Update verfügbar: ${version}`,
    dismissAria: "Update-Benachrichtigung schließen",
    later: "Später",
    noReleaseNotes: "Keine Versionshinweise vorhanden.",
    installing: "Wird installiert…",
    updateAndRestart: "Aktualisieren & neu starten",
    downloadUpdate: "Update herunterladen",
    skipVersion: "Diese Version überspringen",
  },
  contextMenu: {
    openContainingFolder: "Übergeordneten Ordner öffnen",
    copyPath: "Pfad kopieren",
    close: "Schließen",
    closeAll: "Alle Tabs schließen",
  },
  welcome: {
    ariaLabel: "Willkommen",
    title: "Markdown Viewer",
    subtitle:
      "Schnelles, klares Lesen von Markdown mit GFM, Mathematik, Mermaid-Diagrammen und geteilter Bearbeitung.",
    openFile: "Datei öffnen",
    dropHintBefore: "Oder ziehen Sie",
    dropHintAfter: "Dateien einfach in dieses Fenster",
    recentFiles: "Zuletzt geöffnet",
    clear: "Leeren",
    removeFromRecentAria: (name) => `${name} aus zuletzt geöffneten Dateien entfernen`,
    removeFromRecentTitle: "Aus zuletzt geöffneten Dateien entfernen",
    dropOverlay: "Markdown-Dateien hier ablegen zum Öffnen",
  },
  dialogs: {
    unsavedTitle: "Ungespeicherte Änderungen",
    exitBody: (count) =>
      `Sie haben ungespeicherte Änderungen in ${count} ${count === 1 ? "Tab" : "Tabs"}. Möchten Sie alle Änderungen verwerfen und beenden?`,
    cancel: "Abbrechen",
    discardAllAndExit: "Alle verwerfen & beenden",
    closeTabBodySuffix:
      "enthält ungespeicherte Änderungen. Möchten Sie vor dem Schließen speichern?",
    discardAndClose: "Verwerfen & schließen",
    saveAndClose: "Speichern & schließen",
    closeAllBody: (count) =>
      `${count} ${count === 1 ? "Tab enthält" : "Tabs enthalten"} ungespeicherte Änderungen. Möchten Sie vor dem Schließen aller Tabs speichern?`,
    discardAllAndClose: "Alle ohne Speichern schließen",
    saveAllAndClose: "Alle speichern & schließen",
  },
  status: {
    couldNotOpenFile: (message) => `Datei konnte nicht geöffnet werden: ${message}`,
    fileOpenFailed: (message) => `Öffnen der Datei fehlgeschlagen: ${message}`,
    couldNotReadFile: (name) => `${name} konnte nicht gelesen werden`,
    savedFile: (name) => `Gespeichert: ${name}`,
    savedMultiple: (count) => `${count} Dateien gespeichert`,
    saveFailed: (message) => `Speichern fehlgeschlagen: ${message}`,
    checkingUpdates: "Wird geprüft…",
    updateAvailable: (version) => `Update verfügbar: ${version}`,
    upToDate: "Aktuell",
    updatesDesktopOnly: "Updates sind nur in der Desktop-App verfügbar",
    updateCheckFailed: (message) => `Update-Prüfung fehlgeschlagen: ${message}`,
    updateFailed: (message) => `Update fehlgeschlagen: ${message}`,
    couldNotOpenDownload: (message) =>
      `Download-Seite konnte nicht geöffnet werden: ${message}`,
    exportedFile: (name) => `Exportiert: ${name}`,
    exportHtmlFailed: (message) => `HTML-Export fehlgeschlagen: ${message}`,
    failedOpenFolder: (message) => `Ordner konnte nicht geöffnet werden: ${message}`,
    failedCopyPath: (message) => `Pfad konnte nicht kopiert werden: ${message}`,
    reloadedFromDisk: (name) => `${name} neu vom Datenträger geladen`,
  },
  panes: {
    markdownEditorAria: "Markdown-Editor",
    renderedDocumentAria: "Gerendertes Markdown-Dokument",
    richEditorAria: "Visueller Markdown-Editor",
  },
};

export const es: Translations = {
  toolbar: {
    ariaLabel: "Acciones del documento",
    open: "Abrir",
    openAria: "Abrir archivo Markdown (Ctrl+O)",
    openTitle: "Abrir archivo (Ctrl+O)",
    save: "Guardar",
    saveAria: "Guardar archivo (Ctrl+S)",
    saveDirtyTitle: "Guardar cambios (Ctrl+S)",
    saveCleanTitle: "Sin cambios sin guardar",
    viewModeGroupAria: "Modo de vista",
    reader: "Lectura",
    readerAria: "Modo lectura",
    readerTitle: "Modo lectura (Ctrl+E para alternar)",
    rich: "Visual",
    richAria: "Modo de edición visual",
    richTitle: "Editor visual WYSIWYG (Ctrl+E para alternar)",
    split: "Dividido",
    splitAria: "Modo de edición dividido",
    splitTitle: "Vista dividida de Markdown y vista previa (Ctrl+E para alternar)",
    outline: "Esquema",
    outlineAria: "Mostrar u ocultar el panel de esquema (Ctrl+Shift+O)",
    outlineTitle: "Mostrar/ocultar esquema (Ctrl+Shift+O)",
    find: "Buscar",
    findAria: "Buscar en el documento (Ctrl+F)",
    findTitle: "Buscar en el documento (Ctrl+F)",
    zoomAria: (zoom) => `Zoom: ${zoom}%`,
    zoomTitle: (zoom) => `Zoom: ${zoom}% (Ctrl+/-/0)`,
    zoomControlsAria: "Controles de zoom",
    zoomOutAria: "Alejar",
    zoomOutTitle: "Alejar (Ctrl+-)",
    zoomLevelAria: "Nivel de zoom",
    zoomInAria: "Acercar",
    zoomInTitle: "Acercar (Ctrl++)",
    zoomResetAria: "Restablecer zoom al 100%",
    zoomResetTitle: "Restablecer zoom (Ctrl+0)",
    export: "Exportar",
    exportAria: "Exportar documento",
    exportTitle: "Exportar documento",
    exportOptionsAria: "Opciones de exportación",
    exportHtml: "Exportar a HTML",
    exportPdf: "Exportar a PDF",
    switchToDark: "Cambiar al tema oscuro",
    switchToLight: "Cambiar al tema claro",
    updatePill: (version) => `Actualización ${version}`,
    updatePillAria: (version) => `Actualización ${version} disponible`,
    updatePillTitle: (version) =>
      `Actualización ${version} disponible — ver notas de la versión`,
    settingsAria: "Abrir configuración (Ctrl+,)",
    settingsTitle: "Configuración (Ctrl+,)",
  },
  settings: {
    title: "Configuración",
    closeAria: "Cerrar configuración",
    closeTitle: "Cerrar (Esc)",
    categoriesAria: "Categorías de configuración",
    tabs: {
      appearance: "Apariencia",
      behavior: "Comportamiento",
      editor: "Editor",
    },
    theme: "Tema",
    themeHint: "Elige un tema de color o sigue la preferencia del sistema.",
    themeOptions: {
      light: "Claro",
      dark: "Oscuro",
      system: "Sistema",
    },
    fontFamily: "Tipografía",
    fontFamilyHint: "Fuente utilizada para leer documentos Markdown.",
    fontFamilyOptions: {
      sans: "Sans",
      serif: "Serif",
      mono: "Mono",
    },
    fontSize: "Tamaño de fuente",
    fontSizeHint: "Tamaño de texto base para el Markdown renderizado.",
    lineHeight: "Interlineado",
    lineHeightHint: "Espaciado vertical entre líneas de texto.",
    maxWidth: "Ancho máximo",
    maxWidthHint: "Anchura máxima de la columna del documento.",
    zoom: "Zoom",
    zoomHint: (min, max) => `Escala de visualización del documento (${min}% a ${max}%).`,
    language: "Idioma",
    languageHint:
      "Elige el idioma de la interfaz o sigue la preferencia del sistema.",
    languageOptions: {
      system: "Sistema",
      en: "English",
      fr: "Français",
      de: "Deutsch",
      es: "Español",
      pl: "Polski",
      it: "Italiano",
      pt: "Português",
      nl: "Nederlands",
    },
    defaultMode: "Modo predeterminado",
    defaultModeHint: "Modo de vista inicial al abrir un archivo.",
    defaultModeOptions: {
      reader: "Lectura",
      split: "Dividido",
    },
    liveReload: "Recarga automática",
    liveReloadHint: "Actualiza automáticamente cuando el archivo cambia en disco.",
    restoreTabs: "Restaurar pestañas",
    restoreTabsHint: "Vuelve a abrir los archivos abiertos previamente al iniciar.",
    openExternalLinks: "Abrir enlaces externos",
    openExternalLinksHint: "Abre los enlaces http/https en tu navegador predeterminado.",
    checkUpdatesOnStartup: "Buscar actualizaciones al iniciar",
    checkUpdatesOnStartupHint:
      "Comprueba automáticamente si hay nuevas versiones al abrir la aplicación.",
    updates: "Actualizaciones",
    updatesHint: "Comprueba en GitHub Releases si hay una versión más reciente.",
    viewPatchNotes: "Ver notas de la versión",
    checkForUpdates: "Buscar actualizaciones",
    lineNumbers: "Números de línea",
    lineNumbersHint: "Muestra los números de línea en el margen del editor dividido.",
    wordWrap: "Ajuste de línea",
    wordWrapHint: "Ajusta las líneas largas dentro del editor Markdown.",
    tabSize: "Tamaño de tabulación",
    tabSizeHint: "Número de espacios insertados por nivel de sangría.",
    autoSave: "Guardado automático",
    autoSaveHint: "Guarda automáticamente los cambios tras una breve pausa.",
    resetToDefaults: "Restablecer valores",
    done: "Listo",
  },
  statusBar: {
    ariaLabel: "Barra de estado",
    stats: (words, lines) =>
      `${words} ${words === 1 ? "palabra" : "palabras"} · ${lines} ${lines === 1 ? "línea" : "líneas"}`,
    zoomHint: "Ctrl+Rueda / Ctrl+± para hacer zoom",
    zoomOutAria: "Alejar",
    zoomOutTitle: "Alejar (Ctrl+-)",
    zoomResetAria: "Restablecer zoom al 100%",
    zoomResetTitle: "Restablecer zoom (Ctrl+0) · Ctrl+Rueda para hacer zoom",
    zoomInAria: "Acercar",
    zoomInTitle: "Acercar (Ctrl+=)",
  },
  tabBar: {
    tablistAria: "Documentos abiertos",
    unsavedChanges: "Cambios sin guardar",
    closeTab: (name) => `Cerrar ${name}`,
    scrollLeft: "Desplazar pestañas a la izquierda",
    scrollRight: "Desplazar pestañas a la derecha",
  },
  searchBar: {
    ariaLabel: "Buscar en el documento",
    placeholder: "Buscar en el documento…",
    zeroResults: "0 resultados",
    prevMatch: "Coincidencia anterior (Shift+Intro)",
    nextMatch: "Siguiente coincidencia (Intro)",
    closeAria: "Cerrar búsqueda (Escape)",
    closeTitle: "Cerrar (Escape)",
  },
  outline: {
    asideAria: "Esquema del documento",
    title: "Esquema",
    collapseAria: "Contraer el panel de esquema",
    collapseTitle: "Contraer esquema (Ctrl+Shift+O)",
    empty: "No hay encabezados en este documento",
    headingsAria: "Encabezados",
  },
  conflict: {
    changedSuffix: "cambió en el disco mientras tienes cambios sin guardar.",
    changedGeneric:
      "Este archivo cambió en el disco mientras tienes cambios sin guardar.",
    reloadFromDisk: "Recargar desde el disco",
    keepMyEdits: "Conservar mis cambios",
  },
  richEditor: {
    editorAria: "Editor visual de Markdown",
    toolbarAria: "Formato de texto",
    bold: "Negrita (Ctrl+B)",
    italic: "Cursiva (Ctrl+I)",
    strikethrough: "Tachado",
    heading1: "Encabezado 1",
    heading2: "Encabezado 2",
    heading3: "Encabezado 3",
    bulletList: "Lista con viñetas",
    orderedList: "Lista numerada",
    checklist: "Lista de tareas",
    blockquote: "Cita",
    inlineCode: "Código en línea",
    codeBlock: "Bloque de código",
    insertOrEditLink: "Insertar o editar enlace",
    linkUrlAria: "URL del enlace",
    applyLink: "Aplicar enlace",
    removeLink: "Eliminar enlace",
    cancelLinkAria: "Cancelar enlace",
    cancelTitle: "Cancelar",
    invalidLinkError:
      "Introduce una URL http(s), mailto o relativa válida.",
    undo: "Deshacer (Ctrl+Z)",
    redo: "Rehacer (Ctrl+Y)",
  },
  updatePrompt: {
    regionAria: (version) => `Actualización disponible ${version}`,
    title: (version) => `Actualización disponible: ${version}`,
    dismissAria: "Descartar notificación de actualización",
    later: "Más tarde",
    noReleaseNotes: "No se proporcionaron notas de la versión.",
    installing: "Instalando…",
    updateAndRestart: "Actualizar y reiniciar",
    downloadUpdate: "Descargar actualización",
    skipVersion: "Omitir esta versión",
  },
  contextMenu: {
    openContainingFolder: "Abrir carpeta contenedora",
    copyPath: "Copiar ruta",
    close: "Cerrar",
    closeAll: "Cerrar todas las pestañas",
  },
  welcome: {
    ariaLabel: "Bienvenida",
    title: "Markdown Viewer",
    subtitle:
      "Lectura rápida y limpia de Markdown con GFM, matemáticas, diagramas Mermaid y edición dividida.",
    openFile: "Abrir archivo",
    dropHintBefore: "O arrastra y suelta archivos",
    dropHintAfter: "en cualquier lugar de esta ventana",
    recentFiles: "Archivos recientes",
    clear: "Limpiar",
    removeFromRecentAria: (name) => `Quitar ${name} de archivos recientes`,
    removeFromRecentTitle: "Quitar de archivos recientes",
    dropOverlay: "Suelta archivos Markdown para abrirlos",
  },
  dialogs: {
    unsavedTitle: "Cambios sin guardar",
    exitBody: (count) =>
      `Tienes cambios sin guardar en ${count} ${count === 1 ? "pestaña" : "pestañas"}. ¿Quieres descartar todos los cambios y salir?`,
    cancel: "Cancelar",
    discardAllAndExit: "Descartar todo y salir",
    closeTabBodySuffix:
      "tiene cambios sin guardar. ¿Quieres guardar antes de cerrar?",
    discardAndClose: "Descartar y cerrar",
    saveAndClose: "Guardar y cerrar",
    closeAllBody: (count) =>
      `${count} ${count === 1 ? "pestaña tiene" : "pestañas tienen"} cambios sin guardar. ¿Quieres guardar antes de cerrar todas las pestañas?`,
    discardAllAndClose: "Cerrar todo sin guardar",
    saveAllAndClose: "Guardar todo y cerrar",
  },
  status: {
    couldNotOpenFile: (message) => `No se pudo abrir el archivo: ${message}`,
    fileOpenFailed: (message) => `Error al abrir el archivo: ${message}`,
    couldNotReadFile: (name) => `No se pudo leer ${name}`,
    savedFile: (name) => `Guardado: ${name}`,
    savedMultiple: (count) => `${count} archivos guardados`,
    saveFailed: (message) => `Error al guardar: ${message}`,
    checkingUpdates: "Comprobando…",
    updateAvailable: (version) => `Actualización disponible: ${version}`,
    upToDate: "Actualizado",
    updatesDesktopOnly:
      "Las actualizaciones solo están disponibles en la aplicación de escritorio",
    updateCheckFailed: (message) =>
      `Error al buscar actualizaciones: ${message}`,
    updateFailed: (message) => `Error al actualizar: ${message}`,
    couldNotOpenDownload: (message) =>
      `No se pudo abrir la página de descarga: ${message}`,
    exportedFile: (name) => `Exportado: ${name}`,
    exportHtmlFailed: (message) => `Error al exportar HTML: ${message}`,
    failedOpenFolder: (message) => `No se pudo abrir la carpeta: ${message}`,
    failedCopyPath: (message) => `No se pudo copiar la ruta: ${message}`,
    reloadedFromDisk: (name) => `${name} recargado desde el disco`,
  },
  panes: {
    markdownEditorAria: "Editor Markdown",
    renderedDocumentAria: "Documento Markdown renderizado",
    richEditorAria: "Editor visual de Markdown",
  },
};

export const pl: Translations = {
  toolbar: {
    ariaLabel: "Akcje dokumentu",
    open: "Otwórz",
    openAria: "Otwórz plik Markdown (Ctrl+O)",
    openTitle: "Otwórz plik (Ctrl+O)",
    save: "Zapisz",
    saveAria: "Zapisz plik (Ctrl+S)",
    saveDirtyTitle: "Zapisz zmiany (Ctrl+S)",
    saveCleanTitle: "Brak niezapisanych zmian",
    viewModeGroupAria: "Tryb widoku",
    reader: "Podgląd",
    readerAria: "Tryb podglądu",
    readerTitle: "Tryb podglądu (Ctrl+E, aby przełączyć)",
    rich: "Wizualny",
    richAria: "Tryb edycji wizualnej",
    richTitle: "Wizualny edytor WYSIWYG (Ctrl+E, aby przełączyć)",
    split: "Podzielony",
    splitAria: "Tryb podzielony",
    splitTitle: "Widok podzielony — Markdown i podgląd (Ctrl+E, aby przełączyć)",
    outline: "Konspekt",
    outlineAria: "Pokaż lub ukryj panel konspektu (Ctrl+Shift+O)",
    outlineTitle: "Pokaż/ukryj konspekt (Ctrl+Shift+O)",
    find: "Szukaj",
    findAria: "Szukaj w dokumencie (Ctrl+F)",
    findTitle: "Szukaj w dokumencie (Ctrl+F)",
    zoomAria: (zoom) => `Powiększenie: ${zoom}%`,
    zoomTitle: (zoom) => `Powiększenie: ${zoom}% (Ctrl+/-/0)`,
    zoomControlsAria: "Sterowanie powiększeniem",
    zoomOutAria: "Pomniejsz",
    zoomOutTitle: "Pomniejsz (Ctrl+-)",
    zoomLevelAria: "Poziom powiększenia",
    zoomInAria: "Powiększ",
    zoomInTitle: "Powiększ (Ctrl++)",
    zoomResetAria: "Resetuj powiększenie do 100%",
    zoomResetTitle: "Resetuj powiększenie (Ctrl+0)",
    export: "Eksportuj",
    exportAria: "Eksportuj dokument",
    exportTitle: "Eksportuj dokument",
    exportOptionsAria: "Opcje eksportu",
    exportHtml: "Eksportuj do HTML",
    exportPdf: "Eksportuj do PDF",
    switchToDark: "Przełącz na ciemny motyw",
    switchToLight: "Przełącz na jasny motyw",
    updatePill: (version) => `Aktualizacja ${version}`,
    updatePillAria: (version) => `Dostępna aktualizacja ${version}`,
    updatePillTitle: (version) =>
      `Dostępna aktualizacja ${version} — zobacz listę zmian`,
    settingsAria: "Otwórz ustawienia (Ctrl+,)",
    settingsTitle: "Ustawienia (Ctrl+,)",
  },
  settings: {
    title: "Ustawienia",
    closeAria: "Zamknij ustawienia",
    closeTitle: "Zamknij (Esc)",
    categoriesAria: "Kategorie ustawień",
    tabs: {
      appearance: "Wygląd",
      behavior: "Zachowanie",
      editor: "Edytor",
    },
    theme: "Motyw",
    themeHint: "Wybierz motyw kolorystyczny lub dopasuj go do systemu.",
    themeOptions: {
      light: "Jasny",
      dark: "Ciemny",
      system: "Systemowy",
    },
    fontFamily: "Czcionka",
    fontFamilyHint: "Krój pisma używany do czytania dokumentów Markdown.",
    fontFamilyOptions: {
      sans: "Sans",
      serif: "Serif",
      mono: "Mono",
    },
    fontSize: "Rozmiar czcionki",
    fontSizeHint: "Podstawowy rozmiar tekstu dla renderowanego Markdown.",
    lineHeight: "Interlinia",
    lineHeightHint: "Pionowy odstęp między wierszami tekstu.",
    maxWidth: "Maksymalna szerokość",
    maxWidthHint: "Maksymalna szerokość kolumny dokumentu.",
    zoom: "Powiększenie",
    zoomHint: (min, max) => `Skalowanie widoku dokumentu (od ${min}% do ${max}%).`,
    language: "Język",
    languageHint: "Wybierz język interfejsu lub dopasuj go do systemu.",
    languageOptions: {
      system: "Systemowy",
      en: "English",
      fr: "Français",
      de: "Deutsch",
      es: "Español",
      pl: "Polski",
      it: "Italiano",
      pt: "Português",
      nl: "Nederlands",
    },
    defaultMode: "Tryb domyślny",
    defaultModeHint: "Początkowy tryb widoku przy otwieraniu pliku.",
    defaultModeOptions: {
      reader: "Podgląd",
      split: "Podzielony",
    },
    liveReload: "Automatyczne odświeżanie",
    liveReloadHint:
      "Automatycznie odświeża widok, gdy plik zmieni się na dysku.",
    restoreTabs: "Przywracaj karty",
    restoreTabsHint: "Otwiera ponownie poprzednie pliki przy uruchomieniu.",
    openExternalLinks: "Otwieraj linki zewnętrzne",
    openExternalLinksHint:
      "Otwiera linki http/https w domyślnej przeglądarce.",
    checkUpdatesOnStartup: "Sprawdzaj aktualizacje przy starcie",
    checkUpdatesOnStartupHint:
      "Automatycznie sprawdza dostępność nowych wersji podczas uruchamiania.",
    updates: "Aktualizacje",
    updatesHint: "Sprawdź na GitHub Releases, czy dostępna jest nowsza wersja.",
    viewPatchNotes: "Zobacz listę zmian",
    checkForUpdates: "Sprawdź aktualizacje",
    lineNumbers: "Numery linii",
    lineNumbersHint: "Wyświetla numery linii na marginesie edytora podzielonego.",
    wordWrap: "Zawijanie wierszy",
    wordWrapHint: "Zawija długie wiersze w edytorze Markdown.",
    tabSize: "Rozmiar tabulatora",
    tabSizeHint: "Liczba spacji wstawianych na poziom wcięcia.",
    autoSave: "Autozapis",
    autoSaveHint: "Automatycznie zapisuje zmiany po krótkiej przerwie.",
    resetToDefaults: "Przywróć domyślne",
    done: "Gotowe",
  },
  statusBar: {
    ariaLabel: "Pasek stanu",
    stats: (words, lines) =>
      `${words} ${plPlural(words, "słowo", "słowa", "słów")} · ${lines} ${plPlural(lines, "linia", "linie", "linii")}`,
    zoomHint: "Ctrl+Kółko / Ctrl+±, aby powiększyć",
    zoomOutAria: "Pomniejsz",
    zoomOutTitle: "Pomniejsz (Ctrl+-)",
    zoomResetAria: "Resetuj powiększenie do 100%",
    zoomResetTitle: "Resetuj powiększenie (Ctrl+0) · Ctrl+Kółko, aby powiększyć",
    zoomInAria: "Powiększ",
    zoomInTitle: "Powiększ (Ctrl+=)",
  },
  tabBar: {
    tablistAria: "Otwarte dokumenty",
    unsavedChanges: "Niezapisane zmiany",
    closeTab: (name) => `Zamknij ${name}`,
    scrollLeft: "Przewiń karty w lewo",
    scrollRight: "Przewiń karty w prawo",
  },
  searchBar: {
    ariaLabel: "Szukaj w dokumencie",
    placeholder: "Szukaj w dokumencie…",
    zeroResults: "0 wyników",
    prevMatch: "Poprzednie dopasowanie (Shift+Enter)",
    nextMatch: "Następne dopasowanie (Enter)",
    closeAria: "Zamknij wyszukiwanie (Escape)",
    closeTitle: "Zamknij (Escape)",
  },
  outline: {
    asideAria: "Konspekt dokumentu",
    title: "Konspekt",
    collapseAria: "Zwiń panel konspektu",
    collapseTitle: "Zwiń konspekt (Ctrl+Shift+O)",
    empty: "Brak nagłówków w tym dokumencie",
    headingsAria: "Nagłówki",
  },
  conflict: {
    changedSuffix:
      "został zmieniony na dysku, podczas gdy masz niezapisane zmiany.",
    changedGeneric:
      "Ten plik został zmieniony na dysku, podczas gdy masz niezapisane zmiany.",
    reloadFromDisk: "Wczytaj ponownie z dysku",
    keepMyEdits: "Zachowaj moje zmiany",
  },
  richEditor: {
    editorAria: "Wizualny edytor Markdown",
    toolbarAria: "Formatowanie tekstu",
    bold: "Pogrubienie (Ctrl+B)",
    italic: "Kursywa (Ctrl+I)",
    strikethrough: "Przekreślenie",
    heading1: "Nagłówek 1",
    heading2: "Nagłówek 2",
    heading3: "Nagłówek 3",
    bulletList: "Lista punktowana",
    orderedList: "Lista numerowana",
    checklist: "Lista zadań",
    blockquote: "Cytat",
    inlineCode: "Kod w wierszu",
    codeBlock: "Blok kodu",
    insertOrEditLink: "Wstaw lub edytuj link",
    linkUrlAria: "Adres URL linku",
    applyLink: "Zastosuj link",
    removeLink: "Usuń link",
    cancelLinkAria: "Anuluj link",
    cancelTitle: "Anuluj",
    invalidLinkError:
      "Wpisz prawidłowy adres URL http(s), mailto lub względny.",
    undo: "Cofnij (Ctrl+Z)",
    redo: "Ponów (Ctrl+Y)",
  },
  updatePrompt: {
    regionAria: (version) => `Dostępna aktualizacja ${version}`,
    title: (version) => `Dostępna aktualizacja: ${version}`,
    dismissAria: "Zamknij powiadomienie o aktualizacji",
    later: "Później",
    noReleaseNotes: "Brak informacji o wydaniu.",
    installing: "Instalowanie…",
    updateAndRestart: "Zaktualizuj i uruchom ponownie",
    downloadUpdate: "Pobierz aktualizację",
    skipVersion: "Pomiń tę wersję",
  },
  contextMenu: {
    openContainingFolder: "Otwórz folder zawierający",
    copyPath: "Kopiuj ścieżkę",
    close: "Zamknij",
    closeAll: "Zamknij wszystkie karty",
  },
  welcome: {
    ariaLabel: "Witaj",
    title: "Markdown Viewer",
    subtitle:
      "Szybkie i przejrzyste czytanie Markdown z obsługą GFM, wzorów matematycznych, diagramów Mermaid i trybu podzielonego.",
    openFile: "Otwórz plik",
    dropHintBefore: "Lub przeciągnij i upuść pliki",
    dropHintAfter: "w dowolnym miejscu tego okna",
    recentFiles: "Ostatnie pliki",
    clear: "Wyczyść",
    removeFromRecentAria: (name) => `Usuń ${name} z ostatnich plików`,
    removeFromRecentTitle: "Usuń z ostatnich plików",
    dropOverlay: "Upuść pliki Markdown, aby je otworzyć",
  },
  dialogs: {
    unsavedTitle: "Niezapisane zmiany",
    exitBody: (count) =>
      `Masz niezapisane zmiany w ${count} ${count === 1 ? "karcie" : "kartach"}. Czy chcesz odrzucić wszystkie zmiany i zamknąć aplikację?`,
    cancel: "Anuluj",
    discardAllAndExit: "Odrzuć wszystko i zamknij",
    closeTabBodySuffix:
      "zawiera niezapisane zmiany. Czy chcesz zapisać przed zamknięciem?",
    discardAndClose: "Odrzuć i zamknij",
    saveAndClose: "Zapisz i zamknij",
    closeAllBody: (count) =>
      `${count} ${plPlural(count, "karta ma", "karty mają", "kart ma")} niezapisane zmiany. Czy chcesz zapisać przed zamknięciem wszystkich kart?`,
    discardAllAndClose: "Zamknij wszystko bez zapisywania",
    saveAllAndClose: "Zapisz wszystko i zamknij",
  },
  status: {
    couldNotOpenFile: (message) => `Nie udało się otworzyć pliku: ${message}`,
    fileOpenFailed: (message) => `Błąd otwierania pliku: ${message}`,
    couldNotReadFile: (name) => `Nie udało się odczytać pliku ${name}`,
    savedFile: (name) => `Zapisano: ${name}`,
    savedMultiple: (count) =>
      `Zapisano ${count} ${plPlural(count, "plik", "pliki", "plików")}`,
    saveFailed: (message) => `Zapisywanie nie powiodło się: ${message}`,
    checkingUpdates: "Sprawdzanie…",
    updateAvailable: (version) => `Dostępna aktualizacja: ${version}`,
    upToDate: "Aktualna wersja",
    updatesDesktopOnly:
      "Aktualizacje są dostępne tylko w aplikacji komputerowej",
    updateCheckFailed: (message) =>
      `Nie udało się sprawdzić aktualizacji: ${message}`,
    updateFailed: (message) => `Aktualizacja nie powiodła się: ${message}`,
    couldNotOpenDownload: (message) =>
      `Nie udało się otworzyć strony pobierania: ${message}`,
    exportedFile: (name) => `Wyeksportowano: ${name}`,
    exportHtmlFailed: (message) => `Eksport do HTML nie powiódł się: ${message}`,
    failedOpenFolder: (message) => `Nie udało się otworzyć folderu: ${message}`,
    failedCopyPath: (message) => `Nie udało się skopiować ścieżki: ${message}`,
    reloadedFromDisk: (name) => `Wczytano ponownie ${name} z dysku`,
  },
  panes: {
    markdownEditorAria: "Edytor Markdown",
    renderedDocumentAria: "Renderowany dokument Markdown",
    richEditorAria: "Wizualny edytor Markdown",
  },
};

export const it: Translations = {
  toolbar: {
    ariaLabel: "Azioni del documento",
    open: "Apri",
    openAria: "Apri file Markdown (Ctrl+O)",
    openTitle: "Apri file (Ctrl+O)",
    save: "Salva",
    saveAria: "Salva file (Ctrl+S)",
    saveDirtyTitle: "Salva modifiche (Ctrl+S)",
    saveCleanTitle: "Nessuna modifica non salvata",
    viewModeGroupAria: "Modalità di visualizzazione",
    reader: "Lettura",
    readerAria: "Modalità lettura",
    readerTitle: "Modalità lettura (Ctrl+E per cambiare)",
    rich: "Visuale",
    richAria: "Modalità modifica visuale",
    richTitle: "Editor visuale WYSIWYG (Ctrl+E per cambiare)",
    split: "Divisa",
    splitAria: "Modalità modifica divisa",
    splitTitle: "Vista divisa Markdown e anteprima (Ctrl+E per cambiare)",
    outline: "Struttura",
    outlineAria: "Mostra o nascondi la barra della struttura (Ctrl+Shift+O)",
    outlineTitle: "Mostra/nascondi struttura (Ctrl+Shift+O)",
    find: "Trova",
    findAria: "Trova nel documento (Ctrl+F)",
    findTitle: "Trova nel documento (Ctrl+F)",
    zoomAria: (zoom) => `Zoom: ${zoom}%`,
    zoomTitle: (zoom) => `Zoom: ${zoom}% (Ctrl+/-/0)`,
    zoomControlsAria: "Controlli zoom",
    zoomOutAria: "Riduci zoom",
    zoomOutTitle: "Riduci zoom (Ctrl+-)",
    zoomLevelAria: "Livello di zoom",
    zoomInAria: "Aumenta zoom",
    zoomInTitle: "Aumenta zoom (Ctrl++)",
    zoomResetAria: "Ripristina zoom al 100%",
    zoomResetTitle: "Ripristina zoom (Ctrl+0)",
    export: "Esporta",
    exportAria: "Esporta documento",
    exportTitle: "Esporta documento",
    exportOptionsAria: "Opzioni di esportazione",
    exportHtml: "Esporta in HTML",
    exportPdf: "Esporta in PDF",
    switchToDark: "Passa al tema scuro",
    switchToLight: "Passa al tema chiaro",
    updatePill: (version) => `Aggiornamento ${version}`,
    updatePillAria: (version) => `Aggiornamento ${version} disponibile`,
    updatePillTitle: (version) =>
      `Aggiornamento ${version} disponibile — visualizza le note di rilascio`,
    settingsAria: "Apri impostazioni (Ctrl+,)",
    settingsTitle: "Impostazioni (Ctrl+,)",
  },
  settings: {
    title: "Impostazioni",
    closeAria: "Chiudi impostazioni",
    closeTitle: "Chiudi (Esc)",
    categoriesAria: "Categorie impostazioni",
    tabs: {
      appearance: "Aspetto",
      behavior: "Comportamento",
      editor: "Editor",
    },
    theme: "Tema",
    themeHint: "Scegli un tema cromatico o segui le preferenze del sistema.",
    themeOptions: {
      light: "Chiaro",
      dark: "Scuro",
      system: "Sistema",
    },
    fontFamily: "Carattere",
    fontFamilyHint: "Tipo di carattere usato per leggere i documenti Markdown.",
    fontFamilyOptions: {
      sans: "Sans",
      serif: "Serif",
      mono: "Mono",
    },
    fontSize: "Dimensione carattere",
    fontSizeHint: "Dimensione base del testo per il Markdown renderizzato.",
    lineHeight: "Interlinea",
    lineHeightHint: "Spaziatura verticale tra le righe di testo.",
    maxWidth: "Larghezza massima",
    maxWidthHint: "Larghezza massima della colonna del documento.",
    zoom: "Zoom",
    zoomHint: (min, max) => `Scala di visualizzazione del documento (da ${min}% a ${max}%).`,
    language: "Lingua",
    languageHint:
      "Scegli la lingua dell'interfaccia o segui le preferenze del sistema.",
    languageOptions: {
      system: "Sistema",
      en: "English",
      fr: "Français",
      de: "Deutsch",
      es: "Español",
      pl: "Polski",
      it: "Italiano",
      pt: "Português",
      nl: "Nederlands",
    },
    defaultMode: "Modalità predefinita",
    defaultModeHint: "Modalità di visualizzazione iniziale all'apertura di un file.",
    defaultModeOptions: {
      reader: "Lettura",
      split: "Divisa",
    },
    liveReload: "Ricarica automatica",
    liveReloadHint:
      "Aggiorna automaticamente quando il file viene modificato su disco.",
    restoreTabs: "Ripristina schede",
    restoreTabsHint: "Riapri all'avvio i file precedentemente aperti.",
    openExternalLinks: "Apri link esterni",
    openExternalLinksHint:
      "Apre i link http/https nel browser predefinito.",
    checkUpdatesOnStartup: "Controlla aggiornamenti all'avvio",
    checkUpdatesOnStartupHint:
      "Controlla automaticamente nuove versioni all'avvio dell'app.",
    updates: "Aggiornamenti",
    updatesHint: "Controlla su GitHub Releases se è disponibile una versione più recente.",
    viewPatchNotes: "Visualizza note di rilascio",
    checkForUpdates: "Controlla aggiornamenti",
    lineNumbers: "Numeri di riga",
    lineNumbersHint: "Mostra i numeri di riga nel margine dell'editor diviso.",
    wordWrap: "A capo automatico",
    wordWrapHint: "Manda a capo le righe lunghe nell'editor Markdown.",
    tabSize: "Dimensione tabulazione",
    tabSizeHint: "Numero di spazi inseriti per ogni livello di rientro.",
    autoSave: "Salvataggio automatico",
    autoSaveHint: "Salva automaticamente le modifiche dopo una breve pausa.",
    resetToDefaults: "Ripristina predefiniti",
    done: "Fatto",
  },
  statusBar: {
    ariaLabel: "Barra di stato",
    stats: (words, lines) =>
      `${words} ${words === 1 ? "parola" : "parole"} · ${lines} ${lines === 1 ? "riga" : "righe"}`,
    zoomHint: "Ctrl+Rotella / Ctrl+± per lo zoom",
    zoomOutAria: "Riduci zoom",
    zoomOutTitle: "Riduci zoom (Ctrl+-)",
    zoomResetAria: "Ripristina zoom al 100%",
    zoomResetTitle: "Ripristina zoom (Ctrl+0) · Ctrl+Rotella per lo zoom",
    zoomInAria: "Aumenta zoom",
    zoomInTitle: "Aumenta zoom (Ctrl+=)",
  },
  tabBar: {
    tablistAria: "Documenti aperti",
    unsavedChanges: "Modifiche non salvate",
    closeTab: (name) => `Chiudi ${name}`,
    scrollLeft: "Scorri le schede a sinistra",
    scrollRight: "Scorri le schede a destra",
  },
  searchBar: {
    ariaLabel: "Trova nel documento",
    placeholder: "Trova nel documento…",
    zeroResults: "0 risultati",
    prevMatch: "Risultato precedente (Shift+Invio)",
    nextMatch: "Risultato successivo (Invio)",
    closeAria: "Chiudi ricerca (Esc)",
    closeTitle: "Chiudi (Esc)",
  },
  outline: {
    asideAria: "Struttura del documento",
    title: "Struttura",
    collapseAria: "Comprimi barra della struttura",
    collapseTitle: "Comprimi struttura (Ctrl+Shift+O)",
    empty: "Nessuna intestazione in questo documento",
    headingsAria: "Intestazioni",
  },
  conflict: {
    changedSuffix:
      "è stato modificato su disco mentre hai modifiche non salvate.",
    changedGeneric:
      "Questo file è stato modificato su disco mentre hai modifiche non salvate.",
    reloadFromDisk: "Ricarica da disco",
    keepMyEdits: "Mantieni le mie modifiche",
  },
  richEditor: {
    editorAria: "Editor visuale Markdown",
    toolbarAria: "Formattazione del testo",
    bold: "Grassetto (Ctrl+B)",
    italic: "Corsivo (Ctrl+I)",
    strikethrough: "Barrato",
    heading1: "Titolo 1",
    heading2: "Titolo 2",
    heading3: "Titolo 3",
    bulletList: "Elenco puntato",
    orderedList: "Elenco numerato",
    checklist: "Elenco attività",
    blockquote: "Citazione",
    inlineCode: "Codice in linea",
    codeBlock: "Blocco di codice",
    insertOrEditLink: "Inserisci o modifica link",
    linkUrlAria: "URL del link",
    applyLink: "Applica link",
    removeLink: "Rimuovi link",
    cancelLinkAria: "Annulla link",
    cancelTitle: "Annulla",
    invalidLinkError:
      "Inserisci un URL http(s), mailto o relativo valido.",
    undo: "Annulla (Ctrl+Z)",
    redo: "Ripeti (Ctrl+Y)",
  },
  updatePrompt: {
    regionAria: (version) => `Aggiornamento disponibile ${version}`,
    title: (version) => `Aggiornamento disponibile: ${version}`,
    dismissAria: "Chiudi notifica di aggiornamento",
    later: "Più tardi",
    noReleaseNotes: "Nessuna nota di rilascio fornita.",
    installing: "Installazione…",
    updateAndRestart: "Aggiorna e riavvia",
    downloadUpdate: "Scarica aggiornamento",
    skipVersion: "Salta questa versione",
  },
  contextMenu: {
    openContainingFolder: "Apri cartella contenitore",
    copyPath: "Copia percorso",
    close: "Chiudi",
    closeAll: "Chiudi tutte le schede",
  },
  welcome: {
    ariaLabel: "Benvenuto",
    title: "Markdown Viewer",
    subtitle:
      "Lettura Markdown rapida e pulita con GFM, formule matematiche, diagrammi Mermaid e modifica divisa.",
    openFile: "Apri file",
    dropHintBefore: "Oppure trascina e rilascia file",
    dropHintAfter: "ovunque in questa finestra",
    recentFiles: "File recenti",
    clear: "Svuota",
    removeFromRecentAria: (name) => `Rimuovi ${name} dai file recenti`,
    removeFromRecentTitle: "Rimuovi dai file recenti",
    dropOverlay: "Rilascia i file Markdown per aprirli",
  },
  dialogs: {
    unsavedTitle: "Modifiche non salvate",
    exitBody: (count) =>
      `Hai modifiche non salvate in ${count} ${count === 1 ? "scheda" : "schede"}. Vuoi scartare tutte le modifiche e uscire?`,
    cancel: "Annulla",
    discardAllAndExit: "Scarta tutto ed esci",
    closeTabBodySuffix:
      "contiene modifiche non salvate. Vuoi salvare prima di chiudere?",
    discardAndClose: "Scarta e chiudi",
    saveAndClose: "Salva e chiudi",
    closeAllBody: (count) =>
      `${count} ${count === 1 ? "scheda contiene" : "schede contengono"} modifiche non salvate. Vuoi salvare prima di chiudere tutte le schede?`,
    discardAllAndClose: "Chiudi tutto senza salvare",
    saveAllAndClose: "Salva tutto e chiudi",
  },
  status: {
    couldNotOpenFile: (message) => `Impossibile aprire il file: ${message}`,
    fileOpenFailed: (message) => `Apertura del file non riuscita: ${message}`,
    couldNotReadFile: (name) => `Impossibile leggere ${name}`,
    savedFile: (name) => `Salvato: ${name}`,
    savedMultiple: (count) => `${count} file salvati`,
    saveFailed: (message) => `Salvataggio non riuscito: ${message}`,
    checkingUpdates: "Controllo in corso…",
    updateAvailable: (version) => `Aggiornamento disponibile: ${version}`,
    upToDate: "Aggiornato",
    updatesDesktopOnly:
      "Gli aggiornamenti sono disponibili solo nell'app desktop",
    updateCheckFailed: (message) =>
      `Controllo aggiornamenti non riuscito: ${message}`,
    updateFailed: (message) => `Aggiornamento non riuscito: ${message}`,
    couldNotOpenDownload: (message) =>
      `Impossibile aprire la pagina di download: ${message}`,
    exportedFile: (name) => `Esportato: ${name}`,
    exportHtmlFailed: (message) => `Esportazione HTML non riuscita: ${message}`,
    failedOpenFolder: (message) => `Impossibile aprire la cartella: ${message}`,
    failedCopyPath: (message) => `Impossibile copiare il percorso: ${message}`,
    reloadedFromDisk: (name) => `${name} ricaricato da disco`,
  },
  panes: {
    markdownEditorAria: "Editor Markdown",
    renderedDocumentAria: "Documento Markdown renderizzato",
    richEditorAria: "Editor visuale Markdown",
  },
};

export const pt: Translations = {
  toolbar: {
    ariaLabel: "Ações do documento",
    open: "Abrir",
    openAria: "Abrir ficheiro Markdown (Ctrl+O)",
    openTitle: "Abrir ficheiro (Ctrl+O)",
    save: "Guardar",
    saveAria: "Guardar ficheiro (Ctrl+S)",
    saveDirtyTitle: "Guardar alterações (Ctrl+S)",
    saveCleanTitle: "Sem alterações por guardar",
    viewModeGroupAria: "Modo de visualização",
    reader: "Leitura",
    readerAria: "Modo de leitura",
    readerTitle: "Modo de leitura (Ctrl+E para alternar)",
    rich: "Visual",
    richAria: "Modo de edição visual",
    richTitle: "Editor visual WYSIWYG (Ctrl+E para alternar)",
    split: "Dividido",
    splitAria: "Modo de edição dividido",
    splitTitle: "Vista dividida de Markdown e pré-visualização (Ctrl+E para alternar)",
    outline: "Estrutura",
    outlineAria: "Mostrar ou ocultar painel de estrutura (Ctrl+Shift+O)",
    outlineTitle: "Mostrar/ocultar estrutura (Ctrl+Shift+O)",
    find: "Procurar",
    findAria: "Procurar no documento (Ctrl+F)",
    findTitle: "Procurar no documento (Ctrl+F)",
    zoomAria: (zoom) => `Zoom: ${zoom}%`,
    zoomTitle: (zoom) => `Zoom: ${zoom}% (Ctrl+/-/0)`,
    zoomControlsAria: "Controlos de zoom",
    zoomOutAria: "Diminuir zoom",
    zoomOutTitle: "Diminuir zoom (Ctrl+-)",
    zoomLevelAria: "Nível de zoom",
    zoomInAria: "Aumentar zoom",
    zoomInTitle: "Aumentar zoom (Ctrl++)",
    zoomResetAria: "Repor zoom para 100%",
    zoomResetTitle: "Repor zoom (Ctrl+0)",
    export: "Exportar",
    exportAria: "Exportar documento",
    exportTitle: "Exportar documento",
    exportOptionsAria: "Opções de exportação",
    exportHtml: "Exportar HTML",
    exportPdf: "Exportar PDF",
    switchToDark: "Mudar para tema escuro",
    switchToLight: "Mudar para tema claro",
    updatePill: (version) => `Atualização ${version}`,
    updatePillAria: (version) => `Atualização ${version} disponível`,
    updatePillTitle: (version) =>
      `Atualização ${version} disponível — ver notas de lançamento`,
    settingsAria: "Abrir definições (Ctrl+,)",
    settingsTitle: "Definições (Ctrl+,)",
  },
  settings: {
    title: "Definições",
    closeAria: "Fechar definições",
    closeTitle: "Fechar (Esc)",
    categoriesAria: "Categorias de definições",
    tabs: {
      appearance: "Aparência",
      behavior: "Comportamento",
      editor: "Editor",
    },
    theme: "Tema",
    themeHint: "Escolha um tema de cor ou siga a preferência do sistema.",
    themeOptions: {
      light: "Claro",
      dark: "Escuro",
      system: "Sistema",
    },
    fontFamily: "Tipo de letra",
    fontFamilyHint: "Tipo de letra usado para ler documentos Markdown.",
    fontFamilyOptions: {
      sans: "Sans",
      serif: "Serif",
      mono: "Mono",
    },
    fontSize: "Tamanho da letra",
    fontSizeHint: "Tamanho de texto base para Markdown renderizado.",
    lineHeight: "Altura da linha",
    lineHeightHint: "Espaçamento vertical entre linhas de texto.",
    maxWidth: "Largura máxima",
    maxWidthHint: "Largura máxima da coluna do documento.",
    zoom: "Zoom",
    zoomHint: (min, max) => `Escala de visualização do documento (${min}% a ${max}%).`,
    language: "Idioma",
    languageHint:
      "Escolha o idioma da interface ou siga a preferência do sistema.",
    languageOptions: {
      system: "Sistema",
      en: "English",
      fr: "Français",
      de: "Deutsch",
      es: "Español",
      pl: "Polski",
      it: "Italiano",
      pt: "Português",
      nl: "Nederlands",
    },
    defaultMode: "Modo predefinido",
    defaultModeHint: "Modo de visualização inicial ao abrir um ficheiro.",
    defaultModeOptions: {
      reader: "Leitura",
      split: "Dividido",
    },
    liveReload: "Recarregamento automático",
    liveReloadHint:
      "Atualiza automaticamente quando o ficheiro muda no disco.",
    restoreTabs: "Restaurar separadores",
    restoreTabsHint: "Reabre no arranque os ficheiros abertos anteriormente.",
    openExternalLinks: "Abrir ligações externas",
    openExternalLinksHint:
      "Abre ligações http/https no navegador predefinido.",
    checkUpdatesOnStartup: "Procurar atualizações ao iniciar",
    checkUpdatesOnStartupHint:
      "Verifica automaticamente novas versões ao abrir a aplicação.",
    updates: "Atualizações",
    updatesHint: "Verifique no GitHub Releases se existe uma versão mais recente.",
    viewPatchNotes: "Ver notas de lançamento",
    checkForUpdates: "Procurar atualizações",
    lineNumbers: "Números de linha",
    lineNumbersHint: "Mostra os números de linha na margem do editor dividido.",
    wordWrap: "Quebra de linha",
    wordWrapHint: "Quebra linhas longas dentro do editor Markdown.",
    tabSize: "Tamanho da tabulação",
    tabSizeHint: "Número de espaços inseridos por nível de indentação.",
    autoSave: "Gravação automática",
    autoSaveHint: "Guarda automaticamente as alterações após uma breve pausa.",
    resetToDefaults: "Repor predefinições",
    done: "Concluído",
  },
  statusBar: {
    ariaLabel: "Barra de estado",
    stats: (words, lines) =>
      `${words} ${words === 1 ? "palavra" : "palavras"} · ${lines} ${lines === 1 ? "linha" : "linhas"}`,
    zoomHint: "Ctrl+Roda / Ctrl+± para zoom",
    zoomOutAria: "Diminuir zoom",
    zoomOutTitle: "Diminuir zoom (Ctrl+-)",
    zoomResetAria: "Repor zoom para 100%",
    zoomResetTitle: "Repor zoom (Ctrl+0) · Ctrl+Roda para zoom",
    zoomInAria: "Aumentar zoom",
    zoomInTitle: "Aumentar zoom (Ctrl+=)",
  },
  tabBar: {
    tablistAria: "Documentos abertos",
    unsavedChanges: "Alterações por guardar",
    closeTab: (name) => `Fechar ${name}`,
    scrollLeft: "Deslocar separadores para a esquerda",
    scrollRight: "Deslocar separadores para a direita",
  },
  searchBar: {
    ariaLabel: "Procurar no documento",
    placeholder: "Procurar no documento…",
    zeroResults: "0 resultados",
    prevMatch: "Resultado anterior (Shift+Enter)",
    nextMatch: "Resultado seguinte (Enter)",
    closeAria: "Fechar procura (Escape)",
    closeTitle: "Fechar (Escape)",
  },
  outline: {
    asideAria: "Estrutura do documento",
    title: "Estrutura",
    collapseAria: "Recolher painel de estrutura",
    collapseTitle: "Recolher estrutura (Ctrl+Shift+O)",
    empty: "Sem cabeçalhos neste documento",
    headingsAria: "Cabeçalhos",
  },
  conflict: {
    changedSuffix:
      "foi alterado no disco enquanto tem alterações por guardar.",
    changedGeneric:
      "Este ficheiro foi alterado no disco enquanto tem alterações por guardar.",
    reloadFromDisk: "Recarregar do disco",
    keepMyEdits: "Manter as minhas alterações",
  },
  richEditor: {
    editorAria: "Editor visual de Markdown",
    toolbarAria: "Formatação de texto",
    bold: "Negrito (Ctrl+B)",
    italic: "Itálico (Ctrl+I)",
    strikethrough: "Rasurado",
    heading1: "Título 1",
    heading2: "Título 2",
    heading3: "Título 3",
    bulletList: "Lista com marcadores",
    orderedList: "Lista numerada",
    checklist: "Lista de tarefas",
    blockquote: "Citação",
    inlineCode: "Código em linha",
    codeBlock: "Bloco de código",
    insertOrEditLink: "Inserir ou editar ligação",
    linkUrlAria: "URL da ligação",
    applyLink: "Aplicar ligação",
    removeLink: "Remover ligação",
    cancelLinkAria: "Cancelar ligação",
    cancelTitle: "Cancelar",
    invalidLinkError:
      "Introduza um URL http(s), mailto ou relativo válido.",
    undo: "Desfazer (Ctrl+Z)",
    redo: "Refazer (Ctrl+Y)",
  },
  updatePrompt: {
    regionAria: (version) => `Atualização disponível ${version}`,
    title: (version) => `Atualização disponível: ${version}`,
    dismissAria: "Dispensar notificação de atualização",
    later: "Mais tarde",
    noReleaseNotes: "Sem notas de lançamento disponíveis.",
    installing: "A instalar…",
    updateAndRestart: "Atualizar e reiniciar",
    downloadUpdate: "Transferir atualização",
    skipVersion: "Ignorar esta versão",
  },
  contextMenu: {
    openContainingFolder: "Abrir pasta de destino",
    copyPath: "Copiar caminho",
    close: "Fechar",
    closeAll: "Fechar todos os separadores",
  },
  welcome: {
    ariaLabel: "Bem-vindo",
    title: "Markdown Viewer",
    subtitle:
      "Leitura rápida e limpa de Markdown com GFM, matemática, diagramas Mermaid e edição dividida.",
    openFile: "Abrir ficheiro",
    dropHintBefore: "Ou arraste e largue ficheiros",
    dropHintAfter: "em qualquer parte desta janela",
    recentFiles: "Ficheiros recentes",
    clear: "Limpar",
    removeFromRecentAria: (name) => `Remover ${name} dos ficheiros recentes`,
    removeFromRecentTitle: "Remover dos ficheiros recentes",
    dropOverlay: "Largue ficheiros Markdown para abrir",
  },
  dialogs: {
    unsavedTitle: "Alterações por guardar",
    exitBody: (count) =>
      `Tem alterações por guardar em ${count} ${count === 1 ? "separador" : "separadores"}. Pretende descartar todas as alterações e sair?`,
    cancel: "Cancelar",
    discardAllAndExit: "Descartar tudo e sair",
    closeTabBodySuffix:
      "tem alterações por guardar. Pretende guardar antes de fechar?",
    discardAndClose: "Descartar e fechar",
    saveAndClose: "Guardar e fechar",
    closeAllBody: (count) =>
      `${count} ${count === 1 ? "separador tem" : "separadores têm"} alterações por guardar. Pretende guardar antes de fechar todos os separadores?`,
    discardAllAndClose: "Fechar tudo sem guardar",
    saveAllAndClose: "Guardar tudo e fechar",
  },
  status: {
    couldNotOpenFile: (message) => `Não foi possível abrir o ficheiro: ${message}`,
    fileOpenFailed: (message) => `Falha ao abrir o ficheiro: ${message}`,
    couldNotReadFile: (name) => `Não foi possível ler ${name}`,
    savedFile: (name) => `Guardado: ${name}`,
    savedMultiple: (count) => `${count} ficheiros guardados`,
    saveFailed: (message) => `Falha ao guardar: ${message}`,
    checkingUpdates: "A verificar…",
    updateAvailable: (version) => `Atualização disponível: ${version}`,
    upToDate: "Atualizado",
    updatesDesktopOnly:
      "As atualizações só estão disponíveis na aplicação de ambiente de trabalho",
    updateCheckFailed: (message) =>
      `Falha ao procurar atualizações: ${message}`,
    updateFailed: (message) => `Falha na atualização: ${message}`,
    couldNotOpenDownload: (message) =>
      `Não foi possível abrir a página de transferência: ${message}`,
    exportedFile: (name) => `Exportado: ${name}`,
    exportHtmlFailed: (message) => `Falha ao exportar HTML: ${message}`,
    failedOpenFolder: (message) => `Falha ao abrir a pasta: ${message}`,
    failedCopyPath: (message) => `Falha ao copiar o caminho: ${message}`,
    reloadedFromDisk: (name) => `${name} recarregado do disco`,
  },
  panes: {
    markdownEditorAria: "Editor Markdown",
    renderedDocumentAria: "Documento Markdown renderizado",
    richEditorAria: "Editor visual de Markdown",
  },
};

export const nl: Translations = {
  toolbar: {
    ariaLabel: "Documentacties",
    open: "Openen",
    openAria: "Markdown-bestand openen (Ctrl+O)",
    openTitle: "Bestand openen (Ctrl+O)",
    save: "Opslaan",
    saveAria: "Bestand opslaan (Ctrl+S)",
    saveDirtyTitle: "Wijzigingen opslaan (Ctrl+S)",
    saveCleanTitle: "Geen niet-opgeslagen wijzigingen",
    viewModeGroupAria: "Weergavemodus",
    reader: "Lezen",
    readerAria: "Leesmodus",
    readerTitle: "Leesmodus (Ctrl+E om te wisselen)",
    rich: "Visueel",
    richAria: "Visuele bewerkingsmodus",
    richTitle: "Visuele WYSIWYG-editor (Ctrl+E om te wisselen)",
    split: "Gesplitst",
    splitAria: "Gesplitste bewerkingsmodus",
    splitTitle: "Gesplitste Markdown- en voorbeeldweergave (Ctrl+E om te wisselen)",
    outline: "Overzicht",
    outlineAria: "Overzichtszijbalk tonen of verbergen (Ctrl+Shift+O)",
    outlineTitle: "Overzicht tonen/verbergen (Ctrl+Shift+O)",
    find: "Zoeken",
    findAria: "Zoeken in document (Ctrl+F)",
    findTitle: "Zoeken in document (Ctrl+F)",
    zoomAria: (zoom) => `Zoom: ${zoom}%`,
    zoomTitle: (zoom) => `Zoom: ${zoom}% (Ctrl+/-/0)`,
    zoomControlsAria: "Zoomregeling",
    zoomOutAria: "Uitzoomen",
    zoomOutTitle: "Uitzoomen (Ctrl+-)",
    zoomLevelAria: "Zoomniveau",
    zoomInAria: "Inzoomen",
    zoomInTitle: "Inzoomen (Ctrl++)",
    zoomResetAria: "Zoom terugzetten naar 100%",
    zoomResetTitle: "Zoom terugzetten (Ctrl+0)",
    export: "Exporteren",
    exportAria: "Document exporteren",
    exportTitle: "Document exporteren",
    exportOptionsAria: "Exportopties",
    exportHtml: "Exporteren als HTML",
    exportPdf: "Exporteren als PDF",
    switchToDark: "Naar donker thema schakelen",
    switchToLight: "Naar licht thema schakelen",
    updatePill: (version) => `Update ${version}`,
    updatePillAria: (version) => `Update ${version} beschikbaar`,
    updatePillTitle: (version) =>
      `Update ${version} beschikbaar — bekijk releaseopmerkingen`,
    settingsAria: "Instellingen openen (Ctrl+,)",
    settingsTitle: "Instellingen (Ctrl+,)",
  },
  settings: {
    title: "Instellingen",
    closeAria: "Instellingen sluiten",
    closeTitle: "Sluiten (Esc)",
    categoriesAria: "Instellingencategorieën",
    tabs: {
      appearance: "Weergave",
      behavior: "Gedrag",
      editor: "Editor",
    },
    theme: "Thema",
    themeHint: "Kies een kleurthema of volg de systeemvoorkeur.",
    themeOptions: {
      light: "Licht",
      dark: "Donker",
      system: "Systeem",
    },
    fontFamily: "Lettertype",
    fontFamilyHint: "Lettertype voor het lezen van Markdown-documenten.",
    fontFamilyOptions: {
      sans: "Sans",
      serif: "Serif",
      mono: "Mono",
    },
    fontSize: "Tekengrootte",
    fontSizeHint: "Basistekstgrootte voor weergegeven Markdown.",
    lineHeight: "Regelhoogte",
    lineHeightHint: "Verticale ruimte tussen tekstregels.",
    maxWidth: "Maximale breedte",
    maxWidthHint: "Maximale breedte van de documentkolom.",
    zoom: "Zoom",
    zoomHint: (min, max) => `Documentweergave schalen (${min}% tot ${max}%).`,
    language: "Taal",
    languageHint:
      "Kies de taal van de interface of volg de systeemvoorkeur.",
    languageOptions: {
      system: "Systeem",
      en: "English",
      fr: "Français",
      de: "Deutsch",
      es: "Español",
      pl: "Polski",
      it: "Italiano",
      pt: "Português",
      nl: "Nederlands",
    },
    defaultMode: "Standaardmodus",
    defaultModeHint: "Eerste weergavemodus bij het openen van een bestand.",
    defaultModeOptions: {
      reader: "Lezen",
      split: "Gesplitst",
    },
    liveReload: "Automatisch herladen",
    liveReloadHint:
      "Vernieuwt automatisch wanneer het bestand op schijf wordt gewijzigd.",
    restoreTabs: "Tabbladen herstellen",
    restoreTabsHint: "Opent eerder geopende bestanden opnieuw bij opstarten.",
    openExternalLinks: "Externe links openen",
    openExternalLinksHint:
      "Opent http/https-links in je standaardbrowser.",
    checkUpdatesOnStartup: "Controleren op updates bij opstarten",
    checkUpdatesOnStartupHint:
      "Controleert automatisch op nieuwe versies bij het starten van de app.",
    updates: "Updates",
    updatesHint: "Controleer GitHub Releases voor een nieuwere versie.",
    viewPatchNotes: "Releaseopmerkingen bekijken",
    checkForUpdates: "Controleren op updates",
    lineNumbers: "Regelnummers",
    lineNumbersHint: "Toon regelnummers in de marge van de gesplitste editor.",
    wordWrap: "Regelafbreking",
    wordWrapHint: "Breek lange regels automatisch af in de Markdown-editor.",
    tabSize: "Tabgrootte",
    tabSizeHint: "Aantal spaties per inspringingsniveau.",
    autoSave: "Automatisch opslaan",
    autoSaveHint: "Sla wijzigingen automatisch op na een korte pauze.",
    resetToDefaults: "Standaardwaarden herstellen",
    done: "Gereed",
  },
  statusBar: {
    ariaLabel: "Statusbalk",
    stats: (words, lines) =>
      `${words} ${words === 1 ? "woord" : "woorden"} · ${lines} ${lines === 1 ? "regel" : "regels"}`,
    zoomHint: "Ctrl+Muiswiel / Ctrl+± om te zoomen",
    zoomOutAria: "Uitzoomen",
    zoomOutTitle: "Uitzoomen (Ctrl+-)",
    zoomResetAria: "Zoom terugzetten naar 100%",
    zoomResetTitle: "Zoom terugzetten (Ctrl+0) · Ctrl+Muiswiel om te zoomen",
    zoomInAria: "Inzoomen",
    zoomInTitle: "Inzoomen (Ctrl+=)",
  },
  tabBar: {
    tablistAria: "Geopende documenten",
    unsavedChanges: "Niet-opgeslagen wijzigingen",
    closeTab: (name) => `${name} sluiten`,
    scrollLeft: "Tabbladen naar links scrollen",
    scrollRight: "Tabbladen naar rechts scrollen",
  },
  searchBar: {
    ariaLabel: "Zoeken in document",
    placeholder: "Zoeken in document…",
    zeroResults: "0 resultaten",
    prevMatch: "Vorig resultaat (Shift+Enter)",
    nextMatch: "Volgend resultaat (Enter)",
    closeAria: "Zoeken sluiten (Escape)",
    closeTitle: "Sluiten (Escape)",
  },
  outline: {
    asideAria: "Documentoverzicht",
    title: "Overzicht",
    collapseAria: "Overzichtszijbalk inklappen",
    collapseTitle: "Overzicht inklappen (Ctrl+Shift+O)",
    empty: "Geen koppen in dit document",
    headingsAria: "Koppen",
  },
  conflict: {
    changedSuffix:
      "is op schijf gewijzigd terwijl je niet-opgeslagen wijzigingen hebt.",
    changedGeneric:
      "Dit bestand is op schijf gewijzigd terwijl je niet-opgeslagen wijzigingen hebt.",
    reloadFromDisk: "Herladen vanaf schijf",
    keepMyEdits: "Mijn wijzigingen behouden",
  },
  richEditor: {
    editorAria: "Visuele Markdown-editor",
    toolbarAria: "Tekstopmaak",
    bold: "Vet (Ctrl+B)",
    italic: "Cursief (Ctrl+I)",
    strikethrough: "Doorgehaald",
    heading1: "Kop 1",
    heading2: "Kop 2",
    heading3: "Kop 3",
    bulletList: "Opsommingslijst",
    orderedList: "Genummerde lijst",
    checklist: "Takenlijst",
    blockquote: "Citaat",
    inlineCode: "Inline code",
    codeBlock: "Codeblok",
    insertOrEditLink: "Link invoegen of bewerken",
    linkUrlAria: "Link-URL",
    applyLink: "Link toepassen",
    removeLink: "Link verwijderen",
    cancelLinkAria: "Link annuleren",
    cancelTitle: "Annuleren",
    invalidLinkError:
      "Voer een geldige http(s)-, mailto- of relatieve URL in.",
    undo: "Ongedaan maken (Ctrl+Z)",
    redo: "Opnieuw uitvoeren (Ctrl+Y)",
  },
  updatePrompt: {
    regionAria: (version) => `Update beschikbaar ${version}`,
    title: (version) => `Update beschikbaar: ${version}`,
    dismissAria: "Updatemelding sluiten",
    later: "Later",
    noReleaseNotes: "Geen releaseopmerkingen beschikbaar.",
    installing: "Installeren…",
    updateAndRestart: "Updaten en herstarten",
    downloadUpdate: "Update downloaden",
    skipVersion: "Deze versie overslaan",
  },
  contextMenu: {
    openContainingFolder: "Bovenliggende map openen",
    copyPath: "Pad kopiëren",
    close: "Sluiten",
    closeAll: "Alle tabbladen sluiten",
  },
  welcome: {
    ariaLabel: "Welkom",
    title: "Markdown Viewer",
    subtitle:
      "Snel en overzichtelijk Markdown lezen met GFM, wiskunde, Mermaid-diagrammen en gesplitst bewerken.",
    openFile: "Bestand openen",
    dropHintBefore: "Of sleep bestanden",
    dropHintAfter: "ergens in dit venster",
    recentFiles: "Recente bestanden",
    clear: "Wissen",
    removeFromRecentAria: (name) => `${name} verwijderen uit recente bestanden`,
    removeFromRecentTitle: "Verwijderen uit recente bestanden",
    dropOverlay: "Zet Markdown-bestanden hier neer om te openen",
  },
  dialogs: {
    unsavedTitle: "Niet-opgeslagen wijzigingen",
    exitBody: (count) =>
      `Je hebt niet-opgeslagen wijzigingen in ${count} ${count === 1 ? "tabblad" : "tabbladen"}. Wil je alle wijzigingen negeren en afsluiten?`,
    cancel: "Annuleren",
    discardAllAndExit: "Alles negeren en afsluiten",
    closeTabBodySuffix:
      "bevat niet-opgeslagen wijzigingen. Wil je opslaan voordat je sluit?",
    discardAndClose: "Negeren en sluiten",
    saveAndClose: "Opslaan en sluiten",
    closeAllBody: (count) =>
      `${count} ${count === 1 ? "tabblad bevat" : "tabbladen bevatten"} niet-opgeslagen wijzigingen. Wil je opslaan voordat je alle tabbladen sluit?`,
    discardAllAndClose: "Alles sluiten zonder opslaan",
    saveAllAndClose: "Alles opslaan en sluiten",
  },
  status: {
    couldNotOpenFile: (message) => `Kon bestand niet openen: ${message}`,
    fileOpenFailed: (message) => `Openen van bestand mislukt: ${message}`,
    couldNotReadFile: (name) => `Kon ${name} niet lezen`,
    savedFile: (name) => `Opgeslagen: ${name}`,
    savedMultiple: (count) => `${count} bestanden opgeslagen`,
    saveFailed: (message) => `Opslaan mislukt: ${message}`,
    checkingUpdates: "Controleren…",
    updateAvailable: (version) => `Update beschikbaar: ${version}`,
    upToDate: "Actueel",
    updatesDesktopOnly: "Updates zijn alleen beschikbaar in de desktop-app",
    updateCheckFailed: (message) =>
      `Controleren op updates mislukt: ${message}`,
    updateFailed: (message) => `Update mislukt: ${message}`,
    couldNotOpenDownload: (message) =>
      `Kon downloadpagina niet openen: ${message}`,
    exportedFile: (name) => `Geëxporteerd: ${name}`,
    exportHtmlFailed: (message) => `HTML-export mislukt: ${message}`,
    failedOpenFolder: (message) => `Kon map niet openen: ${message}`,
    failedCopyPath: (message) => `Kon pad niet kopiëren: ${message}`,
    reloadedFromDisk: (name) => `${name} herladen vanaf schijf`,
  },
  panes: {
    markdownEditorAria: "Markdown-editor",
    renderedDocumentAria: "Weergegeven Markdown-document",
    richEditorAria: "Visuele Markdown-editor",
  },
};

export const TRANSLATIONS: Record<ResolvedLanguage, Translations> = {
  en,
  fr,
  de,
  es,
  pl,
  it,
  pt,
  nl,
};

const SYSTEM_LOCALE_MATCHES: readonly ResolvedLanguage[] = [
  "fr",
  "de",
  "es",
  "pl",
  "it",
  "pt",
  "nl",
];

/**
 * Resolves a LanguageSetting to a concrete UI language.
 * For "system", uses `navigator.language` (matching supported European locale prefixes, English otherwise).
 */
export function resolveLanguage(
  setting: LanguageSetting,
  navigatorLanguage?: string,
): ResolvedLanguage {
  if (
    setting !== "system" &&
    Object.prototype.hasOwnProperty.call(TRANSLATIONS, setting)
  ) {
    return setting;
  }
  const detected =
    navigatorLanguage ??
    (typeof navigator !== "undefined" ? navigator.language : undefined);
  if (typeof detected === "string") {
    const primary = detected.toLowerCase().split(/[-_]/)[0];
    for (const code of SYSTEM_LOCALE_MATCHES) {
      if (primary === code) {
        return code;
      }
    }
  }
  return "en";
}

export function getTranslations(lang: ResolvedLanguage): Translations {
  return TRANSLATIONS[lang];
}
