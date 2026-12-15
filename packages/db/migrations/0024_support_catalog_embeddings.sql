CREATE TABLE `support_catalog_embeddings` (
	`kind` text NOT NULL,
	`target_id` text NOT NULL,
	`business_id` text NOT NULL,
	`document` text NOT NULL,
	`embedding` blob NOT NULL,
	`embedding_model` text NOT NULL,
	`content_hash` text NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`kind`, `target_id`),
	FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `support_catalog_embeddings_business_idx` ON `support_catalog_embeddings` (`business_id`);--> statement-breakpoint
CREATE INDEX `support_catalog_embeddings_lookup_idx` ON `support_catalog_embeddings` (`embedding_model`,`kind`);