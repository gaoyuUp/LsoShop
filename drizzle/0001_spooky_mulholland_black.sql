CREATE TABLE `codex_resets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`external_id` varchar(64) NOT NULL DEFAULT '',
	`type` varchar(16) NOT NULL DEFAULT 'regular',
	`text` text,
	`url` varchar(500) NOT NULL DEFAULT '',
	`announced_at` datetime(3) NOT NULL,
	`observed` boolean NOT NULL DEFAULT false,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `codex_resets_id` PRIMARY KEY(`id`),
	CONSTRAINT `uk_codex_resets_external` UNIQUE(`external_id`)
);
--> statement-breakpoint
CREATE TABLE `radar_authors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`handle` varchar(64) NOT NULL,
	`name` varchar(80) NOT NULL,
	`role_zh` varchar(120) NOT NULL DEFAULT '',
	`role_en` varchar(120) NOT NULL DEFAULT '',
	`company` varchar(80) NOT NULL DEFAULT '',
	`avatar` varchar(300) NOT NULL DEFAULT '',
	`category_id` int NOT NULL,
	`sort` int NOT NULL DEFAULT 0,
	`enabled` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `radar_authors_id` PRIMARY KEY(`id`),
	CONSTRAINT `uk_radar_authors_handle` UNIQUE(`handle`)
);
--> statement-breakpoint
CREATE TABLE `radar_categories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(32) NOT NULL,
	`name` varchar(40) NOT NULL,
	`color` varchar(16) NOT NULL DEFAULT '#52525b',
	`sort` int NOT NULL DEFAULT 0,
	`enabled` boolean NOT NULL DEFAULT true,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `radar_categories_id` PRIMARY KEY(`id`),
	CONSTRAINT `uk_radar_categories_slug` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `radar_posts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`external_id` varchar(64) NOT NULL DEFAULT '',
	`author_id` int NOT NULL,
	`category_id` int NOT NULL,
	`post_category` varchar(24) NOT NULL DEFAULT 'update',
	`title` varchar(300) NOT NULL,
	`lead` varchar(500) NOT NULL DEFAULT '',
	`body` text,
	`original_text` text,
	`tags` json,
	`media_url` varchar(300) NOT NULL DEFAULT '',
	`media_kind` varchar(16) NOT NULL DEFAULT '',
	`media_width` int NOT NULL DEFAULT 0,
	`media_height` int NOT NULL DEFAULT 0,
	`original_url` varchar(500) NOT NULL DEFAULT '',
	`published_at` datetime(3) NOT NULL,
	`status` varchar(16) NOT NULL DEFAULT 'published',
	`featured` boolean NOT NULL DEFAULT false,
	`views` int NOT NULL DEFAULT 0,
	`sort` int NOT NULL DEFAULT 0,
	`created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	`updated_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
	CONSTRAINT `radar_posts_id` PRIMARY KEY(`id`),
	CONSTRAINT `uk_radar_posts_external` UNIQUE(`external_id`)
);
--> statement-breakpoint
CREATE INDEX `idx_codex_resets_time` ON `codex_resets` (`announced_at`);--> statement-breakpoint
CREATE INDEX `idx_radar_authors_category` ON `radar_authors` (`category_id`);--> statement-breakpoint
CREATE INDEX `idx_radar_posts_published` ON `radar_posts` (`published_at`);--> statement-breakpoint
CREATE INDEX `idx_radar_posts_category` ON `radar_posts` (`category_id`,`status`);