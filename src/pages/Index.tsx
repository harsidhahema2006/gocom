import React, { useState } from "react";
import Header from "@/components/Header";
import CodeEditor from "@/components/CodeEditor";
import OutputConsole from "@/components/OutputConsole";
import AIHelper from "@/components/AIHelper";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import { toast } from "sonner";

const boilerplates: Record<string, string> = {
  javascript: `// Online JavaScript Compiler\nconsole.log("Hello, World!");`,
  typescript: `// Online TypeScript Compiler\nconst message: string = "Hello, World!";\nconsole.log(message);`,
  python: `# Online Python Compiler\nprint("Hello, World!")`,
  java: `// Online Java Compiler\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}`,
  cpp: `// Online C++ Compiler\n#include <iostream>\n\nint main() {\n    std::cout << "Hello, World!" << std::endl;\n    return 0;\n}`,
  c: `// Online C Compiler\n#include <stdio.h>\n\nint main() {\n    printf("Hello, World!\\n");\n    return 0;\n}`,
  go: `// Online Go Compiler\npackage main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, World!")\n}`,
  rust: `// Online Rust Compiler\nfn main() {\n    println!("Hello, World!");\n}`,
  php: `<?php\n// Online PHP Compiler\necho "Hello, World!\\n";\n?>`,
  ruby: `# Online Ruby Compiler\nputs "Hello, World!"`,
  kotlin: `// Online Kotlin Compiler\nfun main() {\n    println("Hello, World!")\n}`,
  swift: `// Online Swift Compiler\nprint("Hello, World!")`,
  r: `# Online R Compiler\nprint("Hello, World!")`,
  sql: `-- Online SQL Compiler\nSELECT 'Hello, World!' as greeting;`,
  html: `<!-- Online HTML/CSS/JS Compiler -->\n<!DOCTYPE html>\n<html>\n  <head>\n    <title>Hello World</title>\n  </head>\n  <body>\n    <h1>Hello, World!</h1>\n  </body>\n</html>`,
};

const Index = () => {
  const [language, setLanguage] = useState("javascript");
  const [code, setCode] = useState(boilerplates.javascript);
  const [output, setOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [executionSuccess, setExecutionSuccess] = useState<boolean | undefined>(undefined);

  const handleLanguageChange = (newLanguage: string) => {
    setLanguage(newLanguage);

    // Normalize for comparison to handle line ending differences (\r\n vs \n)
    const normalize = (str: string) => str.replace(/\r\n/g, "\n").trim();
    const currentCodeNormalized = normalize(code);
    const boilerplateValuesNormalized = Object.values(boilerplates).map(normalize);

    // Only update code if it's currently a boilerplate or empty
    if (!currentCodeNormalized || boilerplateValuesNormalized.includes(currentCodeNormalized)) {
      setCode(boilerplates[newLanguage] || "");
    }
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setOutput("// Running code...\n");

    try {
      const languageMap: Record<string, { language: string; version?: string }> = {
        javascript: { language: "javascript", version: "18.15.0" },
        typescript: { language: "typescript", version: "5.0.3" },
        python: { language: "python", version: "3.10.0" },
        java: { language: "java", version: "15.0.2" },
        cpp: { language: "c++", version: "10.2.0" },
        c: { language: "c", version: "10.2.0" },
        go: { language: "go", version: "1.16.2" },
        rust: { language: "rust", version: "1.68.2" },
        php: { language: "php", version: "8.2.3" },
        ruby: { language: "ruby", version: "3.0.1" },
        kotlin: { language: "kotlin", version: "1.8.20" },
        swift: { language: "swift", version: "5.3.3" },
        r: { language: "r", version: "4.1.1" },
        sql: { language: "sqlite3", version: "3.36.0" },
      };

      const langConfig = languageMap[language.toLowerCase()];
      if (!langConfig) throw new Error(`Language ${language} not supported for direct execution`);

      // Browser-side execution for JavaScript (fast, no API needed)
      if (language.toLowerCase() === "javascript") {
        try {
          const logs: string[] = [];
          const customConsole = {
            log: (...args: any[]) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
            error: (...args: any[]) => logs.push(`Error: ${args.join(' ')}`),
            warn: (...args: any[]) => logs.push(`Warning: ${args.join(' ')}`),
          };

          // Simple sandbox for eval
          const fn = new Function('console', code);
          fn(customConsole);

          setOutput(logs.join('\n') || "// No output");
          setExecutionSuccess(true);
          toast.success("Executed locally in browser!");
          setIsRunning(false);
          return;
        } catch (e: any) {
          setOutput(`Runtime Error: ${e.message}`);
          setExecutionSuccess(false);
          toast.error("Execution failed");
          setIsRunning(false);
          return;
        }
      }

      const pistonResponse = await fetch("/api/execute-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: langConfig.language,
          version: langConfig.version,
          files: [{ content: code }],
        }),
      });

      if (!pistonResponse.ok) {
        // Fallback to AI Simulation if API is down or restricted
        if (pistonResponse.status === 401 || pistonResponse.status === 429) {
          console.warn("API restricted. Falling back to AI simulation...");
          setOutput("// API connection limited. Using GoCom AI for simulation...\n");

          try {
            const response = await fetch("/api/ai-simulate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{
                  role: "user",
                  parts: [{ text: `Act as a compiler/interpreter for ${language}. Execute this code and return ONLY the exact output it would produce. Do not explain anything. Do not wrap in quotes. Just the raw stdout/stderr results. \n\nCode:\n${code}` }]
                }]
              }),
            });

            if (response.ok) {
              const data = await response.json();
              const simOutput = data.text || "";
              if (simOutput.trim()) {
                setOutput(simOutput.trim());
                setExecutionSuccess(true);
                toast.success("Executed via GoCom AI Simulation!");
                setIsRunning(false);
                return;
              }
            } else {
              const errBody = await response.text();
              console.error("Simulation response error:", response.status, errBody);
            }
          } catch (simErr) {
            console.error("Simulation failed:", simErr);
          }

          // FINAL FALLBACK: Mock output for common boilerplates if everything else fails
          const normalize = (str: string) => str.replace(/\r\n/g, "\n").trim();
          if (normalize(code) === normalize(boilerplates[language.toLowerCase()] || "")) {
            setOutput("Hello, World!");
            setExecutionSuccess(true);
            toast.success("Executed (Demo Mode)");
            setIsRunning(false);
            return;
          }

          throw new Error("Local and AI execution both unavailable. Please check your API key.");
        }
        throw new Error(`Execution failed with status: ${pistonResponse.status}`);
      }

      const result = await pistonResponse.json();
      const outputText = result.run.stdout || result.run.stderr || result.compile?.stderr || "No output";
      setOutput(outputText);
      setExecutionSuccess(result.run.code === 0);
      if (result.run.code === 0) toast.success("Code executed successfully!");
      else toast.error("Code execution failed");
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Network error";
      setOutput(`Error: ${errorMsg}`);
      toast.error("Failed to connect to execution server");
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      <Header
        onRun={handleRunCode}
        isRunning={isRunning}
        code={code}
        language={language}
        output={output}
      />

      <ResizablePanelGroup direction="horizontal" className="flex-1">
        <ResizablePanel defaultSize={50} minSize={30}>
          <ResizablePanelGroup direction="vertical">
            <ResizablePanel defaultSize={65} minSize={30}>
              <CodeEditor
                language={language}
                onLanguageChange={handleLanguageChange}
                code={code}
                onCodeChange={setCode}
              />
            </ResizablePanel>
            <ResizableHandle className="bg-border" />
            <ResizablePanel defaultSize={35} minSize={20}>
              <OutputConsole output={output} success={executionSuccess} />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>

        <ResizableHandle className="bg-primary/30 w-1" />

        <ResizablePanel defaultSize={30} minSize={20} maxSize={40}>
          <AIHelper code={code} language={language} />
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
};

export default Index;
