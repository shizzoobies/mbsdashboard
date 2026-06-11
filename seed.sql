-- MBS Hub: starter cards.
-- Most URLs are placeholders ('#') and get real values later through /admin.
-- The pharmacy pricing reference and the public site carry live URLs now.
-- Apply locally:  wrangler d1 execute mbsdashboard --local  --file=./seed.sql
-- Apply remote:   wrangler d1 execute mbsdashboard --remote --file=./seed.sql

INSERT INTO links (title, description, url, image_url, category, sort_order, is_active, created_at, updated_at) VALUES
('Practice Better', 'EHR, scheduling, and patient charts.', '#', NULL, 'Clinical', 1, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now')),
('Lab Portal', 'Order labs and review results.', '#', NULL, 'Clinical', 2, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now')),
('Pharmacy Pricing Tool', 'Compare compounding prices across Rush, SandsRx, Olympia, and Promise.', 'https://tools.mbsdoc.com/pricing?k=fuXljaTRktaWN3aqPZToCTl914DtjFYD', NULL, 'Pharmacy', 1, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now')),
('Fullscript', 'Prescribe and manage supplement protocols.', '#', NULL, 'Pharmacy', 2, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now')),
('Google Workspace', 'Clinic Gmail and calendar.', '#', NULL, 'Comms', 1, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now')),
('Twilio Phone Screening', 'Call logs and the phone screening dashboard.', '#', NULL, 'Comms', 2, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now')),
('Google Drive', 'Clinic documents and shared files.', '#', NULL, 'Admin', 1, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now')),
('mbsdoc.com', 'The public MBS Medical website.', 'https://mbsdoc.com', NULL, 'Admin', 2, 1, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now'));
