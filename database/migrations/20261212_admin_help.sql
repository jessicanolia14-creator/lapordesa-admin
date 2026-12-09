CREATE TABLE IF NOT EXISTS `bantuan_faq` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pertanyaan` varchar(255) NOT NULL,
  `jawaban` text NOT NULL,
  `urutan` int(11) NOT NULL DEFAULT 0,
  `aktif` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_bantuan_faq_aktif_urutan` (`aktif`, `urutan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bantuan_kontak` (
  `id` tinyint(3) unsigned NOT NULL,
  `whatsapp_url` varchar(500) DEFAULT NULL,
  `telepon` varchar(50) DEFAULT NULL,
  `email` varchar(254) DEFAULT NULL,
  `jam_operasional` varchar(200) DEFAULT NULL,
  `dikonfigurasi` tinyint(1) NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `bantuan_kontak`
  ADD COLUMN IF NOT EXISTS `dikonfigurasi` tinyint(1) NOT NULL DEFAULT 0;

INSERT IGNORE INTO `bantuan_kontak` (`id`) VALUES (1);

INSERT INTO `bantuan_faq` (`pertanyaan`, `jawaban`, `urutan`, `aktif`)
SELECT seed.`pertanyaan`, seed.`jawaban`, seed.`urutan`, 1
FROM (
  SELECT 'Bagaimana cara membuat laporan?' AS `pertanyaan`, 'Masuk ke aplikasi, buka menu Lapor, lengkapi informasi kejadian, sertakan foto, lalu kirim laporan.' AS `jawaban`, 1 AS `urutan`
  UNION ALL SELECT 'Bagaimana cara melihat status laporan?', 'Buka menu Riwayat untuk melihat status dan perkembangan laporan yang telah dikirim.', 2
  UNION ALL SELECT 'Apakah laporan bisa dilengkapi foto?', 'Ya. Foto membantu petugas memahami kondisi yang dilaporkan. Pastikan foto sesuai dengan laporan.', 3
  UNION ALL SELECT 'Bagaimana cara menghubungi petugas?', 'Gunakan saluran kontak yang tersedia di halaman Bantuan aplikasi.', 4
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM `bantuan_faq` LIMIT 1);
