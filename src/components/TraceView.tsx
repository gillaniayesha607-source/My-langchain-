/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ChainStepTrace } from '../types';
import Markdown from 'react-markdown';
import { 
  FileText, 
  Cpu, 
  Settings, 
  CheckCircle2, 
  Clock, 
  ChevronDown, 
  ChevronRight, 
  ExternalLink,
  Search,
  Terminal,
  Calculator,
  Eye,
  Info
} from 'lucide-react';

interface TraceViewProps {
  steps: ChainStepTrace[];
  isLoading: boolean;
  totalLatencyMs: number;
}

export const TraceView: React.FC<TraceViewProps> = ({ steps, isLoading, totalLatencyMs }) => {
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({
    'step_prompt_compilation': true,
    'step_llm_call': true,
    'step_output_parser': true,
    'seq_step1_prompt': true,
    'seq_step1_call': true,
    'seq_step2_prompt': true,
    'seq_step2_call': true,
    'struct_prompt_comp': true,
    'struct_llm_call': true,
    'struct_parser': true,
    'react_env_init': true
  });

  const toggleStep = (id: string) => {
    setExpandedSteps(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getStepIcon = (type: ChainStepTrace['type']) => {
    switch (type) {
      case 'prompt':
        return <FileText className="w-4 h-4 text-cyan-400" />;
      case 'call':
        return <Cpu className="w-4 h-4 text-indigo-400" />;
      case 'parser':
        return <Settings className="w-4 h-4 text-emerald-400" />;
      case 'tool_call':
        return <Terminal className="w-4 h-4 text-amber-400" />;
      case 'tool_observation':
        return <Eye className="w-4 h-4 text-sky-400" />;
      case 'system':
      default:
        return <Info className="w-4 h-4 text-slate-400" />;
    }
  };

  const getStepBgColor = (type: ChainStepTrace['type']) => {
    switch (type) {
      case 'prompt':
        return 'border-cyan-900/30 bg-slate-900/30';
      case 'call':
        return 'border-indigo-900/40 bg-indigo-950/10';
      case 'parser':
        return 'border-emerald-950 bg-emerald-950/10';
      case 'tool_call':
        return 'border-amber-950 bg-amber-950/15';
      case 'tool_observation':
        return 'border-sky-950 bg-sky-950/10';
      case 'system':
      default:
        return 'border-slate-800 bg-slate-900/50';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
        <h3 className="text-sm font-semibold text-slate-200 uppercase tracking-widest font-mono flex items-center gap-2">
          <span>LangSmith Run Trace logs</span>
          {isLoading && (
            <span className="inline-flex h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
          )}
        </h3>
        {steps.length > 0 && (
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 bg-slate-900 px-2.5 py-1 rounded-md border border-slate-800">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>Total Latency: </span>
            <span className="text-slate-200 font-bold">{totalLatencyMs} ms</span>
          </div>
        )}
      </div>

      {steps.length === 0 && !isLoading && (
        <div className="border border-dashed border-slate-800 rounded-xl p-8 text-center text-slate-500">
          <Terminal className="w-8 h-8 mx-auto mb-2 text-slate-600" />
          <p className="text-sm">No chain execution runs evaluated yet.</p>
          <p className="text-xs text-slate-600 mt-1">Configure parameters and hit &quot;Execute LangChain&quot; above to watch the trace process live.</p>
        </div>
      )}

      {isLoading && steps.length === 0 && (
        <div className="space-y-3">
          <div className="h-16 bg-slate-800/20 rounded-xl border border-slate-800/40 animate-pulse" />
          <div className="h-24 bg-slate-800/20 rounded-xl border border-slate-800/40 animate-pulse h-32" />
          <div className="h-16 bg-slate-800/20 rounded-xl border border-slate-800/40 animate-pulse" />
        </div>
      )}

      <div className="space-y-3">
        {steps.map((step, idx) => {
          const isExpanded = !!expandedSteps[step.id];
          return (
            <div 
              key={step.id || idx} 
              id={step.id}
              className={`border rounded-xl transition-all duration-300 overflow-hidden ${getStepBgColor(step.type)}`}
            >
              {/* Header Toggle Row */}
              <div 
                onClick={() => toggleStep(step.id)}
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-800/40 transition-colors select-none"
              >
                <div className="flex items-center gap-3">
                  <div className="p-1 rounded bg-slate-900 border border-slate-800">
                    {getStepIcon(step.type)}
                  </div>
                  <div>
                    <span className="text-xs font-mono text-slate-400 uppercase tracking-widest block">
                      Step {idx + 1}: {step.stepName}
                    </span>
                    <span className="text-sm font-medium text-slate-200">
                      {step.title}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 font-mono">
                  {step.latencyMs > 0 && (
                    <span className="text-xs text-slate-400 bg-slate-900/60 px-2 py-0.5 rounded border border-slate-850">
                      {step.latencyMs} ms
                    </span>
                  )}
                  {step.type === 'parser' ? (
                    <span className="text-[10px] bg-emerald-950/80 text-emerald-400 border border-emerald-900 px-1.5 py-0.5 rounded uppercase font-bold">
                      Parsed
                    </span>
                  ) : step.type === 'call' ? (
                    <span className="text-[10px] bg-indigo-955 text-indigo-400 border border-indigo-900 px-1.5 py-0.5 rounded uppercase font-bold">
                      Call
                    </span>
                  ) : step.type === 'tool_call' ? (
                    <span className="text-[10px] bg-amber-955 text-amber-400 border border-amber-900 px-1.5 py-0.5 rounded uppercase font-bold">
                      Action
                    </span>
                  ) : step.type === 'tool_observation' ? (
                    <span className="text-[10px] bg-sky-955 text-sky-450 border border-sky-900 px-1.5 py-0.5 rounded uppercase font-bold">
                      Observe
                    </span>
                  ) : (
                    <span className="text-[10px] bg-slate-900 text-slate-400 border border-slate-800 px-1.5 py-0.5 rounded uppercase font-bold">
                      Active
                    </span>
                  )}
                  
                  {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                </div>
              </div>

              {/* Collapsible Content */}
              {isExpanded && (
                <div className="border-t border-slate-800/80 p-4 bg-slate-950/40 space-y-3">
                  {step.promptText && (
                    <div>
                      <span className="text-[10px] font-mono block mb-1 text-slate-500 uppercase tracking-wider">
                        Step Input Content
                      </span>
                      <pre className="text-xs bg-slate-950 p-3 rounded-lg border border-slate-900 overflow-x-auto text-slate-300 font-mono whitespace-pre-wrap leading-relaxed">
                        {step.promptText}
                      </pre>
                    </div>
                  )}

                  {step.outputText && (
                    <div>
                      <span className="text-[10px] font-mono block mb-1 text-slate-500 uppercase tracking-wider">
                        {step.type === 'parser' ? 'Parsed Output Payload' : 'Step Response Content'}
                      </span>
                      
                      {step.type === 'parser' && step.outputText.startsWith('{') ? (
                        <pre className="text-xs bg-slate-950 p-3 rounded-lg border border-slate-900 overflow-x-auto text-emerald-300 font-mono whitespace-pre-wrap">
                          {step.outputText}
                        </pre>
                      ) : step.type === 'tool_call' ? (
                        <pre className="text-xs bg-slate-950 p-3 rounded-lg border border-slate-900 overflow-x-auto text-amber-300 font-mono leading-relaxed block">
                          {step.outputText}
                        </pre>
                      ) : (
                        <div className="bg-slate-950 p-3.5 rounded-lg border border-slate-900 text-slate-300 text-xs leading-relaxed overflow-x-auto">
                          <div className="markdown-body">
                            <Markdown>{step.outputText}</Markdown>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {step.metadata && Object.keys(step.metadata).length > 0 && (
                    <div className="pt-2 border-t border-slate-900 flex flex-wrap gap-x-4 gap-y-1">
                      {Object.entries(step.metadata).map(([mK, mV]) => (
                        <span key={mK} className="text-[10px] font-mono text-slate-500">
                          <strong className="text-slate-400">{mK}:</strong> {typeof mV === 'object' ? JSON.stringify(mV) : String(mV)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
