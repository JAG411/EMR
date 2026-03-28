CREATE TABLE `intake_forms` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text,
	`draft_data` text,
	`signature_data` text,
	`signature_date` integer,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_by_user_id` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
