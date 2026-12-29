CREATE TABLE `business_drafts` (
	`account_id` text PRIMARY KEY NOT NULL,
	`category` text,
	`subcategory` text,
	`category_other` text,
	`subcategory_other` text,
	`name` text,
	`phone` text,
	`whatsapp` text,
	`address` text,
	`hours` text,
	`delivery` integer DEFAULT false NOT NULL,
	`owns_media` integer DEFAULT false NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON UPDATE no action ON DELETE cascade
);
