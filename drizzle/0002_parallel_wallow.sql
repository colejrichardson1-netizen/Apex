CREATE UNIQUE INDEX `ask_example_interaction_unique` ON `ask_examples` (`interaction_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `ask_actor_request_unique` ON `ask_interactions` (`actor_id`,`request_key`);--> statement-breakpoint
CREATE INDEX `ask_owner_date` ON `ask_interactions` (`actor_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `ask_expiry` ON `ask_interactions` (`expires_at`);