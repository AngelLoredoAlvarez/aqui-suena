CREATE INDEX `businesses_created_at_idx` ON `businesses` (`created_at`);--> statement-breakpoint
CREATE INDEX `businesses_retained_until_idx` ON `businesses` (`retained_until`);--> statement-breakpoint
CREATE INDEX `cfdi_invoices_account_id_idx` ON `cfdi_invoices` (`account_id`);--> statement-breakpoint
CREATE INDEX `hours_business_id_idx` ON `hours` (`business_id`);--> statement-breakpoint
CREATE INDEX `media_owner_id_idx` ON `media` (`owner_id`);--> statement-breakpoint
CREATE INDEX `media_business_id_idx` ON `media` (`business_id`);--> statement-breakpoint
CREATE INDEX `photos_business_id_idx` ON `photos` (`business_id`);--> statement-breakpoint
CREATE INDEX `products_business_id_idx` ON `products` (`business_id`);--> statement-breakpoint
CREATE INDEX `services_business_id_idx` ON `services` (`business_id`);--> statement-breakpoint
CREATE INDEX `work_entries_business_id_idx` ON `work_entries` (`business_id`);