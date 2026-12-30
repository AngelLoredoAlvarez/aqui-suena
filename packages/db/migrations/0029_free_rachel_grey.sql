ALTER TABLE `business_drafts` ADD `phone_country` text DEFAULT 'MX' NOT NULL;--> statement-breakpoint
ALTER TABLE `business_drafts` ADD `whatsapp_country` text DEFAULT 'MX' NOT NULL;--> statement-breakpoint
ALTER TABLE `business_drafts` ADD `weekly_hours` text;--> statement-breakpoint
ALTER TABLE `business_drafts` ADD `special_hours` text;--> statement-breakpoint
ALTER TABLE `business_drafts` ADD `delivery_pricing` text DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE `business_drafts` ADD `delivery_conditions` text;--> statement-breakpoint
ALTER TABLE `business_drafts` ADD `delivery_condition_other` text;