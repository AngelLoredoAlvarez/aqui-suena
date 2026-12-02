CREATE TABLE `ai_usage` (
	`day` text NOT NULL,
	`scope` text NOT NULL,
	`kind` text NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`neuron_estimate` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `scope`, `kind`)
);
--> statement-breakpoint
CREATE TABLE `media_insights` (
	`id` text PRIMARY KEY NOT NULL,
	`media_id` text NOT NULL,
	`business_id` text NOT NULL,
	`photo_id` text,
	`flyer_id` text,
	`kind` text NOT NULL,
	`visibility` text DEFAULT 'private' NOT NULL,
	`ocr_text` text,
	`caption` text,
	`document` text DEFAULT '' NOT NULL,
	`embedding` blob,
	`embedding_model` text,
	`content_hash` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`error` text,
	`attempts` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`photo_id`) REFERENCES `photos`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`flyer_id`) REFERENCES `flyers`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_insights_media_id_unique` ON `media_insights` (`media_id`);--> statement-breakpoint
CREATE INDEX `media_insights_business_kind_status_idx` ON `media_insights` (`business_id`,`kind`,`status`);--> statement-breakpoint
CREATE INDEX `media_insights_status_idx` ON `media_insights` (`status`);--> statement-breakpoint
CREATE VIRTUAL TABLE `media_insights_fts` USING fts5(
	`media_id` UNINDEXED,
	`document`,
	`ocr_text`,
	`caption`,
	tokenize = 'unicode61'
);