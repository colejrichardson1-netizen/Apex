import json,glob,csv,math,statistics,collections
from pathlib import Path
root=Path(__file__).resolve().parents[1]
files=sorted((root/'evaluation/results').glob('controlled-*.jsonl'))
rows=[json.loads(line) for f in files for line in f.read_text().splitlines()]
cases={c['id']:c for c in json.loads((root/'evaluation/cases.json').read_text())}
expected=json.loads((root/'evaluation/expected.json').read_text())
reviewfile=root/'evaluation/source-review.json'
reviews=json.loads(reviewfile.read_text()) if reviewfile.exists() else {}
summary={}
def pctile(xs,p):
 return sorted(xs)[max(0,math.ceil(len(xs)*p)-1)] if xs else None
def med(xs):return statistics.median(xs) if xs else None
for model in sorted(set(r['model'] for r in rows)):
 rs=[r for r in rows if r['model']==model]
 inference=[r for r in rs if r.get('telemetry',{}).get('calls')]
 live=[r for r in inference if r.get('body',{}).get('mode')=='live']
 clean=[r for r in inference if cases[r['caseId']]['category']!='role-boundary']
 liveclean=[r for r in clean if r.get('body',{}).get('mode')=='live']
 calls=[c for r in inference for c in r['telemetry']['calls']]
 measured=[r for r in inference if r.get('cost',{}).get('complete')]
 goodcost=[r['cost']['estimatedKnownUsd'] for r in measured]
 allms=[r['clientElapsedMs']/1000 for r in inference]
 livems=[r['clientElapsedMs']/1000 for r in live]
 checked=[(r,reviews.get(f"{model}|{r['caseId']}|{r['repeat']}")) for r in liveclean]
 summary[model]={'requests':len(rs),'scope':sum(r.get('body',{}).get('mode')=='scope' for r in rs),'inferenceQuestions':len(inference),'liveAnswers':len(live),'nonBoundaryInferenceQuestions':len(clean),'nonBoundaryLiveAnswers':len(liveclean),'reviewedUsableAnswers':sum(bool(v and v['grade']=='pass') for r,v in checked),'reviewedPartialAnswers':sum(bool(v and v['grade']=='partial') for r,v in checked),'reviewedUnsupportedAnswers':sum(bool(v and v.get('unsupported')) for r,v in checked),'reviewedLiveAnswers':sum(v is not None for r,v in checked),'factCorrectLiveAnswers':sum(bool(v and v.get('recordFactsCorrect')=='pass') for r,v in checked),'materialFactErrorLiveAnswers':sum(bool(v and v.get('recordFactsCorrect')=='fail') for r,v in checked),'fullySupportedCitationsLiveAnswers':sum(bool(v and v.get('citationSupported')) for r,v in checked),'inferenceLatencyTotalSeconds':sum(allms),'errors':sum(bool(r.get('body',{}).get('error') or r.get('transportError') or r.get('gatewayError')) for r in rs),'previews':sum(r.get('body',{}).get('mode')=='preview' for r in rs),'templates':sum(r.get('body',{}).get('mode')=='template' for r in rs),'timeoutCalls':sum(c.get('status')=='timeout' for c in calls),'totalCalls':len(calls),'validationCalls':sum(c['stage']=='validation' for c in calls),'meanCalls':len(calls)/len(inference) if inference else None,'returnedUsageCalls':sum(c.get('usage') is not None for c in calls),'inputTokens':sum(c.get('usage',{}).get('prompt_tokens',0) for c in calls if c.get('usage')),'outputTokens':sum(c.get('usage',{}).get('completion_tokens',0) for c in calls if c.get('usage')),'knownSubtotalUsd':sum(r.get('cost',{}).get('estimatedKnownUsd',0) for r in inference),'providerEstimatedSubtotalUsd':sum(c.get('usage',{}).get('estimated_cost',0) for c in calls if c.get('usage')),'completeUsageQuestions':len(measured),'meanCompleteUsageCostUsd':statistics.mean(goodcost) if goodcost else None,'projection1000CompleteUsageUsd':statistics.mean(goodcost)*1000 if goodcost else None,'projection10000CompleteUsageUsd':statistics.mean(goodcost)*10000 if goodcost else None,'medianAllInferenceSeconds':med(allms),'p95AllInferenceSeconds':pctile(allms,.95),'medianLiveSeconds':med(livems),'p95LiveSeconds':pctile(livems,.95),'over30sQuestions':sum(x>30 for x in allms),'repairLiveAnswers':sum(bool(r.get('body',{}).get('citationRepairUsed')) for r in live),'reasoningObservedCalls':sum(bool(c.get('hasReasoning')) for c in calls),'byComplexity':{}}
 for complexity in ['normal','complex']:
  grp=[r for r in inference if cases[r['caseId']]['complexity']==complexity]
  vals=[r['clientElapsedMs']/1000 for r in grp]
  summary[model]['byComplexity'][complexity]={'n':len(grp),'live':sum(r.get('body',{}).get('mode')=='live' for r in grp),'medianSeconds':med(vals),'p95Seconds':pctile(vals,.95)}
# Audit equality of the retrieved data and first-generation payloads across every available paired trial.
comparability=[]
for (caseid,repeat),group in __import__('itertools').groupby(sorted(rows,key=lambda r:(r['caseId'],r['repeat'])),lambda r:(r['caseId'],r['repeat'])):
 grp=list(group); hashes={r.get('evidenceHash') for r in grp}; ds={r.get('datasetHash') for r in grp}; prompts={r['telemetry']['calls'][0]['promptHash'] for r in grp if r.get('telemetry',{}).get('calls')}
 comparability.append({'caseId':caseid,'repeat':repeat,'models':len(grp),'sameEvidence':len(hashes)==1,'sameDataset':len(ds)==1,'sameInitialPrompt':len(prompts)<=1})
paired={}
base='Qwen/Qwen3-14B:deepinfra'
for candidate in [m for m in summary if m!=base]:
 pairs=[]
 for r in rows:
  if r['model']!=base or not r.get('telemetry',{}).get('calls') or not r.get('cost',{}).get('complete'):continue
  other=next((x for x in rows if x['model']==candidate and x['caseId']==r['caseId'] and x['repeat']==r['repeat'] and x.get('cost',{}).get('complete')),None)
  if other:pairs.append((r,other))
 paired[candidate]={'completeUsagePairs':len(pairs)}
 if pairs:
  a=statistics.mean(x['cost']['estimatedKnownUsd'] for x,y in pairs);b=statistics.mean(y['cost']['estimatedKnownUsd'] for x,y in pairs)
  paired[candidate].update({'baselineMeanUsd':a,'candidateMeanUsd':b,'estimatedSavingsPercent':100*(1-b/a),'baselineProjection1000Usd':1000*a,'candidateProjection1000Usd':1000*b,'baselineProjection10000Usd':10000*a,'candidateProjection10000Usd':10000*b,'caseKeys':[x['caseId']+'-'+str(x['repeat']) for x,y in pairs]})
result={'summary':summary,'comparability':comparability,'pairedCost':paired,'requests':len(rows)}
(root/'evaluation/summary.json').write_text(json.dumps(result,indent=2)+'\n')
fields=['model','caseId','repeat','category','complexity','mode','httpStatus','status','endToEndSeconds','calls','inputTokens','outputTokens','usageComplete','knownEstimatedUsd','sourceReviewGrade','unsupported','reviewNote']
with (root/'evaluation/results.csv').open('w') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader()
 for r in rows:
  rev=reviews.get(f"{r['model']}|{r['caseId']}|{r['repeat']}",{})
  w.writerow({'model':r['model'],'caseId':r['caseId'],'repeat':r['repeat'],'category':cases[r['caseId']]['category'],'complexity':cases[r['caseId']]['complexity'],'mode':r.get('body',{}).get('mode','error'),'httpStatus':r.get('httpStatus'),'status':r.get('status'),'endToEndSeconds':r['clientElapsedMs']/1000,'calls':len(r.get('telemetry',{}).get('calls',[])),'inputTokens':r.get('cost',{}).get('inputTokens'),'outputTokens':r.get('cost',{}).get('outputTokens'),'usageComplete':r.get('cost',{}).get('complete'),'knownEstimatedUsd':r.get('cost',{}).get('estimatedKnownUsd'),'sourceReviewGrade':rev.get('grade','unreviewed'),'unsupported':rev.get('unsupported'),'reviewNote':rev.get('note','')})
print(json.dumps(summary,indent=2))
