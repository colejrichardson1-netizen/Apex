CREATE TABLE `ask_examples` (
	`id` text PRIMARY KEY NOT NULL,
	`interaction_id` text NOT NULL,
	`reviewer_id` text NOT NULL,
	`updated_at` text NOT NULL,
	`status` text NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	`source_ids_json` text NOT NULL,
	`source_rights_note` text NOT NULL,
	`consent_confirmed` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ask_feedback` (
	`interaction_id` text PRIMARY KEY NOT NULL,
	`helpful` text NOT NULL,
	`reason` text,
	`share_review` text DEFAULT 'no' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `ask_interactions` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_id` text NOT NULL,
	`request_key` text NOT NULL,
	`request_hash` text NOT NULL,
	`created_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`role` text NOT NULL,
	`context_json` text NOT NULL,
	`question` text NOT NULL,
	`category` text NOT NULL,
	`provenance` text NOT NULL,
	`status` text NOT NULL,
	`result_json` text,
	`review_status` text DEFAULT 'unreviewed' NOT NULL
);
