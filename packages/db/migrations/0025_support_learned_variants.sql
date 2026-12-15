CREATE TABLE `support_feedback_events` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`variant` text NOT NULL,
	`canonical` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `support_feedback_events_pair_idx` ON `support_feedback_events` (`variant`,`canonical`,`kind`);--> statement-breakpoint
CREATE INDEX `support_feedback_events_expires_idx` ON `support_feedback_events` (`expires_at`);--> statement-breakpoint
CREATE TABLE `support_learned_variants` (
	`variant` text PRIMARY KEY NOT NULL,
	`canonical` text NOT NULL,
	`frequency` integer NOT NULL,
	`accepted_count` integer NOT NULL,
	`confidence` real NOT NULL,
	`updated_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `support_learned_variants_canonical_idx` ON `support_learned_variants` (`canonical`);--> statement-breakpoint
CREATE INDEX `support_learned_variants_updated_idx` ON `support_learned_variants` (`updated_at`);--> statement-breakpoint
CREATE INDEX `support_learned_variants_expires_idx` ON `support_learned_variants` (`expires_at`);--> statement-breakpoint
CREATE TABLE `support_suggestion_offers` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`variant` text NOT NULL,
	`canonical` text NOT NULL,
	`query` text NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `support_conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `support_suggestion_offers_conversation_idx` ON `support_suggestion_offers` (`conversation_id`);--> statement-breakpoint
CREATE INDEX `support_suggestion_offers_expires_idx` ON `support_suggestion_offers` (`expires_at`);