-- Tambahkan kategori yang ditampilkan aplikasi mobile bila belum ada.
INSERT INTO `kategori_laporan` (`nama_kategori`, `deskripsi`)
SELECT 'Lampu Jalan', 'Kerusakan atau gangguan lampu jalan.'
WHERE NOT EXISTS (SELECT 1 FROM `kategori_laporan` WHERE LOWER(TRIM(`nama_kategori`)) = 'lampu jalan');

INSERT INTO `kategori_laporan` (`nama_kategori`, `deskripsi`)
SELECT 'Sampah / Kebersihan', 'Masalah sampah dan kebersihan lingkungan.'
WHERE NOT EXISTS (SELECT 1 FROM `kategori_laporan` WHERE LOWER(TRIM(`nama_kategori`)) = 'sampah / kebersihan');

INSERT INTO `kategori_laporan` (`nama_kategori`, `deskripsi`)
SELECT 'Fasilitas Umum', 'Kerusakan atau masalah fasilitas umum.'
WHERE NOT EXISTS (SELECT 1 FROM `kategori_laporan` WHERE LOWER(TRIM(`nama_kategori`)) = 'fasilitas umum');

INSERT INTO `kategori_laporan` (`nama_kategori`, `deskripsi`)
SELECT 'Bantuan Warga', 'Permohonan bantuan untuk warga.'
WHERE NOT EXISTS (SELECT 1 FROM `kategori_laporan` WHERE LOWER(TRIM(`nama_kategori`)) = 'bantuan warga');

-- Samakan kode yang dikirim FE dengan kode kategori di API.
UPDATE `kategori_laporan`
SET `kode` = CASE LOWER(TRIM(`nama_kategori`))
  WHEN 'jalan rusak' THEN 'jalan_rusak'
  WHEN 'lampu jalan' THEN 'lampu_jalan'
  WHEN 'sampah / kebersihan' THEN 'sampah_kebersihan'
  WHEN 'fasilitas umum' THEN 'fasilitas_umum'
  WHEN 'bantuan warga' THEN 'bantuan_warga'
  ELSE `kode`
END
WHERE LOWER(TRIM(`nama_kategori`)) IN (
  'jalan rusak', 'lampu jalan', 'sampah / kebersihan', 'fasilitas umum', 'bantuan warga'
);
