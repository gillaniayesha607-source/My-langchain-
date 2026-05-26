/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Workflow, 
  Settings2, 
  Sparkles, 
  Layers, 
  Cpu, 
  Braces, 
  HelpCircle, 
  Plus, 
  Trash2, 
  AlertCircle, 
  FileText, 
  History,
  Languages,
  ArrowRight,
  Info,
  Compass,
  Terminal
} from 'lucide-react';
import { PRESET_CHAINS } from './presetData';
import { ChainType, ChainConfig, ChainStepTrace, StructuredField, ChainVariable } from './types';
import { VisualDiagram } from './components/VisualDiagram';
import { TraceView } from './components/TraceView';

export default function App() {
  const [activeTab, setActiveTab] = useState<ChainType>('simple');
  const [apiError, setApiError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState<string>('');

  // Execution result storage
  const [finalOutput, setFinalOutput] = useState<string>('');
  const [runSteps, setRunSteps] = useState<ChainStepTrace[]>([]);
  const [totalLatency, setTotalLatency] = useState<number>(0);

  // Model parameters states
  const [model, setModel] = useState<string>('gemini-3.5-flash');
  const [temperature, setTemperature] = useState<number>(0.7);

  // Tab 1: Simple Chain States
  const [simpleTemplate, setSimpleTemplate] = useState<string>('');
  const [simpleSystem, setSimpleSystem] = useState<string>('');
  const [simpleVars, setSimpleVars] = useState<ChainVariable[]>([]);

  // Tab 2: Sequential Chain States
  const [seqBusiness, setSeqBusiness] = useState<string>('');
  const [seqFocus, setSeqFocus] = useState<string>('');
  const [seqTemplate1, setSeqTemplate1] = useState<string>('');
  const [seqTemplate2, setSeqTemplate2] = useState<string>('');

  // Tab 3: Structured Extraction States
  const [structText, setStructText] = useState<string>('');
  const [structFields, setStructFields] = useState<StructuredField[]>([]);

  // Tab 4: ReAct Agent States
  const [reactQuestion, setReactQuestion] = useState<string>('');
  const [reactTools, setReactTools] = useState<Array<{ name: string; description: string; enabled: boolean }>>([]);

  // Load preset on mount or on tab change
  const loadPresetByID = (presetId: string) => {
    const preset = PRESET_CHAINS.find(p => p.id === presetId);
    if (!preset) return;

    if (preset.type === 'simple') {
      setSimpleTemplate(preset.config.promptTemplate);
      setSimpleSystem(preset.config.systemInstruction || '');
      setSimpleVars(preset.config.variables.map((v: any) => ({ ...v })));
      setModel(preset.config.model);
      setTemperature(preset.config.temperature);
    } else if (preset.type === 'sequential') {
      setSeqBusiness(preset.config.business_type);
      setSeqFocus(preset.config.focus_area);
      setSeqTemplate1(preset.config.step1Template);
      setSeqTemplate2(preset.config.step2Template);
      setModel(preset.config.model);
      setTemperature(preset.config.temperature);
    } else if (preset.type === 'structured') {
      setStructText(preset.config.text);
      setStructFields(preset.config.fields.map((f: any) => ({ ...f })));
      setModel(preset.config.model);
      setTemperature(preset.config.temperature);
    } else if (preset.type === 'react') {
      setReactQuestion(preset.config.question);
      setReactTools(preset.config.tools.map((t: any) => ({ ...t })));
      setModel(preset.config.model);
      setTemperature(preset.config.temperature);
    }
  };

  // Initial preset loads
  useEffect(() => {
    if (activeTab === 'simple') loadPresetByID('simple-translator');
    else if (activeTab === 'sequential') loadPresetByID('sequential-branding');
    else if (activeTab === 'structured') loadPresetByID('structured-analyzer');
    else if (activeTab === 'react') loadPresetByID('react-grounded');
    
    // Clear old outputs when switching modes
    setFinalOutput('');
    setRunSteps([]);
    setTotalLatency(0);
    setApiError(null);
  }, [activeTab]);

  // Handle dynamic variable modification
  const updateVariableValue = (idx: number, newVal: string) => {
    setSimpleVars(prev => {
      const copy = [...prev];
      copy[idx].value = newVal;
      return copy;
    });
  };

  const addVariableRow = () => {
    setSimpleVars(prev => [...prev, { key: 'new_variable', value: '', description: 'Custom keyword' }]);
  };

  const removeVariableRow = (idx: number) => {
    setSimpleVars(prev => prev.filter((_, i) => i !== idx));
  };

  // Handle dynamic field modification for Structured Output
  const updateField = (idx: number, field: keyof StructuredField, value: any) => {
    setStructFields(prev => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const addFieldRow = () => {
    setStructFields(prev => [...prev, { name: 'additionalInfo', type: 'STRING', description: 'Extract items' }]);
  };

  const removeFieldRow = (idx: number) => {
    setStructFields(prev => prev.filter((_, i) => i !== idx));
  };

  // Toggle ReAct Agent tools state
  const toggleTool = (idx: number) => {
    setReactTools(prev => {
      const copy = [...prev];
      copy[idx].enabled = !copy[idx].enabled;
      return copy;
    });
  };

  // Submit and run endpoint
  const executeActiveChain = async () => {
    setIsLoading(true);
    setApiError(null);
    setFinalOutput('');
    setRunSteps([]);
    setTotalLatency(0);

    let endpoint = '/api/chain/run/simple';
    let payload: Record<string, any> = {};

    if (activeTab === 'simple') {
      endpoint = '/api/chain/run/simple';
      setLoadingStatus('Compiling prompt templates and injecting context variables...');
      payload = {
        template: simpleTemplate,
        variables: simpleVars,
        systemInstruction: simpleSystem || undefined,
        model,
        temperature
      };
    } else if (activeTab === 'sequential') {
      endpoint = '/api/chain/run/sequential';
      setLoadingStatus('Booting Chain A: Brand Name Generator & Output Parser...');
      payload = {
        business_type: seqBusiness,
        focus_area: seqFocus,
        step1Template: seqTemplate1,
        step2Template: seqTemplate2,
        model,
        temperature
      };
    } else if (activeTab === 'structured') {
      endpoint = '/api/chain/run/structured';
      setLoadingStatus('Deploying schema validator and translating mapping constraints...');
      payload = {
        text: structText,
        fields: structFields,
        model,
        temperature
      };
    } else if (activeTab === 'react') {
      endpoint = '/api/chain/run/react';
      setLoadingStatus('Initializing ReAct memory tree and invoking autonomous thinking loop...');
      payload = {
        question: reactQuestion,
        tools: reactTools,
        model
      };
    }

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      
      if (!res.ok || data.success === false) {
        throw new Error(data.error || `Server responded with status ${res.status}`);
      }

      setFinalOutput(data.output);
      setRunSteps(data.steps || []);
      setTotalLatency(data.latencyMs || 0);
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Failed to complete chain execution. Please check that your server is running and the API key is set.');
    } finally {
      setIsLoading(false);
      setLoadingStatus('');
    }
  };

  return (
    <div id="ideal_workspace" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      
      {/* Visual Header */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-cyan-500 to-indigo-600 p-2 rounded-xl text-white shadow-lg shadow-cyan-500/10">
            <Workflow className="w-6 h-6 animate-[pulse_3s_infinite]" />
          </div>
          <div>
            <span className="text-xs font-mono font-bold tracking-widest text-cyan-400 uppercase flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" /> Powered by Gemini LLM
            </span>
            <h1 className="text-lg font-bold text-slate-100 uppercase tracking-tight font-mono">
              LangChain Playground IDE
            </h1>
          </div>
        </div>

        {/* Global Preset Pillbox */}
        <div className="flex flex-wrap gap-2">
          {PRESET_CHAINS.map((p) => (
            <button 
              key={p.id}
              onClick={() => {
                setActiveTab(p.type);
                setTimeout(() => loadPresetByID(p.id), 50);
              }}
              className="text-[11px] font-mono tracking-tight bg-slate-900 hover:bg-slate-850 px-3 py-1.5 rounded-lg border border-slate-800 transition-all flex items-center gap-1.5 text-slate-300 active:scale-95"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-500" />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </header>

      {/* Main Grid Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Controls & Configurations (7/12 cols) */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Main LangChain Paradigm Tabs */}
          <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-1.5 flex gap-1 font-mono">
            {(['simple', 'sequential', 'structured', 'react'] as ChainType[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-semibold tracking-wider transition-all uppercase flex items-center justify-center gap-2 relative ${
                  activeTab === tab 
                    ? 'bg-slate-800 text-cyan-400 border border-slate-700 shadow-sm font-bold' 
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
                }`}
              >
                {tab === 'simple' && <Languages className="w-3.5 h-3.5" />}
                {tab === 'sequential' && <Layers className="w-3.5 h-3.5" />}
                {tab === 'structured' && <Braces className="w-3.5 h-3.5" />}
                {tab === 'react' && <Cpu className="w-3.5 h-3.5" />}
                <span>{tab} Chain</span>
              </button>
            ))}
          </div>

          {/* Educational Concept Banner */}
          <div className="bg-indigo-950/25 border border-indigo-900/30 rounded-xl p-4 text-xs text-slate-300 leading-relaxed flex gap-3">
            <Info className="w-5 h-5 text-indigo-400 flex-shrink-0" />
            <div>
              {activeTab === 'simple' && (
                <p>
                  <strong className="text-white">Concept (Simple LLM Chain):</strong> Compiles raw prompt sheets via a <code className="text-cyan-400 bg-slate-900 px-1 py-0.5 rounded font-mono">PromptTemplate</code>, substituting variable hooks before deploying to the model. An output string parser trims down returned payloads.
                </p>
              )}
              {activeTab === 'sequential' && (
                <p>
                  <strong className="text-white">Concept (SequentialChain):</strong> Ties multiple steps where the outcome of step one feeds as the direct variable input parameter into step two. Watch how the generated startup name from LLM-A gets injected into prompt-B!
                </p>
              )}
              {activeTab === 'structured' && (
                <p>
                  <strong className="text-white">Concept (StructuredOutput):</strong> Defines schema fields to coerce loose document materials into standard corporate JSON objects. Forces Gemini JSON Schema restrictions under the hood using native structures.
                </p>
              )}
              {activeTab === 'react' && (
                <p>
                  <strong className="text-white">Concept (ReAct Agent):</strong> Chains alternating loops of Thought, Action, and Observation. Uses math capabilities or triggers <strong className="text-cyan-400">Google Search grounding</strong> to locate factual and real-time facts securely!
                </p>
              )}
            </div>
          </div>

          {/* Configuration Form Canvas */}
          <div className="bg-slate-900/65 border border-slate-900 rounded-xl p-5 md:p-6 space-y-6 shadow-sm">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h2 className="text-sm font-bold font-mono uppercase tracking-widest text-slate-100 flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-cyan-500" />
                Configure Chain Layers & Memory
              </h2>
              <div className="flex items-center gap-4 text-xs font-mono">
                {/* Temp setting slider */}
                {activeTab !== 'react' && (
                  <label className="flex items-center gap-2 text-slate-400">
                    <span>Temp: {temperature}</span>
                    <input 
                      type="range" 
                      min="0.1" 
                      max="1.0" 
                      step="0.1" 
                      value={temperature}
                      onChange={(e) => setTemperature(parseFloat(e.target.value))}
                      className="w-20 accent-cyan-500 cursor-pointer h-1"
                    />
                  </label>
                )}
                {/* Model dropdown */}
                <select 
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="bg-slate-950 border border-slate-800 text-slate-300 rounded px-2 py-1 focus:border-cyan-500 outline-none"
                >
                  <option value="gemini-3.5-flash">gemini-3.5-flash</option>
                  <option value="gemini-3.1-pro-preview">gemini-3.1-pro (complex)</option>
                </select>
              </div>
            </div>

            {/* TAB CONTENT 1: SIMPLE CHAIN */}
            {activeTab === 'simple' && (
              <div className="space-y-4">
                
                {/* System Directive */}
                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5 font-bold tracking-wider">
                    System Instruction / AI Role
                  </label>
                  <input 
                    type="text"
                    value={simpleSystem}
                    onChange={(e) => setSimpleSystem(e.target.value)}
                    placeholder="E.g., You are a witty translation expert."
                    className="w-full bg-slate-950 border border-slate-800/80 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-500 font-mono transition-colors"
                  />
                </div>

                {/* Main Template Sheet */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-mono uppercase text-slate-400 block font-bold tracking-wider">
                      Prompt Template Form
                    </label>
                    <span className="text-[10px] text-slate-500 font-mono">Use keys like &#123;source_text&#125;</span>
                  </div>
                  <textarea
                    rows={6}
                    value={simpleTemplate}
                    onChange={(e) => setSimpleTemplate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800/80 rounded-lg p-3 text-xs text-slate-200 outline-none focus:border-cyan-500 font-mono leading-relaxed transition-colors"
                  />
                </div>

                {/* Variable Bindings list */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-mono uppercase text-slate-400 block font-bold tracking-wider">
                      Dynamic Variables Mapping
                    </label>
                    <button 
                      onClick={addVariableRow}
                      className="text-[10px] bg-slate-800 text-cyan-400 border border-slate-700 hover:bg-slate-750 px-2 py-1 rounded flex items-center gap-1 font-mono transition-all"
                    >
                      <Plus className="w-3 h-3" /> Add variable
                    </button>
                  </div>

                  <div className="space-y-2 bg-slate-950/40 p-3 rounded-lg border border-slate-850">
                    {simpleVars.map((v, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <span className="text-xs font-mono text-cyan-500 w-24 truncate font-bold bg-slate-900 px-2 py-1 rounded border border-slate-800/60" title={v.key}>
                          {`{${v.key}}`}
                        </span>
                        <input 
                          type="text" 
                          value={v.value}
                          onChange={(e) => updateVariableValue(i, e.target.value)}
                          placeholder="Binding custom value..."
                          className="flex-1 bg-slate-950 border border-slate-850 rounded p-1.5 text-xs text-slate-300 outline-none focus:border-cyan-500"
                        />
                        <button 
                          onClick={() => removeVariableRow(i)}
                          className="text-slate-500 hover:text-red-400 p-1.5 transition-colors"
                          title="Delete Variable row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {simpleVars.length === 0 && (
                      <span className="text-xs italic text-slate-600 block text-center py-2 font-mono">
                        No variables used. Raw template strings will be passed textually.
                      </span>
                    )}
                  </div>
                </div>

              </div>
            )}

            {/* TAB CONTENT 2: SEQUENTIAL CHAIN */}
            {activeTab === 'sequential' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-mono uppercase text-slate-400 block mb-1 font-bold tracking-wider">
                      Business Concept Domain (Inputs)
                    </label>
                    <input 
                      type="text"
                      value={seqBusiness}
                      onChange={(e) => setSeqBusiness(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase text-slate-400 block mb-1 font-bold tracking-wider">
                      Target Focus Area (Inputs)
                    </label>
                    <input 
                      type="text"
                      value={seqFocus}
                      onChange={(e) => setSeqFocus(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-mono uppercase text-slate-400 font-bold block">
                        Chain A Template (Namer)
                      </span>
                      <span className="text-[10px] text-amber-500 font-mono">Output matches company_name</span>
                    </div>
                    <textarea
                      rows={3}
                      value={seqTemplate1}
                      onChange={(e) => setSeqTemplate1(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-450 font-mono"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-mono uppercase text-slate-400 font-bold block">
                        Chain B Template (Pitch Writer)
                      </span>
                      <span className="text-[10px] text-emerald-400 font-mono">Consumes &#123;company_name&#125;</span>
                    </div>
                    <textarea
                      rows={3}
                      value={seqTemplate2}
                      onChange={(e) => setSeqTemplate2(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-slate-200 outline-none focus:border-cyan-450 font-mono"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 3: STRUCTURED EXTRACTION */}
            {activeTab === 'structured' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5 font-bold tracking-wider">
                    Unstructured Source Text
                  </label>
                  <textarea
                    rows={5}
                    value={structText}
                    onChange={(e) => setStructText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-3 text-xs text-slate-200 outline-none focus:border-cyan-500 font-mono leading-relaxed"
                    placeholder="Paste email logs, news feed snippets, or legal documents..."
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-mono uppercase text-slate-400 block font-bold tracking-wider">
                      Enforced Field Schemas
                    </label>
                    <button 
                      onClick={addFieldRow}
                      className="text-[10px] bg-slate-800 text-cyan-400 border border-slate-700 hover:bg-slate-750 px-2.5 py-1 rounded flex items-center gap-1 font-mono transition-all"
                    >
                      <Plus className="w-3 h-3" /> Insert Schema Field
                    </button>
                  </div>

                  <div className="space-y-2 bg-slate-950/40 p-3 rounded-lg border border-slate-850">
                    {structFields.map((field, i) => (
                      <div key={i} className="flex flex-wrap md:flex-nowrap gap-2 items-center text-xs">
                        {/* Name input */}
                        <input 
                          type="text"
                          value={field.name}
                          onChange={(e) => updateField(i, 'name', e.target.value)}
                          placeholder="fieldName"
                          className="font-mono bg-slate-950 border border-slate-850 rounded p-1.5 w-32 outline-none text-cyan-400 focus:border-cyan-500 font-semibold"
                        />
                        {/* Type select */}
                        <select
                          value={field.type}
                          onChange={(e) => updateField(i, 'type', e.target.value)}
                          className="bg-slate-950 border border-slate-850 rounded p-1.5 focus:border-cyan-500 text-slate-300 font-mono"
                        >
                          <option value="STRING">STRING</option>
                          <option value="NUMBER">NUMBER</option>
                          <option value="BOOLEAN">BOOLEAN</option>
                          <option value="ARRAY">ARRAY (strings)</option>
                        </select>
                        {/* Description input */}
                        <input 
                          type="text"
                          value={field.description}
                          onChange={(e) => updateField(i, 'description', e.target.value)}
                          placeholder="Extraction prompt details..."
                          className="flex-1 bg-slate-950 border border-slate-850 rounded p-1.5 outline-none focus:border-cyan-500"
                        />
                        {/* Trash */}
                        <button 
                          onClick={() => removeFieldRow(i)}
                          className="text-slate-500 hover:text-red-400 p-1.5 transition-colors"
                          title="Delete schema row"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {structFields.length === 0 && (
                      <span className="text-xs italic text-slate-600 block text-center py-2 font-mono">
                        No extraction coordinates loaded. Add schema lines.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB CONTENT 4: REACT AGENT */}
            {activeTab === 'react' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-1.5 font-bold tracking-wider">
                    Autonomous Question Trigger
                  </label>
                  <textarea
                    rows={4}
                    value={reactQuestion}
                    onChange={(e) => setReactQuestion(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-3 text-xs text-slate-200 outline-none focus:border-cyan-500 font-medium font-mono leading-relaxed"
                    placeholder="Enter mathematical inquiries, or search requests requiring multiple tools..."
                  />
                </div>

                <div>
                  <label className="text-xs font-mono uppercase text-slate-400 block mb-2 font-bold tracking-wider">
                    Available Agentic Tools
                  </label>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {reactTools.map((tool, idx) => (
                      <div 
                        key={tool.name}
                        onClick={() => toggleTool(idx)}
                        className={`p-3 rounded-lg border cursor-pointer select-none transition-all flex flex-col justify-between ${
                          tool.enabled 
                            ? 'bg-slate-900 border-cyan-850 shadow-sm shadow-cyan-900/10' 
                            : 'bg-slate-950/40 border-slate-850 opacity-55'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`text-xs font-mono font-bold ${tool.enabled ? 'text-cyan-400' : 'text-slate-400'}`}>
                            {tool.name === 'Search' && '🌐 Search Tool'}
                            {tool.name === 'Calculator' && '🧮 Calculator Tool'}
                            {tool.name === 'TextLength' && '📏 Text Length Tool'}
                          </span>
                          <span className={`w-2.5 h-2.5 rounded-full ${tool.enabled ? 'bg-cyan-455 animate-[pulse_2s_infinite]' : 'bg-slate-700'}`} />
                        </div>
                        <p className="text-[10px] text-slate-400 font-mono leading-relaxed">
                          {tool.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Run Pipeline CTA */}
            <div className="pt-3">
              <button
                onClick={executeActiveChain}
                disabled={isLoading}
                className="w-full py-4 px-4 bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-450 hover:to-indigo-500 text-slate-950 font-bold uppercase rounded-xl tracking-wider hover:shadow-lg hover:shadow-cyan-550/15 select-none active:scale-[0.99] disabled:opacity-50 transition-all font-mono text-xs flex items-center justify-center gap-2 text-white"
              >
                {isLoading ? (
                  <>
                    <Cpu className="w-5 h-5 animate-spin text-white" />
                    <span>Executing Pipeline layers...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 text-white fill-white h-4" />
                    <span>Run Chain Execution Pipeline</span>
                  </>
                )}
              </button>
              {isLoading && (
                <p className="text-[10px] font-mono text-center text-cyan-400 mt-2 animate-pulse">
                  {loadingStatus}
                </p>
              )}
            </div>

          </div>

          {/* Visual SVG Diagram Board */}
          <VisualDiagram type={activeTab} config={activeTab === 'simple' ? { variables: simpleVars } : activeTab === 'sequential' ? { business_type: seqBusiness } : activeTab === 'structured' ? { fields: structFields } : { tools: reactTools }} />

        </section>

        {/* RIGHT COLUMN: Output Terminal & Traces Monitoring (5/12 cols) */}
        <section className="lg:col-span-5 flex flex-col gap-6">

          {/* Execution Result Terminal */}
          <div className="bg-slate-900/50 border border-slate-900 rounded-xl p-5 shadow-sm flex flex-col min-h-[18rem] md:min-h-[22rem]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
              <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                Console final answer output
              </h2>
              <span className="text-[10px] font-mono text-slate-500">
                Piped Stream Parser
              </span>
            </div>

            {/* Main console content window */}
            <div className="flex-1 flex flex-col justify-center">
              {apiError && (
                <div className="bg-red-950/20 border border-red-900/40 p-4 rounded-lg text-sm flex gap-3 text-red-350">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-400" />
                  <div>
                    <strong className="block font-mono text-xs font-bold uppercase mb-0.5">Execution Interrupted</strong>
                    <p className="text-xs text-slate-400">{apiError}</p>
                    <p className="text-[10px] text-slate-600 mt-2 font-mono">Double check your Gemini secret API keys configurations</p>
                  </div>
                </div>
              )}

              {isLoading && (
                <div className="text-center space-y-3 py-12">
                  <div className="relative inline-flex mb-2">
                    <span className="flex h-10 w-10 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-10 w-10 bg-cyan-950 border border-cyan-800 flex items-center justify-center">
                        <Cpu className="w-5 h-5 text-cyan-455 animate-spin" />
                      </span>
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-300">Piping model vectors...</p>
                  <p className="text-[10px] text-slate-500 font-mono italic max-w-xs mx-auto">
                    {loadingStatus}
                  </p>
                </div>
              )}

              {!isLoading && !apiError && !finalOutput && (
                <div className="text-center text-slate-500 py-12">
                  <Terminal className="w-10 h-10 mx-auto text-slate-800 mb-2" />
                  <p className="text-xs font-mono">Terminal idle. Awaiting compilation trigger.</p>
                </div>
              )}

              {!isLoading && !apiError && finalOutput && (
                <div className="space-y-4 animate-fadeIn">
                  
                  {activeTab === 'structured' && (
                    <div className="space-y-2">
                      <div className="text-xs font-mono text-slate-400 bg-slate-950/60 p-2.5 rounded border border-slate-850/60">
                        <span className="text-[9px] font-bold block text-emerald-400 uppercase tracking-widest mb-1.5">JSON Output payload verified:</span>
                        <pre className="text-xs text-cyan-350 whitespace-pre-wrap overflow-x-auto h-48 md:h-64 font-mono leading-relaxed">
                          {finalOutput}
                        </pre>
                      </div>
                    </div>
                  )}

                  {activeTab !== 'structured' && (
                    <div className="bg-slate-950/60 border border-slate-850/60 p-4 rounded-xl text-slate-200 text-xs leading-relaxed max-h-[16rem] md:max-h-[22rem] overflow-y-auto">
                      <span className="text-[9px] font-bold block text-sky-400 uppercase tracking-widest font-mono mb-2">Parsed Output:</span>
                      <div className="markdown-body">
                        {finalOutput}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>

          </div>

          {/* LangSmith Micro Trace Step Indicators */}
          <div className="bg-slate-900/30 border border-slate-900 rounded-xl p-5 shadow-sm">
            <TraceView steps={runSteps} isLoading={isLoading} totalLatencyMs={totalLatency} />
          </div>

        </section>

      </main>

      {/* Humble Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 backdrop-blur-md px-6 py-4 mt-12 text-center text-xs text-slate-500 font-mono">
        <p>Built with Google Express server proxy layers and modern LangChain visual paradigms. All API keys hidden.</p>
      </footer>
    </div>
  );
}
