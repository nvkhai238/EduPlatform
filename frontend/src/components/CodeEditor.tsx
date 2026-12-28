import { useEffect, useId, useRef } from "react";
import { basicSetup } from "codemirror";
import { acceptCompletion } from "@codemirror/autocomplete";
import { indentWithTab } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView, keymap } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { Wand2 } from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/lib/i18n";
import { labelClass } from "@/components/common";

const theme = EditorView.theme({
  "&": { backgroundColor: "var(--card)", color: "var(--foreground)", border: "1px solid var(--border)", borderRadius: "var(--radius)", fontSize: "0.9375rem" },
  "&.cm-focused": { outline: "2px solid var(--ring)", outlineOffset: "2px" },
  ".cm-scroller": { fontFamily: '"Source Code Pro", monospace', lineHeight: "1.6", maxHeight: "32rem" },
  ".cm-gutters": { backgroundColor: "var(--secondary)", color: "var(--muted-foreground)", borderRight: "1px solid var(--border)", borderRadius: "var(--radius) 0 0 var(--radius)" },
  // Translucent, because the selection is drawn behind the active line.
  ".cm-activeLine": { backgroundColor: "rgb(184 134 47 / .08)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--muted)" },
});

const colors = syntaxHighlighting(
  HighlightStyle.define([
    { tag: [tags.keyword, tags.operatorKeyword], color: "var(--primary)", fontWeight: "600" },
    { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "var(--chart-3)" },
    { tag: [tags.number, tags.bool, tags.null], color: "var(--chart-4)" },
    { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: "var(--accent-foreground)" },
    { tag: tags.comment, color: "var(--muted-foreground)", fontStyle: "italic" },
  ]),
);

/** Replaces the whole document unless the user typed while Prettier was loading or running. */
async function format(view: EditorView) {
  const [{ formatWithCursor }, babel, estree] = await Promise.all([import("prettier/standalone"), import("prettier/plugins/babel"), import("prettier/plugins/estree")]);
  const before = view.state.doc;
  const { formatted, cursorOffset } = await formatWithCursor(before.toString(), { cursorOffset: view.state.selection.main.head, parser: "babel", plugins: [babel, estree] });
  if (view.state.doc !== before || formatted === before.toString()) return;
  view.dispatch({ changes: { from: 0, to: before.length, insert: formatted }, selection: { anchor: Math.min(cursorOffset, formatted.length) }, scrollIntoView: true });
}

/** JavaScript editor. Load it with React.lazy: CodeMirror is too big for the main bundle. */
export default function CodeEditor({ label, value, onChange, maxLength, minHeight }: { label: string; value: string; onChange: (value: string) => void; maxLength: number; minHeight: string }) {
  const { t } = useLanguage();
  const id = useId();
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);

  const runFormat = () => {
    if (!view.current) return;
    format(view.current).catch((err) =>
      toast.error(t("Chưa format được, hãy kiểm tra lỗi cú pháp.", "Could not format. Check for syntax errors."), { description: String(err?.message ?? err).split("\n")[0] }),
    );
  };
  // The editor is created once, so it reads the current props through this ref.
  const latest = useRef({ value, onChange, runFormat });
  latest.current = { value, onChange, runFormat };

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      doc: latest.current.value,
      extensions: [
        keymap.of([
          { key: "Tab", run: acceptCompletion },
          indentWithTab,
          { key: "Shift-Alt-f", run: () => { latest.current.runFormat(); return true; } },
        ]),
        basicSetup,
        javascript(),
        theme,
        colors,
        EditorView.theme({ ".cm-content, .cm-gutter": { minHeight } }),
        EditorView.contentAttributes.of({ "aria-labelledby": `${id}-label`, "aria-describedby": `${id}-hint` }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) latest.current.onChange(u.state.doc.toString());
        }),
      ],
    });
    view.current = editor;
    return () => {
      view.current = null;
      editor.destroy();
    };
  }, [id, minHeight]);

  // Applies changes made outside the editor, such as loading an earlier submission.
  useEffect(() => {
    const doc = view.current?.state.doc;
    if (doc && doc.toString() !== value) view.current!.dispatch({ changes: { from: 0, to: doc.length, insert: value } });
  }, [value, id, minHeight]);

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span id={`${id}-label`} className={labelClass}>{label}</span>
        <button type="button" className="btn-ghost !p-1" title="Shift+Alt+F" onClick={runFormat}>
          <Wand2 className="h-4 w-4" /> {t("Format code", "Format code")}
        </button>
      </div>
      <div ref={host} />
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-500">{t("Tab để thụt dòng, Shift+Alt+F để format. Nhấn Esc rồi Tab để rời khung code.", "Tab indents, Shift+Alt+F formats. Press Esc then Tab to leave the editor.")}</p>
      {value.length > maxLength && <p role="alert" className="mt-1 text-sm text-danger-700">{t(`Code dài ${value.length} ký tự, tối đa ${maxLength}.`, `The code has ${value.length} characters; the limit is ${maxLength}.`)}</p>}
    </div>
  );
}
