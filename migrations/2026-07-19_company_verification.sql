-- Company verification: manual admin review queue (no paid KYB provider).
-- Run this once in the Supabase SQL editor, then this file can be deleted.

alter table companies
  add column if not exists verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected')),
  add column if not exists registration_number text,
  add column if not exists verified_at timestamptz,
  add column if not exists verified_by uuid references users(id);

-- Backfill: any company already flagged is_verified should carry a matching status.
update companies set verification_status = 'verified' where is_verified = true;
