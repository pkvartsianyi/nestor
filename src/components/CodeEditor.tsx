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
      theme="light"
      value={value}
      onChange={(v) => onChange(v ?? "")}
      onMount={handleMount}
      options={{
        fontSize: 15,
        fontFamily: '"JetBrains Mono", ui-monospace, Menlo, monospace',
        fontLigatures: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        cursorBlinking: "smooth",
        cursorSmoothCaretAnimation: "on",
        padding: { top: 18, bottom: 18 },
        lineNumbersMinChars: 3,
        tabSize: 4,
        renderLineHighlight: "all",
        roundedSelection: true,
        automaticLayout: true,
      }}
    />
  );
}
