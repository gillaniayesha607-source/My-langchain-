/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Shared UI and execution structure types for LangChain Playground

export interface ChainVariable {
  key: string;
  value: string;
  description?: string;
}

export type ChainType = 'simple' | 'sequential' | 'structured' | 'react';

export interface ChainConfig {
  id: string;
  name: string;
  description: string;
  type: ChainType;
  promptTemplate: string;
  variables: ChainVariable[];
  systemInstruction?: string;
  model: string;
  temperature: number;
}

export interface StructuredField {
  name: string;
  type: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'ARRAY';
  description: string;
}

export interface StructuredConfig extends ChainConfig {
  fields: StructuredField[];
}

export interface ReActTool {
  name: string;
  description: string;
  enabled: boolean;
}

export interface ReActConfig extends ChainConfig {
  tools: ReActTool[];
}

export interface ChainStepTrace {
  id: string;
  stepName: string;
  type: 'prompt' | 'call' | 'parser' | 'tool_call' | 'tool_observation' | 'system';
  title: string;
  promptText?: string;
  outputText?: string;
  latencyMs: number;
  metadata?: Record<string, any>;
}

export interface ChainRunResult {
  success: boolean;
  output: string;
  steps: ChainStepTrace[];
  latencyMs: number;
  error?: string;
}

export interface PresetChain {
  id: string;
  name: string;
  description: string;
  type: ChainType;
  icon: string;
  config: any;
}
