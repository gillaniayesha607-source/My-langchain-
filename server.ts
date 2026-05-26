/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of Gemini client to avoid crashes on startup if secret isn't present
let aiInstance: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is not configured in Secrets or your environment. Please add it via Settings > Secrets.');
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

// Helper to evaluate safe calculations without using unsafe eval()
function safeEvalMath(expr: string): string {
  try {
    // Strip anything except numbers, basic operators, spaces, and parentheses
    const sanitized = expr.replace(/[^0-9+\-*/().\s]/g, '');
    if (!sanitized.trim()) return 'Error: Empty expression';
    
    // Evaluate safely using Function constructor with no bindings (safer than eval, but still limited)
    const result = new Function(`return (${sanitized})`)();
    if (result === undefined || result === null || isNaN(result)) {
      return 'Error: Invalid calculation';
    }
    return String(result);
  } catch (err: any) {
    return `Error evaluating calculation: ${err.message}`;
  }
}

// ---------------------------------------------------------
// 1. Simple LLM Chain Endpoint
// ---------------------------------------------------------
app.post('/api/chain/run/simple', async (req, res) => {
  const startTime = performance.now();
  const stepTraces: any[] = [];
  
  try {
    const ai = getGeminiClient();
    const { template, variables, systemInstruction, model, temperature } = req.body;

    if (!template) {
      return res.status(400).json({ success: false, error: 'Prompt template is required' });
    }

    // Step 1: Prompt Template Compilation
    const promptStartTime = performance.now();
    let compiledPrompt = template;
    for (const v of (variables || [])) {
      // Replace all occurrences of {key} with value
      const regex = new RegExp(`{${v.key}}`, 'g');
      compiledPrompt = compiledPrompt.replace(regex, v.value || '');
    }
    const promptEndTime = performance.now();
    
    stepTraces.push({
      id: 'step_prompt_compilation',
      stepName: 'Prompt Template',
      type: 'prompt',
      title: 'Compile Prompt Template',
      promptText: template,
      outputText: compiledPrompt,
      latencyMs: Math.round(promptEndTime - promptStartTime),
      metadata: { variables },
    });

    // Step 2: LLM Generation
    const llmStartTime = performance.now();
    const response = await ai.models.generateContent({
      model: model || 'gemini-3.5-flash',
      contents: compiledPrompt,
      config: {
        systemInstruction: systemInstruction || undefined,
        temperature: temperature !== undefined ? Number(temperature) : 0.7,
      },
    });
    const llmEndTime = performance.now();
    
    const outputText = response.text || '';
    
    stepTraces.push({
      id: 'step_llm_call',
      stepName: 'LLM Call',
      type: 'call',
      title: `Gemini API Call (${model || 'gemini-3.5-flash'})`,
      promptText: compiledPrompt,
      outputText: outputText,
      latencyMs: Math.round(llmEndTime - llmStartTime),
      metadata: {
        model: model || 'gemini-3.5-flash',
        temperature,
        systemInstruction,
      },
    });

    // Step 3: Simple Output Parser (Trimming / Formatter)
    const parserStartTime = performance.now();
    const parsedOutput = outputText.trim();
    const parserEndTime = performance.now();

    stepTraces.push({
      id: 'step_output_parser',
      stepName: 'Output Parser',
      type: 'parser',
      title: 'String Output Parser',
      promptText: outputText,
      outputText: parsedOutput,
      latencyMs: Math.round(parserEndTime - parserStartTime),
      metadata: { parserType: 'StringPromptParser' },
    });

    const totalLatency = Math.round(performance.now() - startTime);

    return res.json({
      success: true,
      output: parsedOutput,
      steps: stepTraces,
      latencyMs: totalLatency,
    });
  } catch (error: any) {
    console.error('Error running Simple Chain:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'An error occurred during chain execution.',
      steps: stepTraces,
      latencyMs: Math.round(performance.now() - startTime),
    });
  }
});

// ---------------------------------------------------------
// 2. Sequential Chain Endpoint (Chain A -> Chain B)
// ---------------------------------------------------------
app.post('/api/chain/run/sequential', async (req, res) => {
  const startTime = performance.now();
  const stepTraces: any[] = [];
  
  try {
    const ai = getGeminiClient();
    const { 
      business_type, 
      focus_area,
      step1Template,
      step2Template,
      model,
      temperature 
    } = req.body;

    // --- CHAIN 1: Suggestions Generator ---
    const chain1StartTime = performance.now();
    
    // Compile step 1 template
    let compiledPrompt1 = step1Template || 'Suggest 3 unique startup names for a business in {business_type} focusing on {focus_area}. Format each as numbered list.';
    compiledPrompt1 = compiledPrompt1
      .replace(/{business_type}/g, business_type || 'AI development')
      .replace(/{focus_area}/g, focus_area || 'agentic automation');

    stepTraces.push({
      id: 'seq_step1_prompt',
      stepName: 'Chain 1 Prompt',
      type: 'prompt',
      title: 'Step 1: Compile Business Names Template',
      promptText: step1Template,
      outputText: compiledPrompt1,
      latencyMs: 1,
      metadata: { business_type, focus_area },
    });

    // Execute LLM Step 1
    const llm1CallStart = performance.now();
    const res1 = await ai.models.generateContent({
      model: model || 'gemini-3.5-flash',
      contents: compiledPrompt1,
      config: {
        systemInstruction: 'You generate creative corporate names.',
        temperature: temperature !== undefined ? Number(temperature) : 0.8,
      },
    });
    const llm1CallEnd = performance.now();
    const rawOutput1 = res1.text || '';

    stepTraces.push({
      id: 'seq_step1_call',
      stepName: 'Chain 1 Call',
      type: 'call',
      title: `Step 1 Model Execution`,
      promptText: compiledPrompt1,
      outputText: rawOutput1,
      latencyMs: Math.round(llm1CallEnd - llm1CallStart),
      metadata: { model },
    });

    // Parse step 1: Extract first proposed name
    const parser1Start = performance.now();
    let extractedName = 'AlphaAutomate';
    // Look for lines starting with numbers or just pick the first capitalized word block
    const lines = rawOutput1.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    for (const line of lines) {
      // E.g., "1. NameOfCompany" or "1) NameOfCompany" or just "NameOfCompany"
      const match = line.match(/^\d+[\.\)\s-]+\*?\*?([A-Za-z0-9\s_'-]+)\*?\*?/);
      if (match && match[1]) {
        extractedName = match[1].trim();
        break;
      }
    }
    // Fallback if regex fails: search for first non-index line
    if (extractedName === 'AlphaAutomate' && lines.length > 0) {
      const candidates = lines.filter(l => !/^[0-9#]/.test(l));
      if (candidates.length > 0) {
        extractedName = candidates[0].substring(0, 30).trim();
      }
    }
    const parser1End = performance.now();

    stepTraces.push({
      id: 'seq_step1_parser',
      stepName: 'Name Extractor',
      type: 'parser',
      title: 'Parser: Extract Primary Startup Name',
      promptText: rawOutput1,
      outputText: `Extracted Variable {company_name} = "${extractedName}"`,
      latencyMs: Math.round(parser1End - parser1Start),
      metadata: { extractedValue: extractedName },
    });

    // --- CHAIN 2: Pitch Generator ---
    const chain2StartTime = performance.now();
    
    // Compile step 2 template using previous output
    let compiledPrompt2 = step2Template || 'Write a clever 2-sentence elevator pitch for {company_name} starting in the domain of {business_type}. Highlight a killer slogan!';
    compiledPrompt2 = compiledPrompt2
      .replace(/{company_name}/g, extractedName)
      .replace(/{business_type}/g, business_type || 'AI development');

    stepTraces.push({
      id: 'seq_step2_prompt',
      stepName: 'Chain 2 Prompt',
      type: 'prompt',
      title: 'Step 2: Compile Pitch Template (With Extracted Output)',
      promptText: step2Template,
      outputText: compiledPrompt2,
      latencyMs: 1,
      metadata: { company_name: extractedName, business_type },
    });

    // Execute LLM Step 2
    const llm2CallStart = performance.now();
    const res2 = await ai.models.generateContent({
      model: model || 'gemini-3.5-flash',
      contents: compiledPrompt2,
      config: {
        systemInstruction: 'You compose elite promotional copywriting drafts.',
        temperature: temperature !== undefined ? Number(temperature) : 0.7,
      },
    });
    const llm2CallEnd = performance.now();
    const rawOutput2 = res2.text || '';

    stepTraces.push({
      id: 'seq_step2_call',
      stepName: 'Chain 2 Call',
      type: 'call',
      title: `Step 2 Model Execution`,
      promptText: compiledPrompt2,
      outputText: rawOutput2,
      latencyMs: Math.round(llm2CallEnd - llm2CallStart),
      metadata: { model },
    });

    const parser2Start = performance.now();
    const finalPitch = rawOutput2.trim();
    const parser2End = performance.now();

    stepTraces.push({
      id: 'seq_step2_parser',
      stepName: 'Pitch Formatter',
      type: 'parser',
      title: 'Parser: Complete Joint Pipe Output',
      promptText: rawOutput2,
      outputText: finalPitch,
      latencyMs: Math.round(parser2End - parser2Start),
      metadata: { status: 'Sequential Execution Chain Complete' },
    });

    const totalLatency = Math.round(performance.now() - startTime);

    return res.json({
      success: true,
      output: finalPitch,
      steps: stepTraces,
      latencyMs: totalLatency,
    });
  } catch (error: any) {
    console.error('Error running Sequential Chain:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'An error occurred during sequential chain execution.',
      steps: stepTraces,
      latencyMs: Math.round(performance.now() - startTime),
    });
  }
});

// ---------------------------------------------------------
// 3. Structured Output Chain Endpoint
// ---------------------------------------------------------
app.post('/api/chain/run/structured', async (req, res) => {
  const startTime = performance.now();
  const stepTraces: any[] = [];
  
  try {
    const ai = getGeminiClient();
    const { text, fields, model, temperature } = req.body;

    if (!text) {
      return res.status(400).json({ success: false, error: 'Text document to analyze is required' });
    }
    if (!fields || !Array.isArray(fields) || fields.length === 0) {
      return res.status(400).json({ success: false, error: 'Structured fields schema definition is required' });
    }

    // Trace compilation of JSON prompt template
    const compilerStart = performance.now();
    const formatPrompt = `Analyze the following user text and extract the structured values requested according to the schema template.\n\nTEXT:\n"${text}"`;
    const compilerEnd = performance.now();

    stepTraces.push({
      id: 'struct_prompt_comp',
      stepName: 'Structured Prompter',
      type: 'prompt',
      title: 'Compile Extraction Prompt',
      promptText: 'Analyze text and extract JSON properties according to schema.',
      outputText: formatPrompt,
      latencyMs: Math.round(compilerEnd - compilerStart),
      metadata: { targetFieldsCount: fields.length },
    });

    // Map fields array into GoogleGenAI Type API schemas
    const schemaProperties: Record<string, any> = {};
    const requiredFields: string[] = [];

    for (const field of fields) {
      let mappedType = Type.STRING;
      if (field.type === 'NUMBER') mappedType = Type.NUMBER;
      else if (field.type === 'BOOLEAN') mappedType = Type.BOOLEAN;
      else if (field.type === 'ARRAY') mappedType = Type.ARRAY;

      schemaProperties[field.name] = {
        type: mappedType,
        description: field.description || `Extract the ${field.name}`,
      };

      if (field.type === 'ARRAY') {
        schemaProperties[field.name].items = {
          type: Type.STRING,
        };
      }

      requiredFields.push(field.name);
    }

    const responseSchema = {
      type: Type.OBJECT,
      properties: schemaProperties,
      required: requiredFields,
    };

    // Make the Gemini Call supplying the responseSchema
    const callStart = performance.now();
    const response = await ai.models.generateContent({
      model: model || 'gemini-3.5-flash',
      contents: formatPrompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema,
        temperature: temperature !== undefined ? Number(temperature) : 0.1,
      },
    });
    const callEnd = performance.now();
    const rawOutput = response.text || '{}';

    stepTraces.push({
      id: 'struct_llm_call',
      stepName: 'Structured Gemini Call',
      type: 'call',
      title: `Generate Structured Response (${model || 'gemini-3.5-flash'})`,
      promptText: formatPrompt,
      outputText: rawOutput,
      latencyMs: Math.round(callEnd - callStart),
      metadata: { responseSchema, temperature: 0.1 },
    });

    // Step 3: Output parser (Verify JSON integrity)
    const parserStart = performance.now();
    let parsedJSON = {};
    let errorMsg = '';
    try {
      parsedJSON = JSON.parse(rawOutput);
    } catch (jErr: any) {
      errorMsg = 'Failed to parse generated JSON: ' + jErr.message;
      parsedJSON = { error: 'Schema validation broken', raw: rawOutput };
    }
    const parserEnd = performance.now();

    stepTraces.push({
      id: 'struct_parser',
      stepName: 'JSON Parser',
      type: 'parser',
      title: 'Parser: JSON Schema Validator',
      promptText: rawOutput,
      outputText: JSON.stringify(parsedJSON, null, 2),
      latencyMs: Math.round(parserEnd - parserStart),
      metadata: { success: !errorMsg, warning: errorMsg },
    });

    const totalLatency = Math.round(performance.now() - startTime);

    return res.json({
      success: true,
      output: JSON.stringify(parsedJSON, null, 2),
      steps: stepTraces,
      latencyMs: totalLatency,
    });
  } catch (error: any) {
    console.error('Error running Structured Chain:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'An error occurred during structured chain analysis.',
      steps: stepTraces,
      latencyMs: Math.round(performance.now() - startTime),
    });
  }
});

// ---------------------------------------------------------
// 4. ReAct Loop Agent Endpoint
// ---------------------------------------------------------
app.post('/api/chain/run/react', async (req, res) => {
  const startTime = performance.now();
  const stepTraces: any[] = [];
  
  try {
    const ai = getGeminiClient();
    const { question, tools, model } = req.body;

    if (!question) {
      return res.status(400).json({ success: false, error: 'Your question is required to trigger the ReAct agent' });
    }

    const activeToolsSet = new Set<string>((tools || []).filter((t: any) => t.enabled).map((t: any) => t.name));

    // Construct foundational ReAct instructions
    const systemInstruction = `You are an autonomous ReAct reasoning agent that answers user queries.
You must solve the user's question by performing a step-by-step loop of thought.
You MUST alternate between "Thought", "Action", and "Observation" and never output several Steps ahead.

You only have access to these exact tools of interaction:
${activeToolsSet.has('Search') ? '1. Search: Queries the web to gather live information. Syntax: Action: Search[search terms]' : ''}
${activeToolsSet.has('Calculator') ? '2. Calculator: Solves standard mathematical expressions. Syntax: Action: Calculator[expression]' : ''}
${activeToolsSet.has('TextLength') ? '3. TextLength: Calculates the character length of a target text block. Syntax: Action: TextLength[word/phrase]' : ''}

You MUST output your analytical response in EXACTLY this sequence structure:
Thought: <Write brief explanation of your reasoning block here>
Action: <ToolName>[<ToolInput>]

(You can only request ONE tool Action at a time. After writing Action, STOP generating immediately, do not write "Observation" yourself!)

If you do NOT need a tool to answer the question, or if you already have the "Observation" showing all answers, output:
Thought: I have determined the absolute answer.
Final Answer: <the direct human-friendly final answer to the user's question>

Begin processing!
Question: ${question}`;

    // Trace starting environment
    stepTraces.push({
      id: 'react_env_init',
      stepName: 'System Setup',
      type: 'system',
      title: 'Initialize LangChain ReAct Memory & Agent',
      promptText: systemInstruction,
      outputText: `Agent activated. Tools loaded: [${Array.from(activeToolsSet).join(', ') || 'None'}]. Queue initialized.`,
      latencyMs: 12,
    });

    let currentTurn = 1;
    const maxTurns = 4;
    let agentFinished = false;
    let finalOutput = 'No answer resolved in turns.';

    // Historical log to append interactions
    const contents: any[] = [
      { role: 'user', parts: [{ text: systemInstruction }] },
    ];

    while (!agentFinished && currentTurn <= maxTurns) {
      const turnStartTime = performance.now();
      
      // Make Gemini call
      const modelCallStart = performance.now();
      const response = await ai.models.generateContent({
        model: model || 'gemini-3.5-flash',
        contents: contents,
        config: {
          temperature: 0.1, // High precision, minimal creativity
        },
      });
      const modelCallEnd = performance.now();
      
      const responseText = response.text || '';
      const turnLatency = Math.round(modelCallEnd - modelCallStart);

      // Add to conversation logs to preserve context
      contents.push({ role: 'model', parts: [{ text: responseText }] });

      // Parse current response
      // Parse "Thought:"
      let thoughtMatch = responseText.match(/Thought:\s*([^\n]+)/i);
      let thoughtSection = thoughtMatch ? thoughtMatch[1].trim() : 'Analyzing...';

      // Parse "Action:" or "Final Answer:"
      const actionMatch = responseText.match(/Action:\s*([a-zA-Z0-9_]+)\[([^\]\n]+)\]/i);
      const answerMatch = responseText.match(/Final\s*Answer:\s*([\s\S]+)$/i);

      stepTraces.push({
        id: `react_turn_${currentTurn}_llm`,
        stepName: `Turn ${currentTurn} Reasoning`,
        type: 'call',
        title: `Reasoning Loop ${currentTurn} (LLM)`,
        promptText: `Context History: ${contents.length - 1} message exchanges`,
        outputText: responseText,
        latencyMs: turnLatency,
        metadata: {
          turn: currentTurn,
          extractedThought: thoughtSection
        }
      });

      if (answerMatch && answerMatch[1]) {
        // Model declared final answer!
        finalOutput = answerMatch[1].trim();
        agentFinished = true;
        
        stepTraces.push({
          id: `react_final_parsed`,
          stepName: `Agent Parser`,
          type: 'parser',
          title: `Extract Final Answer`,
          promptText: responseText,
          outputText: `FINAL DECLARED ANSWER: ${finalOutput}`,
          latencyMs: 1,
          metadata: { turn: currentTurn }
        });
        break;
      }

      if (actionMatch && actionMatch[1]) {
        const toolName = actionMatch[1].trim();
        const toolInput = actionMatch[2].trim();

        stepTraces.push({
          id: `react_turn_${currentTurn}_action`,
          stepName: `Tool Invocation`,
          type: 'tool_call',
          title: `Action: Invoke ${toolName}`,
          promptText: `Execute tool "${toolName}" with parameters: "${toolInput}"`,
          outputText: `${toolName}[${toolInput}]`,
          latencyMs: 1,
          metadata: { toolName, toolInput, turn: currentTurn }
        });

        // Execute target tool
        let observationText = '';
        const toolExecStart = performance.now();

        if (!activeToolsSet.has(toolName)) {
          observationText = `Error: Tool "${toolName}" is not active or available.`;
        } else if (toolName === 'Calculator') {
          observationText = safeEvalMath(toolInput);
        } else if (toolName === 'TextLength') {
          observationText = String(toolInput.length);
        } else if (toolName === 'Search') {
          // Real Search Grounding!
          try {
            const searchResponse = await ai.models.generateContent({
              model: 'gemini-3.5-flash',
              contents: `Look up current factual details on this: ${toolInput}. Provide a short 2-sentence direct answer.`,
              config: {
                tools: [{ googleSearch: {} }],
                temperature: 0.1,
              }
            });
            
            let resultText = searchResponse.text || 'No information found.';
            const chunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
            let sources: string[] = [];
            if (chunks) {
              for (const chunk of chunks) {
                if (chunk.web?.uri) {
                  sources.push(`${chunk.web.title || 'Source'} (${chunk.web.uri})`);
                }
              }
            }

            if (sources.length > 0) {
              resultText += `\nSources Verified:\n - ` + sources.slice(0, 3).join('\n - ');
            }
            observationText = resultText;
          } catch (sErr: any) {
            observationText = `Search tools failed: ${sErr.message}`;
          }
        } else {
          observationText = `Error: System does not recognize tool "${toolName}".`;
        }

        const toolExecEnd = performance.now();

        stepTraces.push({
          id: `react_turn_${currentTurn}_observation`,
          stepName: `Tool Output`,
          type: 'tool_observation',
          title: `Observation: ${toolName} Output`,
          promptText: `${toolName}[${toolInput}]`,
          outputText: observationText,
          latencyMs: Math.round(toolExecEnd - toolExecStart),
          metadata: { toolName, turn: currentTurn }
        });

        // Append the observation as a user injection to lead the model's next turn
        contents.push({ 
          role: 'user', 
          parts: [{ text: `Observation: ${observationText}` }] 
        });

      } else {
        // No action or final answer matched - let's inject a correction warning
        const warning = 'System Prompt Notice: Please formulate your next step as "Action: <ToolName>[<ToolInput>]" or give a final answer starting with "Final Answer:".';
        contents.push({ 
          role: 'user', 
          parts: [{ text: `Observation: ${warning}` }] 
        });
        
        stepTraces.push({
          id: `react_turn_${currentTurn}_warning`,
          stepName: `Safety Interceptor`,
          type: 'system',
          title: `No matching Action found, injecting standard ReAct prompt formatting reminder`,
          promptText: responseText,
          outputText: warning,
          latencyMs: 1,
        });
      }

      currentTurn++;
    }

    if (!agentFinished) {
      finalOutput = 'Agent hit max reasoning loops (4) without declaring a final answer. Please try phrasing your question and tools differently.';
    }

    const totalLatency = Math.round(performance.now() - startTime);

    return res.json({
      success: true,
      output: finalOutput,
      steps: stepTraces,
      latencyMs: totalLatency,
    });
  } catch (error: any) {
    console.error('Error running ReAct Agent:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'An error occurred during ReAct agent flow.',
      steps: stepTraces,
      latencyMs: Math.round(performance.now() - startTime),
    });
  }
});

// Serve frontend assets
const startServer = async () => {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LangChain Playground backend listening on port ${PORT}`);
  });
};

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
