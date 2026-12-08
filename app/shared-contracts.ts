/** Handoff types. Profile selection is a synthetic demo context, not production authorization. */
export type ApexRole='new_hire'|'manager'|'talent_development';
export type ApexPractice='Strategy'|'Technology'|'Operations';
export type ApexStage='Before Day 1'|'Week 1'|'First 30 Days';
export type MilestoneStatus='Complete'|'Not started'|'In progress'|'Blocked';
export interface Principal {id:string;role:ApexRole;displayName:string;hireIds:string[]|null;permissionMode:'demo-only'|'authenticated';}
export interface Scope {cohort?:string;practice?:ApexPractice;stage?:ApexStage;days?:string;}
export interface Milestone {title:string;status:MilestoneStatus;due:string;doc:string;note:string;}
export interface Hire {id:string;name:string;cohort:string;practice:ApexPractice;stage:ApexStage;role:string;start:string;lead:string;buddy:string;milestones:Milestone[];}
export interface SourceCitation {id:string;title:string;quote:string;sourceUrl?:string;organization?:string;license?:{id:string;url:string};attribution?:string;modificationNotice?:string;}
export interface AskRequest {demoProfile:'daniel'|'maya'|'sarah';question:string;filters?:Scope;hireId?:string;mode?:'live';}
export interface AskResponse {contractVersion:'1.0';permissionMode:'demo-only';notice:string;mode?:'scope'|'withheld'|'live';answer?:string;error?:string;evidence?:Evidence[];citedExcerpts?:SourceCitation[];citationWarning?:string|null;drafts?:{recipient:string;subject:string;body:string;sourceIds:string[]}[];}
export interface Evidence {id:string;kind:string;title:string;text:string;doc?:string;sourceType?:'external_reference'|'fictional_apex_policy';sourceUrl?:string;policyStatus?:string;}
export interface KnowledgeDocument {id:string;title:string;category:string;sourceType:'external_reference';organization:string;sourceUrl:string;contentOwner:string|null;roles:ApexRole[];stages:ApexStage[];practices:ApexPractice[];publishedAt:string|null;reviewedAt:string|null;importedAt:string;status:'active'|'superseded';license:{id:string;url:string};attribution:string;modificationNotice:string;sections:{id:string;title:string;text:string;roles:ApexRole[]}[];}
/** Existing seed events are read-only through shared endpoints. This shape is a handoff contract,
 * not a claim that live-question persistence or observed search analytics has been implemented. */
export interface QuestionEvent {id:string;hireId:string;topic:string;text:string;date:string;unsupported:boolean;doc:string|null;}
