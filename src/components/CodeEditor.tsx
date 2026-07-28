import { useEffect, useRef } from "react";
import * as monaco from "monaco-editor";
import "monaco-editor/min/vs/editor/editor.main.css";
import LanguageSelector from "./LanguageSelector";

type CodeEditorProps = {
  language: string;
  onLanguageChange: (language: string) => void;
  code: string;
  onCodeChange: (code: string) => void;
};

const CodeEditor = ({ language, onLanguageChange, code, onCodeChange }: CodeEditorProps) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const monacoEditorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    const editor = monaco.editor.create(editorRef.current, {
      value: code,
      language: language === "cpp" ? "cpp" : language,
      theme: "vs-dark",
      automaticLayout: true,
      fontSize: 14,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      padding: { top: 16, bottom: 16 },
      lineNumbers: "on",
      wordWrap: "on",
      contextmenu: true,
      mouseWheelZoom: true,
      smoothScrolling: true,
      cursorBlinking: "blink",
      cursorStyle: "line",
      selectionHighlight: true,
      renderWhitespace: "boundary",
      useTabStops: true,
      tabCompletion: "on",
      readOnly: false,
    });

    monacoEditorRef.current = editor;

    editor.onDidChangeModelContent(() => {
      onCodeChange(editor.getValue());
    });

    return () => {
      editor.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (monacoEditorRef.current) {
      const model = monacoEditorRef.current.getModel();
      if (model) {
        monaco.editor.setModelLanguage(model, language === "cpp" ? "cpp" : language);
      }
    }
  }, [language]);

  useEffect(() => {
    if (monacoEditorRef.current) {
      if (monacoEditorRef.current.getValue() !== code) {
        monacoEditorRef.current.setValue(code);
      }
    }
  }, [code]);

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-border bg-card/50">
        <LanguageSelector selectedLanguage={language} onLanguageChange={onLanguageChange} />
        <span className="text-sm text-muted-foreground">editor.{language}</span>
      </div>
      <div ref={editorRef} tabIndex={0} className="flex-1 min-h-0" style={{ position: 'relative', width: '100%', height: '100%' }} />
    </div>
  );
};

export default CodeEditor;
