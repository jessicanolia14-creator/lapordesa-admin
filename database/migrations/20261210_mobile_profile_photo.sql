-- Tambahkan kolom foto profil untuk instalasi database yang sudah ada.
ALTER TABLE `users`
  ADD COLUMN IF NOT EXISTS `foto_profil` text DEFAULT NULL AFTER `alamat`,
  ADD COLUMN IF NOT EXISTS `foto_profil_public_id` varchar(255) DEFAULT NULL AFTER `foto_profil`;