CREATE TABLE `form_submission` (
	`id` text PRIMARY KEY NOT NULL,
	`form_id` text NOT NULL,
	`full_name` text,
	`email` text,
	`phone` text,
	`street_address` text,
	`city` text,
	`postal_code` text,
	`date_of_birth` text,
	`emergency_contact` text,
	`signature_data` text,
	`signature_date` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `form_submission_form_id_unique` ON `form_submission` (`form_id`);
