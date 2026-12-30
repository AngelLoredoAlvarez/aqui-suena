ALTER TABLE `business_drafts` ADD `plan_id` text;--> statement-breakpoint
ALTER TABLE `business_drafts` ADD `billing_period` text DEFAULT 'annual' NOT NULL;