/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ChainType } from '../types';
import { ArrowRight, RefreshCw, Layers, Database, Cpu, BrainCircuit } from 'lucide-react';

interface VisualDiagramProps {
  type: ChainType;
  config: any;
}

export const VisualDiagram: React.FC<VisualDiagramProps> = ({ type, config }) => {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 mb-6 text-slate-300 shadow-inner">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
        <h3 className="text-xs font-mono tracking-wider uppercase text-cyan-400 flex items-center gap-2">
          <BrainCircuit className="w-4 h-4 text-cyan-400" />
          Active LangChain Architecture Graph
        </h3>
        <span className="text-[10px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md border border-slate-700">
          Client-Server Pipeline
        </span>
      </div>

      {type === 'simple' && (
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 py-3 text-center">
          <div className="flex flex-col items-center bg-slate-800/60 p-3 rounded-lg border border-slate-700 w-full md:w-44">
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">Input Variables</span>
            <div className="mt-1 flex flex-wrap justify-center gap-1.5 max-h-12 overflow-y-auto">
              {(config?.variables || []).map((v: any, idx: number) => (
                <span key={idx} className="bg-slate-900 px-1.5 py-0.5 rounded text-[9px] text-slate-300 font-mono border border-slate-700">
                  {`{${v.key}}`}
                </span>
              ))}
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-600 hidden md:block rotate-90 md:rotate-0" />
          <div className="flex flex-col items-center bg-slate-800/80 p-3 rounded-lg border border-cyan-900/40 w-full md:w-48 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-cyan-500 to-indigo-500 animate-[shimmer_2s_infinite]" />
            <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest">PromptTemplate</span>
            <p className="text-xs font-mono text-slate-400 truncate w-full mt-1 px-1">
              Compiler replaces keys
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-600 hidden md:block rotate-90 md:rotate-0" />
          <div className="flex flex-col items-center bg-indigo-950/40 p-3 rounded-lg border border-indigo-900/50 w-full md:w-44">
            <span className="text-[10px] font-mono text-indigo-300 uppercase tracking-widest">Gemini LLM</span>
            <span className="text-[10px] text-slate-300 font-mono mt-1">{config?.model || 'gemini-3.5-flash'}</span>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-600 hidden md:block rotate-90 md:rotate-0" />
          <div className="flex flex-col items-center bg-slate-800/60 p-3 rounded-lg border border-slate-700 w-full md:w-44">
            <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-widest">Output Parser</span>
            <span className="text-[9px] text-slate-400 font-mono mt-1">StringPromptParser</span>
          </div>
        </div>
      )}

      {type === 'sequential' && (
        <div className="flex flex-col items-center gap-4 py-2">
          {/* Main pipe animation */}
          <div className="grid grid-cols-1 md:grid-cols-7 items-center gap-2 w-full text-center">
            {/* Step 1 input */}
            <div className="col-span-1 bg-slate-800/60 p-2.5 rounded-lg border border-slate-700">
              <span className="text-[9px] font-mono text-slate-400 uppercase">Input Node</span>
              <p className="text-[11px] text-cyan-400 font-medium truncate mt-1">{config?.business_type || 'Custom sector'}</p>
            </div>
            <div className="flex justify-center text-slate-600">&#10142;</div>
            {/* Step 2 Model 1 */}
            <div className="col-span-1 bg-indigo-950/20 px-2 py-3 rounded-lg border border-indigo-900/40">
              <span className="text-[9px] font-mono text-indigo-300 uppercase">LLM Chain A</span>
              <p className="text-[10px] font-mono text-slate-400 mt-1">Names Generator</p>
            </div>
            <div className="flex justify-center text-slate-600">&#10142;</div>
            {/* Step 3 Parser Extractor */}
            <div className="col-span-1 bg-slate-800/80 px-2 py-2.5 rounded-lg border border-amber-900/30">
              <span className="text-[9px] font-mono text-amber-400 uppercase">Output Parser</span>
              <p className="text-[10px] text-slate-300 font-mono mt-0.5 truncate bg-slate-900 p-1 rounded-sm border border-slate-700">
                {`{company_name}`}
              </p>
            </div>
            <div className="flex justify-center text-slate-600">&#10142;</div>
            {/* Step 4 Model 2 */}
            <div className="col-span-1 bg-indigo-950/40 px-2 py-3 rounded-lg border border-indigo-800/60 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
              <span className="text-[9px] font-mono text-emerald-400 uppercase">LLM Chain B</span>
              <p className="text-[10px] text-slate-300 font-mono font-medium mt-1">Pitch Composer</p>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 font-mono text-center">
            The intermediate product generator pipes <span className="text-amber-400 font-bold">ALPHA output</span> directly into the <span className="text-emerald-400 font-bold">BETA input prompt block</span>.
          </p>
        </div>
      )}

      {type === 'structured' && (
        <div className="flex flex-col md:flex-row items-stretch justify-center gap-6 py-2">
          <div className="flex-1 bg-slate-800/40 p-3 rounded-lg border border-slate-700 flex flex-col justify-between">
            <div>
              <span className="text-[9px] font-mono text-slate-400 uppercase">Source Text Draft</span>
              <p className="text-[10px] text-slate-300 mt-1 line-clamp-3 font-mono leading-relaxed">
                {config?.text || 'Empty documents'}
              </p>
            </div>
            <div className="mt-2 border-t border-slate-700/60 pt-2 text-[10px] text-slate-500 font-mono">
              Messy Unstructured Data
            </div>
          </div>
          
          <div className="flex flex-col justify-center items-center text-slate-600 gap-1">
            <Layers className="w-5 h-5 text-indigo-400 animate-[bounce_3s_infinite]" />
            <span className="text-[9px] font-mono text-slate-500">Schema Sync</span>
          </div>

          <div className="flex-1 bg-slate-800/80 p-3 rounded-lg border border-cyan-900/30 flex flex-col justify-between">
            <div>
              <span className="text-[9px] font-mono text-cyan-400 uppercase">Response JSON Schema</span>
              <div className="mt-1 flex flex-wrap gap-1">
                {(config?.fields || []).map((f: any, idx: number) => (
                  <span key={idx} className="bg-slate-900 text-slate-300 text-[8px] font-mono px-1.5 py-0.5 rounded border border-slate-700">
                    {`${f.name}: ${f.type}`}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-2 border-t border-slate-700/60 pt-2 text-[10px] text-emerald-400 font-mono flex items-center gap-1">
              <Database className="w-3.5 h-3.5" /> Enforced Strict Mapping
            </div>
          </div>
        </div>
      )}

      {type === 'react' && (
        <div className="flex flex-col items-center py-2 text-center">
          <div className="flex flex-wrap justify-center items-center gap-4">
            <div className="bg-slate-800 p-2.5 rounded-lg border border-slate-700 w-32">
              <span className="text-[9px] font-mono text-cyan-400 uppercase tracking-wider block">1. THREAD INSTANCE</span>
              <span className="text-[11px] font-medium text-slate-300 font-mono block mt-1">Question Input</span>
            </div>
            
            <div className="text-slate-600 font-mono">&#10230;</div>

            <div className="bg-slate-800/90 py-2.5 px-3 rounded-lg border border-indigo-900/50 w-36 relative">
              <span className="text-[9px] font-mono text-indigo-300 uppercase tracking-wider block">2. REASONING LOOP</span>
              <div className="flex items-center justify-center gap-1 mt-1 text-slate-300 font-mono text-[11px]">
                <Cpu className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                <span>Compute Step</span>
              </div>
            </div>

            <div className="text-slate-600 font-mono">&#10230;</div>

            <div className="bg-slate-800 p-2.5 rounded-lg border border-slate-700 w-32">
              <span className="text-[9px] font-mono text-amber-400 uppercase tracking-wider block">3. TOOL ACTIONS</span>
              <div className="mt-1 flex gap-1 justify-center">
                {(config?.tools || []).filter((t: any) => t.enabled).map((t: any, idx: number) => (
                  <span key={idx} className="bg-slate-900 text-slate-300 text-[8px] font-mono px-1 py-0.5 rounded" title={t.description}>
                    {t.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="text-slate-600 font-mono">&#10230;</div>

            <div className="bg-slate-800/50 p-2.5 rounded-lg border border-slate-700 w-32">
              <span className="text-[9px] font-mono text-emerald-400 uppercase tracking-wider block">4. EVAL BACK FEED</span>
              <span className="text-[10px] text-slate-400 font-mono block mt-1">Observation Input</span>
            </div>
          </div>
          
          <div className="mt-3 flex items-center gap-2 text-[9px] bg-slate-950 px-3 py-1.5 rounded-md text-slate-400 font-mono border border-slate-800">
            <RefreshCw className="w-3 h-3 text-cyan-500 animate-[spin_4s_linear_infinite]" />
            Continuous agent reasoning until goal achieved (Thought &rarr; Action &rarr; Observation &rarr; Final Answer)
          </div>
        </div>
      )}
    </div>
  );
};
