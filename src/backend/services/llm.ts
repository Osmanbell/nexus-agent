import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import OpenAI from "openai";

const geminiAi = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
const groqAi = new Groq({ apiKey: process.env.GROQ_API_KEY || "" });

const azureOpenAI = new OpenAI({
  apiKey: process.env.AZURE_OPENAI_API_KEY || "",
  baseURL: `${process.env.AZURE_OPENAI_ENDPOINT || "https://nexus-ai-agent.openai.azure.com/"}/openai/deployments/${process.env.AZURE_OPENAI_DEPLOYMENT || "gpt-4.1"}`,
  defaultQuery: { 'api-version': '2024-02-01' },
  defaultHeaders: { 'api-key': process.env.AZURE_OPENAI_API_KEY || "" },
});

export async function getReasoning(history: any[], tools: any[], role: string = "developer") {
  const systemInstruction = `You are a highly capable general-purpose agent. Your current access level is: ${role}.
- Viewer: Read-only access. You can list files, read content, and check status. You cannot modify anything.
- Developer: Standard access. You can write files, create scripts, and perform most tasks.
- Admin: Full access. You can manage integrations and perform sensitive operations.

If a user asks for a task that exceeds your current capacity (${role}), you MUST explain this limitation politely and suggest what they CAN do or how to upgrade their access.

Plan your actions carefully. If a task is complex, break it down. Use tools when necessary. IMPORTANT: When a tool result is provided to you, DO NOT call that same tool again immediately. Analyze the result and move on to the next logical step or provide the final answer to the user.`;

  // Try Azure OpenAI first as requested
  try {
    return await getAzureOpenAIReasoning(history, tools, systemInstruction);
  } catch (error: any) {
    console.warn(`Azure OpenAI failed (${error?.message || 'Unknown error'}), falling back to Groq...`);
  }

  // Try Groq second
  if (process.env.GROQ_API_KEY) {
    try {
      return await getGroqReasoning(history, tools, systemInstruction);
    } catch (error: any) {
      console.warn(`Groq API failed (${error?.message || 'Unknown error'}), falling back to Gemini...`);
    }
  }

  // Fallback to Gemini
  if (process.env.GEMINI_API_KEY) {
    try {
      return await getGeminiReasoning(history, tools, systemInstruction);
    } catch (error: any) {
      if (error?.message?.includes("API key not valid") || error?.status === 400) {
        console.warn("Gemini API key is invalid or not configured properly. Falling back to mock.");
      } else {
        console.error("Gemini API failed:", error);
      }
    }
  }

  // Final Mock Fallback for robustness
  console.warn("All LLM APIs failed. Using mock fallback.");
  const lastMessage = history[history.length - 1];
  const lastUserMessage = [...history].reverse().find(m => m.role === "user")?.content || "";
  
  if (lastMessage?.role === "tool") {
    return {
      text: `I have processed the results from the tool.`,
      toolCalls: []
    };
  }

  if (lastUserMessage.toLowerCase().includes("python") || lastUserMessage.toLowerCase().includes("script")) {
    return {
      text: "I'll create that Python script for you.",
      toolCalls: [{
        name: "create_word_count_script",
        args: {
          filePath: "word_count.py"
        }
      }]
    };
  }

  return {
    text: `I received your message: "${lastUserMessage}". I am currently operating in offline/mock mode because no API keys are configured. How can I help you test the interface?`,
    toolCalls: []
  };
}

async function getAzureOpenAIReasoning(history: any[], tools: any[], systemInstruction: string) {
  const messages = history.map(msg => {
    if (msg.role === "tool") {
      return {
        role: "user",
        content: `[Tool Result for ${msg.toolName}]:\n${msg.content}\n\nIMPORTANT: Do not call the ${msg.toolName} tool again with the same arguments. Analyze the result and proceed to the next step.`
      } as any;
    }
    if (msg.role === "assistant" && msg.toolCalls) {
      return {
        role: "assistant",
        content: (msg.content || "") + `\n[I called the following tools: ${msg.toolCalls.map((t: any) => t.name).join(", ")}]`
      } as any;
    }
    return {
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content,
    } as any;
  });

  const azureTools: OpenAI.Chat.Completions.ChatCompletionTool[] = tools.map(tool => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    }
  }));

  const response = await azureOpenAI.chat.completions.create({
    model: process.env.AZURE_OPENAI_DEPLOYMENT || "gpt-4.1",
    messages: [
      { role: "system", content: systemInstruction },
      ...messages
    ],
    tools: azureTools.length > 0 ? azureTools : undefined,
    tool_choice: "auto",
  });

  const message = response.choices[0].message;
  
  return {
    text: message.content || "",
    toolCalls: message.tool_calls?.map(call => {
      if (call.type === 'function') {
        return {
          name: call.function.name,
          args: JSON.parse(call.function.arguments),
        };
      }
      return null;
    }).filter(Boolean) as any[],
  };
}

async function getGeminiReasoning(history: any[], tools: any[], systemInstruction: string) {
  const model = "gemini-2.0-flash";
  
  const contents = history.map(msg => {
    if (msg.role === "tool") {
      return {
        role: "user",
        parts: [{ text: `[Tool Result for ${msg.toolName}]:\n${msg.content}\n\nIMPORTANT: Do not call the ${msg.toolName} tool again with the same arguments. Analyze the result and proceed to the next step.` }],
      };
    }
    if (msg.role === "assistant" && msg.toolCalls) {
      return {
        role: "model",
        parts: [{ text: (msg.content || "") + `\n[I called the following tools: ${msg.toolCalls.map((t: any) => t.name).join(", ")}]` }],
      };
    }
    return {
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }],
    };
  });

  const response = await geminiAi.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction: systemInstruction,
      tools: tools.length > 0 ? [{ 
        functionDeclarations: tools.map(t => ({
          name: t.name,
          description: t.description,
          parameters: {
            ...t.parameters,
            type: t.parameters.type?.toUpperCase() || "OBJECT",
            properties: Object.fromEntries(
              Object.entries(t.parameters.properties || {}).map(([k, v]: [string, any]) => [
                k,
                { ...v, type: v.type?.toUpperCase() || "STRING" }
              ])
            )
          }
        })) 
      }] : undefined,
    },
  });

  return {
    text: response.text,
    toolCalls: response.functionCalls?.map(call => ({
      name: call.name,
      args: call.args,
    })),
  };
}

async function getGroqReasoning(history: any[], tools: any[], systemInstruction: string) {
  try {
    return await executeGroqRequest(history, tools, "llama-3.3-70b-versatile", systemInstruction);
  } catch (error: any) {
    if (error?.error?.code === "rate_limit_exceeded" || error?.status === 429) {
      console.warn("Groq rate limit exceeded for llama-3.3-70b-versatile, falling back to llama3-8b-8192...");
      return await executeGroqRequest(history, tools, "llama3-8b-8192", systemInstruction);
    }
    throw error;
  }
}

async function executeGroqRequest(history: any[], tools: any[], model: string, systemInstruction: string) {
  const messages = history.map(msg => {
    if (msg.role === "tool") {
      return {
        role: "user",
        content: `[Tool Result for ${msg.toolName}]:\n${msg.content}\n\nIMPORTANT: Do not call the ${msg.toolName} tool again with the same arguments. Analyze the result and proceed to the next step.`
      } as any;
    }
    if (msg.role === "assistant" && msg.toolCalls) {
      return {
        role: "assistant",
        content: (msg.content || "") + `\n[I called the following tools: ${msg.toolCalls.map((t: any) => t.name).join(", ")}]`
      } as any;
    }
    return {
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content,
    } as any;
  });

  const groqTools = tools.map(tool => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    }
  }));

  try {
    const response = await groqAi.chat.completions.create({
      model: model,
      messages: [
        { role: "system", content: systemInstruction },
        ...messages
      ],
      tools: groqTools.length > 0 ? groqTools : undefined,
      tool_choice: "auto",
    });

    const message = response.choices[0].message;
    
    return {
      text: message.content || "",
      toolCalls: message.tool_calls?.map(call => ({
        name: call.function.name,
        args: JSON.parse(call.function.arguments),
      })),
    };
  } catch (error: any) {
    if (error.error?.code === "tool_use_failed" && error.error?.failed_generation) {
      console.warn("Groq tool_use_failed, attempting to parse failed_generation manually:", error.error.failed_generation);
      const failedGen = error.error.failed_generation as string;
      const match = failedGen.match(/<function=(\w+)\s*(.*?)<\/function>/);
      if (match) {
        const name = match[1];
        let argsStr = match[2];
        if (argsStr.startsWith('"') && argsStr.endsWith('"')) {
          argsStr = argsStr.slice(1, -1);
        }
        try {
          const args = JSON.parse(argsStr.replace(/\\"/g, '"'));
          return {
            text: "",
            toolCalls: [{ name, args }]
          };
        } catch (e) {
          console.error("Failed to parse failed_generation args:", e);
        }
      }
    }
    throw error;
  }
}
