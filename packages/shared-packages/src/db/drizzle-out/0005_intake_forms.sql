-- Migration 0005: Intake forms table for persistent draft storage and signatures

CREATE TABLE `intake_forms` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text REFERENCES `patients`(`id`),
  `draft_data` text,
  `signature_data` text,
  `signature_date` integer,
  `status` text NOT NULL DEFAULT 'draft',
  `created_by_user_id` text REFERENCES `user`(`id`),
  `created_at` integer DEFAULT (unixepoch()) NOT NULL,
  `updated_at` integer DEFAULT (unixepoch()) NOT NULL
);
