CREATE TABLE `support_product_group_terms` (
	`group_name` text NOT NULL,
	`term` text NOT NULL,
	`kind` text NOT NULL,
	PRIMARY KEY(`group_name`, `kind`, `term`),
	FOREIGN KEY (`group_name`) REFERENCES `support_product_groups`(`name`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `support_product_group_terms_group_idx` ON `support_product_group_terms` (`group_name`);--> statement-breakpoint
CREATE TABLE `support_product_groups` (
	`name` text PRIMARY KEY NOT NULL,
	`label_es` text NOT NULL,
	`label_en` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `support_vocabulary_terms` (
	`business_id` text NOT NULL,
	`term` text NOT NULL,
	`phonetic` text NOT NULL,
	`phonetic_prefix` text NOT NULL,
	`phonetic_tail` text NOT NULL,
	PRIMARY KEY(`business_id`, `term`),
	FOREIGN KEY (`business_id`) REFERENCES `businesses`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `support_vocabulary_terms_term_idx` ON `support_vocabulary_terms` (`term`);--> statement-breakpoint
CREATE INDEX `support_vocabulary_terms_phonetic_idx` ON `support_vocabulary_terms` (`phonetic`);--> statement-breakpoint
CREATE INDEX `support_vocabulary_terms_phonetic_prefix_idx` ON `support_vocabulary_terms` (`phonetic_prefix`);--> statement-breakpoint
CREATE INDEX `support_vocabulary_terms_phonetic_tail_idx` ON `support_vocabulary_terms` (`phonetic_tail`);--> statement-breakpoint
INSERT INTO `support_product_groups` (`name`, `label_es`, `label_en`) VALUES ('dessert', 'postres', 'desserts');--> statement-breakpoint
INSERT INTO `support_product_group_terms` (`group_name`, `term`, `kind`) VALUES
	('dessert', 'postre', 'keyword'),
	('dessert', 'postres', 'keyword'),
	('dessert', 'dessert', 'keyword'),
	('dessert', 'desserts', 'keyword'),
	('dessert', 'postre', 'alternative'),
	('dessert', 'pastel', 'alternative'),
	('dessert', 'tarta', 'alternative'),
	('dessert', 'flan', 'alternative'),
	('dessert', 'chocoflan', 'alternative'),
	('dessert', 'carlota', 'alternative'),
	('dessert', 'pay', 'alternative'),
	('dessert', 'galleta', 'alternative'),
	('dessert', 'concha', 'alternative'),
	('dessert', 'helado', 'alternative'),
	('dessert', 'reposteria', 'alternative'),
	('dessert', 'dessert', 'alternative');