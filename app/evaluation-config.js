export const EVALUATION_MODELS=['Qwen/Qwen3-14B:deepinfra','Qwen/Qwen3-32B:deepinfra','google/gemma-3-27b-it:deepinfra'];
export const EVALUATION_REQUEST_AT='2026-11-14T20:00:00.000Z';
export const MODEL_RATES={
 'Qwen/Qwen3-14B:deepinfra':{input:0.12,output:0.24},
 'Qwen/Qwen3-32B:deepinfra':{input:0.08,output:0.28},
 'google/gemma-3-27b-it:deepinfra':{input:0.08,output:0.16},
};
export function usageCost(calls,model){
 const rates=MODEL_RATES[model];let input=0,output=0,known=0;
 for(const call of calls){const u=call.usage;if(Number.isFinite(u?.prompt_tokens)&&Number.isFinite(u?.completion_tokens)){input+=u.prompt_tokens;output+=u.completion_tokens;known++;}}
 return {inputTokens:input,outputTokens:output,usageKnownCalls:known,attemptedCalls:calls.length,complete:known===calls.length,estimatedKnownUsd:(input*rates.input+output*rates.output)/1e6};
}

// Explicit opt-in protects against retained provider secret bindings after key removal.
export function evaluationAllowed(config,presentedKey){return config.HF_EVALUATION_ENABLED==='true'&&!!config.HF_EVALUATION_KEY&&presentedKey===config.HF_EVALUATION_KEY;}
