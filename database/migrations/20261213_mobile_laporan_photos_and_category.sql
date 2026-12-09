-- Simpan kode kategori jalan rusak pada kategori yang dapat dipakai laporan mobile.
INSERT INTO `kategori_laporan` (`nama_kategori`, `deskripsi`)
SELECT 'Jalan Rusak', 'Kerusakan jalan yang dilaporkan melalui aplikasi mobile.'
WHERE NOT EXISTS (
  SELECT 1 FROM `kategori_laporan` WHERE LOWER(`nama_kategori`) = 'jalan rusak'
);

-- Kolom laporan.foto tetap menyimpan foto utama untuk kompatibilitas dashboard.
CREATE TABLE IF NOT EXISTS `laporan_foto` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `laporan_id` int(11) NOT NULL,
  `url_foto` varchar(500) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_laporan_foto_laporan_id` (`laporan_id`),
  CONSTRAINT `laporan_foto_ibfk_1` FOREIGN KEY (`laporan_id`) REFERENCES `laporan` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
