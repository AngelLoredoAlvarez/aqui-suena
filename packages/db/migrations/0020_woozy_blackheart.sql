CREATE TABLE `assistant_stats` (
	`day` text NOT NULL,
	`business_id` text NOT NULL,
	`kind` text NOT NULL,
	`channel` text NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`day`, `business_id`, `kind`, `channel`),
	FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `assistant_stats_business_day_idx` ON `assistant_stats` (`business_id`,`day`);