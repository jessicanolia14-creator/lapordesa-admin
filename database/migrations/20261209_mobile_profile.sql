-- Jalankan sekali pada database LaporDesa yang sudah ada sebelum memakai API mobile.
-- Schema.sql memuat struktur yang sama untuk instalasi baru.
ALTER TABLE `users`
  MODIFY COLUMN `email` varchar(100) DEFAULT NULL;

ALTER TABLE `warga`
  ADD COLUMN IF NOT EXISTS `rt` varchar(10) DEFAULT NULL AFTER `no_telepon`,
  ADD COLUMN IF NOT EXISTS `rw` varchar(10) DEFAULT NULL AFTER `rt`;