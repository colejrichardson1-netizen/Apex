import {sqliteTable,text,uniqueIndex,index} from 'drizzle-orm/sqlite-core';
export const integrationSecrets=sqliteTable('integration_secrets',{
 id:text('id').primaryKey(),
 ciphertext:text('ciphertext').notNull(),
 updatedAt:text('updated_at').notNull(),
});

// Ask Apex logging is separate from the unchanged synthetic employee seed.
export const askInteractions=sqliteTable('ask_interactions',{
 id:text('id').primaryKey(),actorId:text('actor_id').notNull(),requestKey:text('request_key').notNull(),requestHash:text('request_hash').notNull(),
 createdAt:text('created_at').notNull(),expiresAt:text('expires_at').notNull(),role:text('role').notNull(),contextJson:text('context_json').notNull(),
 question:text('question').notNull(),category:text('category').notNull(),provenance:text('provenance').notNull(),status:text('status').notNull(),
 resultJson:text('result_json'),reviewStatus:text('review_status').notNull().default('unreviewed'),
},t=>[uniqueIndex('ask_actor_request_unique').on(t.actorId,t.requestKey),index('ask_owner_date').on(t.actorId,t.createdAt),index('ask_expiry').on(t.expiresAt)]);
export const askFeedback=sqliteTable('ask_feedback',{
 interactionId:text('interaction_id').primaryKey(),helpful:text('helpful').notNull(),reason:text('reason'),shareReview:text('share_review').notNull().default('no'),updatedAt:text('updated_at').notNull(),
});
export const askExamples=sqliteTable('ask_examples',{
 id:text('id').primaryKey(),interactionId:text('interaction_id').notNull(),reviewerId:text('reviewer_id').notNull(),updatedAt:text('updated_at').notNull(),
 status:text('status').notNull(),question:text('question').notNull(),answer:text('answer').notNull(),sourceIdsJson:text('source_ids_json').notNull(),
 sourceRightsNote:text('source_rights_note').notNull(),consentConfirmed:text('consent_confirmed').notNull(),
},t=>[uniqueIndex('ask_example_interaction_unique').on(t.interactionId)]);
