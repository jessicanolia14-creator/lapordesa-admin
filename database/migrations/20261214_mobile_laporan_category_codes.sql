-- Kode kategori dipakai FE saat mengirim `jenis_laporan`.
-- Kategori Jalan Rusak mempertahankan kode yang sudah dipakai FE saat ini.
INSERT INTO `kategori_laporan` (`nama_kategori`, `deskripsi`)
SELECT 'Jalan Rusak', 'Kerusakan jalan yang dilaporkan melalui aplikasi mobile.'
WHERE NOT EXISTS (
  SELECT 1 FROM `kategori_laporan` WHERE LOWER(`nama_kategori`) = 'jalan rusak'
);

ALTER TABLE `kategori_laporan`
  ADD COLUMN IF NOT EXISTS `kode` varchar(100) DEFAULT NULL AFTER `id`;

-- Kategori yang sudah ada mendapat kode stabil berdasarkan ID database-nya.
UPDATE `kategori_laporan`
SET `kode` = CASE
  WHEN LOWER(TRIM(`nama_kategori`)) = 'jalan rusak' THEN 'jalan_rusak'
  ELSE CONCAT('kategori_', `id`)
END
WHERE `kode` IS NULL OR TRIM(`kode`) = '';

ALTER TABLE `kategori_laporan`
  ADD UNIQUE KEY `uq_kategori_laporan_kode` (`kode`);
