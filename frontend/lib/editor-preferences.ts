export type EditorFontId =
  | "jetbrains-mono"
  | "fira-code"
  | "geist-mono"
  | "source-code-pro"
  | "ibm-plex-mono"
  | "cascadia-code"
  | "consolas"
  | "system-mono";

export type EditorFontOption = {
  id: EditorFontId;
  label: string;
  fontFamily: string;
  ligatures: boolean;
  googleFamily?: string;
};

export const EDITOR_FONTS: EditorFontOption[] = [
  {
    id: "jetbrains-mono",
    label: "JetBrains Mono",
    fontFamily: '"JetBrains Mono", "Cascadia Code", Consolas, monospace',
    ligatures: true,
    googleFamily: "JetBrains+Mono:wght@400;500;600;700",
  },
  {
    id: "fira-code",
    label: "Fira Code",
    fontFamily: '"Fira Code", "Cascadia Code", Consolas, monospace',
    ligatures: true,
    googleFamily: "Fira+Code:wght@400;500;600;700",
  },
  {
    id: "geist-mono",
    label: "Geist Mono",
    fontFamily: 'var(--font-geist-mono), "Geist Mono", Consolas, monospace',
    ligatures: true,
  },
  {
    id: "source-code-pro",
    label: "Source Code Pro",
    fontFamily: '"Source Code Pro", Consolas, monospace',
    ligatures: false,
    googleFamily: "Source+Code+Pro:wght@400;500;600;700",
  },
  {
    id: "ibm-plex-mono",
    label: "IBM Plex Mono",
    fontFamily: '"IBM Plex Mono", Consolas, monospace',
    ligatures: false,
    googleFamily: "IBM+Plex+Mono:wght@400;500;600;700",
  },
  {
    id: "cascadia-code",
    label: "Cascadia Code",
    fontFamily: '"Cascadia Code", Consolas, monospace',
    ligatures: true,
  },
  {
    id: "consolas",
    label: "Consolas",
    fontFamily: 'Consolas, "Courier New", monospace',
    ligatures: false,
  },
  {
    id: "system-mono",
    label: "System Mono",
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
    ligatures: false,
  },
];

export type EditorThemeId =
  | "vs-dark"
  | "dracula"
  | "one-dark"
  | "tokyo-night"
  | "monokai"
  | "hc-black"
  | "light"
  | "github-light";

export type EditorThemeOption = {
  id: EditorThemeId;
  label: string;
  mode: "dark" | "light";
  bg: string;
};

export const EDITOR_THEMES: EditorThemeOption[] = [
  { id: "vs-dark", label: "VS Code Dark", mode: "dark", bg: "#1e1e1e" },
  { id: "dracula", label: "Dracula", mode: "dark", bg: "#282a36" },
  { id: "one-dark", label: "One Dark Pro", mode: "dark", bg: "#21252b" },
  { id: "tokyo-night", label: "Tokyo Night", mode: "dark", bg: "#1a1b26" },
  { id: "monokai", label: "Monokai", mode: "dark", bg: "#272822" },
  { id: "hc-black", label: "High Contrast", mode: "dark", bg: "#000000" },
  { id: "light", label: "VS Code Light", mode: "light", bg: "#ffffff" },
  { id: "github-light", label: "GitHub Light", mode: "light", bg: "#f6f8fa" },
];

export type EditorPrefs = {
  fontId: EditorFontId;
  fontSize: number;
  themeId: EditorThemeId;
  /** When false, theme follows the app's dark/light toggle automatically. */
  customThemeSelected: boolean;
};

const PREFS_KEY = "neytra:compiler:prefs";
const FONT_LINK_ID = "neytra-coding-fonts";

const DEFAULT_PREFS: EditorPrefs = {
  fontId: "jetbrains-mono",
  fontSize: 14,
  themeId: "vs-dark",
  customThemeSelected: false,
};

export function getEditorFont(id: EditorFontId): EditorFontOption {
  return EDITOR_FONTS.find((font) => font.id === id) ?? EDITOR_FONTS[0]!;
}

export function getEditorTheme(id: EditorThemeId): EditorThemeOption {
  return EDITOR_THEMES.find((theme) => theme.id === id) ?? EDITOR_THEMES[0]!;
}

export function loadEditorPrefs(): EditorPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<EditorPrefs>;
    const fontId = EDITOR_FONTS.some((f) => f.id === parsed.fontId)
      ? (parsed.fontId as EditorFontId)
      : DEFAULT_PREFS.fontId;
    const themeId = EDITOR_THEMES.some((t) => t.id === parsed.themeId)
      ? (parsed.themeId as EditorThemeId)
      : DEFAULT_PREFS.themeId;
    const fontSize =
      typeof parsed.fontSize === "number" && Number.isFinite(parsed.fontSize)
        ? Math.min(22, Math.max(11, Math.round(parsed.fontSize)))
        : DEFAULT_PREFS.fontSize;
    return {
      fontId,
      fontSize,
      themeId,
      customThemeSelected: Boolean(parsed.customThemeSelected),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveEditorPrefs(prefs: EditorPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy mode failures.
  }
}

export function ensureCodingFontsLoaded(onReady?: () => void): void {
  if (typeof document === "undefined") return;
  if (!document.getElementById(FONT_LINK_ID)) {
    const families = EDITOR_FONTS.map((font) => font.googleFamily)
      .filter((item): item is string => Boolean(item))
      .map((family) => `family=${family}`)
      .join("&");
    const link = document.createElement("link");
    link.id = FONT_LINK_ID;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${families}&display=swap`;
    document.head.appendChild(link);
  }
  if (onReady && "fonts" in document) {
    void document.fonts.ready.then(() => onReady()).catch(() => {});
  }
}

let themesRegistered = false;

export function registerCustomMonacoThemes(monaco: typeof import("monaco-editor")): void {
  if (themesRegistered) return;
  themesRegistered = true;

  monaco.editor.defineTheme("dracula", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6272a4", fontStyle: "italic" },
      { token: "keyword", foreground: "ff79c6" },
      { token: "string", foreground: "f1fa8c" },
      { token: "number", foreground: "bd93f9" },
      { token: "type", foreground: "8be9fd", fontStyle: "italic" },
      { token: "identifier", foreground: "f8f8f2" },
    ],
    colors: {
      "editor.background": "#282a36",
      "editor.foreground": "#f8f8f2",
      "editorLineNumber.foreground": "#6272a4",
      "editorLineNumber.activeForeground": "#f8f8f2",
      "editor.selectionBackground": "#44475a",
      "editor.lineHighlightBackground": "#44475a55",
      "editorCursor.foreground": "#f8f8f2",
    },
  });

  monaco.editor.defineTheme("one-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "5c6370", fontStyle: "italic" },
      { token: "keyword", foreground: "c678dd" },
      { token: "string", foreground: "98c379" },
      { token: "number", foreground: "d19a66" },
      { token: "type", foreground: "e5c07b" },
      { token: "identifier", foreground: "abb2bf" },
    ],
    colors: {
      "editor.background": "#21252b",
      "editor.foreground": "#abb2bf",
      "editorLineNumber.foreground": "#4b5263",
      "editorLineNumber.activeForeground": "#abb2bf",
      "editor.selectionBackground": "#3e4451",
      "editor.lineHighlightBackground": "#2c313c",
      "editorCursor.foreground": "#528bff",
    },
  });

  monaco.editor.defineTheme("tokyo-night", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "565f89", fontStyle: "italic" },
      { token: "keyword", foreground: "bb9af7" },
      { token: "string", foreground: "9ece6a" },
      { token: "number", foreground: "ff9e64" },
      { token: "type", foreground: "2ac3de" },
      { token: "identifier", foreground: "c0caf5" },
    ],
    colors: {
      "editor.background": "#1a1b26",
      "editor.foreground": "#c0caf5",
      "editorLineNumber.foreground": "#3b4261",
      "editorLineNumber.activeForeground": "#737aa2",
      "editor.selectionBackground": "#283457",
      "editor.lineHighlightBackground": "#292e42",
      "editorCursor.foreground": "#c0caf5",
    },
  });

  monaco.editor.defineTheme("monokai", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "75715e", fontStyle: "italic" },
      { token: "keyword", foreground: "f92672" },
      { token: "string", foreground: "e6db74" },
      { token: "number", foreground: "ae81ff" },
      { token: "type", foreground: "66d9ef", fontStyle: "italic" },
      { token: "identifier", foreground: "f8f8f2" },
    ],
    colors: {
      "editor.background": "#272822",
      "editor.foreground": "#f8f8f2",
      "editorLineNumber.foreground": "#90908a",
      "editorLineNumber.activeForeground": "#f8f8f2",
      "editor.selectionBackground": "#49483e",
      "editor.lineHighlightBackground": "#3e3d32",
      "editorCursor.foreground": "#f8f8f0",
    },
  });

  monaco.editor.defineTheme("github-light", {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6e7781", fontStyle: "italic" },
      { token: "keyword", foreground: "cf222e" },
      { token: "string", foreground: "0a3069" },
      { token: "number", foreground: "0550ae" },
      { token: "type", foreground: "953800" },
      { token: "identifier", foreground: "24292f" },
    ],
    colors: {
      "editor.background": "#f6f8fa",
      "editor.foreground": "#24292f",
      "editorLineNumber.foreground": "#8c959f",
      "editorLineNumber.activeForeground": "#24292f",
      "editor.selectionBackground": "#add6ff",
      "editor.lineHighlightBackground": "#eaeef288",
      "editorCursor.foreground": "#0969da",
    },
  });
}
