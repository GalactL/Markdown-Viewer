import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import type { Editor } from "@tiptap/core";
import Link from "@tiptap/extension-link";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown, type MarkdownStorage } from "tiptap-markdown";
import {
  Bold,
  Check,
  Code,
  FileCode2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Redo2,
  Strikethrough,
  Undo2,
  Unlink,
  X,
} from "lucide-react";
import { getTranslations, type ResolvedLanguage } from "../i18n/translations.ts";

export interface RichEditorProps {
  content: string;
  zoom: number;
  language?: ResolvedLanguage;
  onChange: (markdown: string) => void;
  onSave?: () => void;
}

interface MarkdownEditorStorage {
  markdown?: MarkdownStorage;
}

const ALLOWED_LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

function getEditorMarkdown(editor: Editor): string {
  const storage = editor.storage as MarkdownEditorStorage;
  return storage.markdown?.getMarkdown() ?? "";
}

export function sanitizeLinkUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  if (
    trimmed.startsWith("#") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("../")
  ) {
    return trimmed;
  }

  const schemeMatch = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(trimmed);
  if (schemeMatch) {
    const protocol = `${schemeMatch[1].toLowerCase()}:`;
    if (!ALLOWED_LINK_PROTOCOLS.has(protocol)) {
      return null;
    }
    try {
      return new URL(trimmed).toString();
    } catch {
      return null;
    }
  }

  try {
    return new URL(`https://${trimmed}`).toString();
  } catch {
    return null;
  }
}

function preventFocusLoss(event: ReactMouseEvent<HTMLButtonElement>): void {
  event.preventDefault();
}

export function RichEditor({
  content,
  zoom,
  language = "en",
  onChange,
  onSave,
}: RichEditorProps) {
  const t = getTranslations(language).richEditor;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const lastContentRef = useRef<string>(content);
  const isSyncingExternalRef = useRef<boolean>(false);

  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const linkControlRef = useRef<HTMLDivElement>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: false,
        trailingNode: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Markdown.configure({
        html: false,
        tightLists: true,
        bulletListMarker: "-",
        transformPastedText: true,
        transformCopiedText: true,
      }),
    ],
    content,
    immediatelyRender: true,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: "markdown-body rich-editor-content",
        "aria-label": t.editorAria,
      },
      handleKeyDown(_view, event) {
        if (
          (event.ctrlKey || event.metaKey) &&
          !event.shiftKey &&
          event.key.toLowerCase() === "s"
        ) {
          event.preventDefault();
          event.stopPropagation();
          onSaveRef.current?.();
          return true;
        }
        return false;
      },
    },
    onUpdate({ editor: updatedEditor }) {
      if (isSyncingExternalRef.current) {
        return;
      }
      const nextMarkdown = getEditorMarkdown(updatedEditor);
      lastContentRef.current = nextMarkdown;
      onChangeRef.current(nextMarkdown);
    },
  });

  // Keep editor aria-label synchronized with the active UI language
  useEffect(() => {
    if (editor?.view?.dom) {
      editor.view.dom.setAttribute("aria-label", t.editorAria);
    }
  }, [editor, t.editorAria]);

  // Sync external content changes (tab switch, disk reload, Split -> Rich switch)
  // without causing feedback loops or clobbering cursor position during edits.
  useEffect(() => {
    if (!editor) {
      return;
    }
    if (content === lastContentRef.current) {
      return;
    }
    const currentMarkdown = getEditorMarkdown(editor);
    if (currentMarkdown === content) {
      lastContentRef.current = content;
      return;
    }

    isSyncingExternalRef.current = true;
    try {
      editor.commands.setContent(content, { emitUpdate: false });
      lastContentRef.current = content;
    } finally {
      isSyncingExternalRef.current = false;
    }
  }, [editor, content]);

  // Manage link popover focus and dismissal
  useEffect(() => {
    if (!isLinkOpen) {
      return;
    }

    linkInputRef.current?.focus();
    linkInputRef.current?.select();

    const handlePointerDown = (event: MouseEvent) => {
      if (
        linkControlRef.current &&
        !linkControlRef.current.contains(event.target as Node)
      ) {
        setIsLinkOpen(false);
        setLinkError(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsLinkOpen(false);
        setLinkError(null);
        editor?.commands.focus();
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLinkOpen, editor]);

  const handleToggleLinkPopover = () => {
    if (!editor) {
      return;
    }
    if (isLinkOpen) {
      setIsLinkOpen(false);
      setLinkError(null);
      return;
    }
    const existingHref =
      typeof editor.getAttributes("link").href === "string"
        ? (editor.getAttributes("link").href as string)
        : "";
    setLinkUrl(existingHref);
    setLinkError(null);
    setIsLinkOpen(true);
  };

  const handleApplyLink = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editor) {
      return;
    }

    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setIsLinkOpen(false);
      setLinkError(null);
      return;
    }

    const safeHref = sanitizeLinkUrl(trimmed);
    if (!safeHref) {
      setLinkError(t.invalidLinkError);
      return;
    }

    if (editor.state.selection.empty && !editor.isActive("link")) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: trimmed,
          marks: [{ type: "link", attrs: { href: safeHref } }],
        })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange("link")
        .setLink({ href: safeHref })
        .run();
    }

    setIsLinkOpen(false);
    setLinkError(null);
  };

  const handleRemoveLink = () => {
    if (!editor) {
      return;
    }
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setIsLinkOpen(false);
    setLinkUrl("");
    setLinkError(null);
  };

  const isBold = editor?.isActive("bold") ?? false;
  const isItalic = editor?.isActive("italic") ?? false;
  const isStrike = editor?.isActive("strike") ?? false;
  const isH1 = editor?.isActive("heading", { level: 1 }) ?? false;
  const isH2 = editor?.isActive("heading", { level: 2 }) ?? false;
  const isH3 = editor?.isActive("heading", { level: 3 }) ?? false;
  const isBulletList = editor?.isActive("bulletList") ?? false;
  const isOrderedList = editor?.isActive("orderedList") ?? false;
  const isTaskList = editor?.isActive("taskList") ?? false;
  const isBlockquote = editor?.isActive("blockquote") ?? false;
  const isInlineCode = editor?.isActive("code") ?? false;
  const isCodeBlock = editor?.isActive("codeBlock") ?? false;
  const isLink = editor?.isActive("link") ?? false;
  const canUndo = editor?.can().undo() ?? false;
  const canRedo = editor?.can().redo() ?? false;

  return (
    <div className="rich-editor-container">
      <div
        className="rich-toolbar"
        role="toolbar"
        aria-label={t.toolbarAria}
      >
        <div className="rich-toolbar-group">
          <button
            type="button"
            className={`rich-toolbar-btn${isBold ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleBold().run()}
            aria-label={t.bold}
            aria-pressed={isBold}
            title={t.bold}
          >
            <Bold size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`rich-toolbar-btn${isItalic ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            aria-label={t.italic}
            aria-pressed={isItalic}
            title={t.italic}
          >
            <Italic size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`rich-toolbar-btn${isStrike ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
            aria-label={t.strikethrough}
            aria-pressed={isStrike}
            title={t.strikethrough}
          >
            <Strikethrough size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="rich-toolbar-divider" aria-hidden="true" />

        <div className="rich-toolbar-group">
          <button
            type="button"
            className={`rich-toolbar-btn${isH1 ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 1 }).run()
            }
            aria-label={t.heading1}
            aria-pressed={isH1}
            title={t.heading1}
          >
            <Heading1 size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`rich-toolbar-btn${isH2 ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 2 }).run()
            }
            aria-label={t.heading2}
            aria-pressed={isH2}
            title={t.heading2}
          >
            <Heading2 size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`rich-toolbar-btn${isH3 ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() =>
              editor?.chain().focus().toggleHeading({ level: 3 }).run()
            }
            aria-label={t.heading3}
            aria-pressed={isH3}
            title={t.heading3}
          >
            <Heading3 size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="rich-toolbar-divider" aria-hidden="true" />

        <div className="rich-toolbar-group">
          <button
            type="button"
            className={`rich-toolbar-btn${isBulletList ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            aria-label={t.bulletList}
            aria-pressed={isBulletList}
            title={t.bulletList}
          >
            <List size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`rich-toolbar-btn${isOrderedList ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            aria-label={t.orderedList}
            aria-pressed={isOrderedList}
            title={t.orderedList}
          >
            <ListOrdered size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`rich-toolbar-btn${isTaskList ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleTaskList().run()}
            aria-label={t.checklist}
            aria-pressed={isTaskList}
            title={t.checklist}
          >
            <ListTodo size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="rich-toolbar-divider" aria-hidden="true" />

        <div className="rich-toolbar-group">
          <button
            type="button"
            className={`rich-toolbar-btn${isBlockquote ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
            aria-label={t.blockquote}
            aria-pressed={isBlockquote}
            title={t.blockquote}
          >
            <Quote size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`rich-toolbar-btn${isInlineCode ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleCode().run()}
            aria-label={t.inlineCode}
            aria-pressed={isInlineCode}
            title={t.inlineCode}
          >
            <Code size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`rich-toolbar-btn${isCodeBlock ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
            aria-label={t.codeBlock}
            aria-pressed={isCodeBlock}
            title={t.codeBlock}
          >
            <FileCode2 size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="rich-toolbar-divider" aria-hidden="true" />

        <div ref={linkControlRef} className="rich-link-control">
          <button
            type="button"
            className={`rich-toolbar-btn${isLink || isLinkOpen ? " is-active" : ""}`}
            onMouseDown={preventFocusLoss}
            onClick={handleToggleLinkPopover}
            aria-label={t.insertOrEditLink}
            aria-pressed={isLink}
            aria-expanded={isLinkOpen}
            aria-haspopup="dialog"
            title={t.insertOrEditLink}
          >
            <Link2 size={15} aria-hidden="true" />
          </button>

          {isLinkOpen && (
            <form
              className="rich-link-popover"
              role="dialog"
              aria-label={t.linkUrlAria}
              onSubmit={handleApplyLink}
            >
              <div className="rich-link-popover-row">
                <input
                  ref={linkInputRef}
                  type="text"
                  className="rich-link-input"
                  value={linkUrl}
                  onChange={(event) => {
                    setLinkUrl(event.target.value);
                    if (linkError) {
                      setLinkError(null);
                    }
                  }}
                  placeholder="https://example.com"
                  aria-label={t.linkUrlAria}
                />
                <button
                  type="submit"
                  className="rich-link-action-btn is-primary"
                  aria-label={t.applyLink}
                  title={t.applyLink}
                >
                  <Check size={14} aria-hidden="true" />
                </button>
                {isLink && (
                  <button
                    type="button"
                    className="rich-link-action-btn is-danger"
                    onClick={handleRemoveLink}
                    aria-label={t.removeLink}
                    title={t.removeLink}
                  >
                    <Unlink size={14} aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className="rich-link-action-btn"
                  onClick={() => {
                    setIsLinkOpen(false);
                    setLinkError(null);
                    editor?.commands.focus();
                  }}
                  aria-label={t.cancelLinkAria}
                  title={t.cancelTitle}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
              {linkError && (
                <p className="rich-link-error" role="alert">
                  {linkError}
                </p>
              )}
            </form>
          )}
        </div>

        <div className="rich-toolbar-divider" aria-hidden="true" />

        <div className="rich-toolbar-group">
          <button
            type="button"
            className="rich-toolbar-btn"
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().undo().run()}
            disabled={!canUndo}
            aria-label={t.undo}
            title={t.undo}
          >
            <Undo2 size={15} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="rich-toolbar-btn"
            onMouseDown={preventFocusLoss}
            onClick={() => editor?.chain().focus().redo().run()}
            disabled={!canRedo}
            aria-label={t.redo}
            title={t.redo}
          >
            <Redo2 size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="rich-editor-scroll">
        <div
          className="rich-editor-zoom-stage"
          style={{ zoom: zoom / 100 }}
        >
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
