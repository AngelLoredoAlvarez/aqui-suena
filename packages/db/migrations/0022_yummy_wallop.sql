CREATE TABLE `support_conversations` (
	`id` text PRIMARY KEY NOT NULL,
	`account_id` text,
	`token_hash` text,
	`locale` text DEFAULT 'es' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`last_message_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `support_conversations_token_hash_unique` ON `support_conversations` (`token_hash`);--> statement-breakpoint
CREATE INDEX `support_conversations_account_last_idx` ON `support_conversations` (`account_id`,`last_message_at`);--> statement-breakpoint
CREATE INDEX `support_conversations_expires_idx` ON `support_conversations` (`expires_at`);--> statement-breakpoint
CREATE TABLE `support_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`links_json` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `support_conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `support_messages_conversation_created_idx` ON `support_messages` (`conversation_id`,`created_at`);