PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_intake_forms` (
	`id` text PRIMARY KEY NOT NULL,
	`patient_id` text,
	`draft_data` text,
	`signature_data` text,
	`signature_date` integer,
	`status` text DEFAULT 'incomplete' NOT NULL,
	`created_by_user_id` text,
	`assigned_to_user_id` text,
	`last_notified_at` integer,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`patient_id`) REFERENCES `patients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`assigned_to_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_intake_forms`("id", "patient_id", "draft_data", "signature_data", "signature_date", "status", "created_by_user_id", "assigned_to_user_id", "last_notified_at", "created_at", "updated_at") SELECT "id", "patient_id", "draft_data", "signature_data", "signature_date", "status", "created_by_user_id", "assigned_to_user_id", "last_notified_at", "created_at", "updated_at" FROM `intake_forms`;--> statement-breakpoint
DROP TABLE `intake_forms`;--> statement-breakpoint
ALTER TABLE `__new_intake_forms` RENAME TO `intake_forms`;--> statement-breakpoint
PRAGMA foreign_keys=ON;