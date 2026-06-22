import Editor, { type OnMount } from "@monaco-editor/react";
import { useRef } from "react";

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** Invoked on Ctrl/Cmd+Enter for a keyboard "Run". */
  onRun?: () => void;
}

/**
 * The Monaco-based Python editor (left panel).
 *
 * Configured for a dark, distraction-light beginner experience and wired so
 * Ctrl/Cmd+Enter runs the program.
 */
export function CodeEditor({ value, onChange, onRun }: CodeEditorProps) {
  const onRunRef = useRef(onRun);
  onRunRef.current = onRun;

  const handleMount: OnMount = (editor, monaco) => {
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
      onRunRef.current?.();
    });
    editor.focus();
  };

  return (
    <Editor
      height="100%"
      defaultLanguage="python"
      theme="vs-dark"
      value={value}
      onChange={(v) => onChange(v ?? "")}
      onMount={handleMount}
      options={{
        fontSize: 14,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        cursorBlinking: "smooth",
        padding: { top: 16, bottom: 16 },
        lineNumbersMinChars: 3,
        tabSize: 4,
        renderLineHighlight: "all",
        automaticLayout: true,
      }}
    />
  );
}
