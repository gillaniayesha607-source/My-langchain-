/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PresetChain } from './types';

export const PRESET_CHAINS: PresetChain[] = [
  {
    id: 'simple-translator',
    name: 'Smart Translator & Formatter',
    description: 'A classic PromptTemplate -> LLM -> String Parser chain. Compiles custom templates with dynamic keyword injects.',
    type: 'simple',
    icon: 'languages',
    config: {
      promptTemplate: 'Translate the following paragraph into {target_language}.\nMake sure the translation sounds natural, modern, and has an expert tone.\n\nParagraph:\n"{source_text}"',
      systemInstruction: 'You are an elite bilingual translator. Respond with the translated text and nothing else.',
      variables: [
        { key: 'target_language', value: 'French', description: 'Target Translation Language' },
        { key: 'source_text', value: 'The concept of a chain in LangChain is about piping inputs together sequentially so that models can execute logical plans step-by-step.', description: 'The text block you wish to translate' }
      ],
      model: 'gemini-3.5-flash',
      temperature: 0.3
    }
  },
  {
    id: 'sequential-branding',
    name: 'Startup Brand & Pitch Pipe',
    description: 'A chain where output from Step 1 (Company Name Generator) is parsed and passed as input variable `{company_name}` directly to Step 2 (Elevator Pitch Composer).',
    type: 'sequential',
    icon: 'workflow',
    config: {
      business_type: 'Ecological Solar Energy',
      focus_area: 'Smart Grid micro-batteries for urban apartments',
      step1Template: 'Suggest 3 unique, modern, and highly brandable startup names for a business in the {business_type} industry that specifically focuses on {focus_area}.\nFormat each option clearly on a numbered line in double asterisks, like: 1. **Name**',
      step2Template: 'Write an elite, catchy, and highly polished 2-sentence marketing pitch for our new venture: {company_name}.\nThe company specializes in {business_type}.\nInclude an inspiring 3-word modern slogan at the very end of the pitch in quotation marks.',
      model: 'gemini-3.5-flash',
      temperature: 0.8
    }
  },
  {
    id: 'structured-analyzer',
    name: 'Support Case Schema Extractor',
    description: 'Uses JSON schemas and response requirements to extract structured fields (such as sentiment, urgent status, and action items) from messy support logs.',
    type: 'structured',
    icon: 'braces',
    config: {
      text: `From: aisha.gillani@example.com
To: support@cloudspace.io
Subject: CRITICAL BREAKING: Database Sync Outages!

Hi Team,
I am writing to you because our live database replication service has been failing since 08:00 AM. This is absolutely critical as it is blocking our shipping department from fulfilling orders. We've tried rebooting the proxy servers, but we keep seeing 'Error 409: Connection Blocked'. 

Please look into this immediately and assign a high-priority engineer. Let me know if you need our diagnostics log, which I can send.

Thanks,
Aisha Gillani`,
      fields: [
        { name: 'senderName', type: 'STRING', description: 'Full name of the sender' },
        { name: 'priorityLevel', type: 'STRING', description: 'Urgency level: LOW, MEDIUM, HIGH, or CRITICAL' },
        { name: 'isSystemDown', type: 'BOOLEAN', description: 'True if there is an total active system outage' },
        { name: 'primaryErrorMsg', type: 'STRING', description: 'Specific error log or error message reported if any' },
        { name: 'actionItems', type: 'ARRAY', description: 'Bullet list of concrete physical action steps required from the support team to resolve this issue' }
      ],
      model: 'gemini-3.5-flash',
      temperature: 0.1
    }
  },
  {
    id: 'react-grounded',
    name: 'ReAct Agent (Search + Math)',
    description: 'Drives a reasoning loop. Alternates Thoughts, Actions, and Observations. Uses Calculator tool on Express, and live Google Search grounding to answer complex contextual facts.',
    type: 'react',
    icon: 'cpu',
    config: {
      question: "Multiply the number of characters in the word 'Antigravity' by 25, and then add the year of the last summer olympics?",
      tools: [
        { name: 'Search', description: 'Uses real-time Google Search grounding to gather current facts.', enabled: true },
        { name: 'Calculator', description: 'Safe math parser for arithmetic.', enabled: true },
        { name: 'TextLength', description: 'Counts actual string length.', enabled: true }
      ],
      model: 'gemini-3.5-flash',
      temperature: 0.1
    }
  }
];
