ALTER TABLE `affiliates` ADD `featured_products` varchar(64) DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `affiliates` ADD `featured_enabled` boolean DEFAULT true NOT NULL;