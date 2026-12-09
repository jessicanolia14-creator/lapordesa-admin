-- Tambahkan koordinat lokasi untuk laporan yang sudah tersimpan.
ALTER TABLE `laporan`
  ADD COLUMN IF NOT EXISTS `latitude` decimal(10,7) DEFAULT NULL AFTER `alamat_lokasi`,
  ADD COLUMN IF NOT EXISTS `longitude` decimal(11,7) DEFAULT NULL AFTER `latitude`;