import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { initSchema, pool, query } from './db';
import type {
  AdminUser,
  AuthorProfile,
  Category,
  Collection,
  ProfileSection,
} from '../src/types';
import { hashPassword, normalizeIdentifier } from './auth-lib';

export interface StoredAdmin extends AdminUser {
  password_hash: string;
}

export interface LibraryStore {
  admins: StoredAdmin[];
  categories: Category[];
  collections: Collection[];
  author_profile: AuthorProfile;
}

const AUTHOR_PROFILE_SEED = path.resolve(process.cwd(), 'server', 'data', 'author-profile.json');
const UPLOADS_KOLEKSI_DIR = path.resolve(process.cwd(), 'public', 'uploads', 'koleksi');

function ensureSamplePdf(filename: string, title: string, subtitle: string, lines: string[]): string {
  fs.mkdirSync(UPLOADS_KOLEKSI_DIR, { recursive: true });
  const target = path.join(UPLOADS_KOLEKSI_DIR, filename);
  if (fs.existsSync(target)) return filename;

  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const textOps = [
    'BT',
    '/F1 18 Tf',
    '56 760 Td',
    `(${esc(title)}) Tj`,
    '/F1 11 Tf',
    '0 -24 Td',
    `(${esc(subtitle)}) Tj`,
    '0 -28 Td',
    '/F1 10 Tf',
    ...lines.flatMap((line) => [`(${esc(line)}) Tj`, '0 -16 Td']),
    'ET',
  ].join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(textOps, 'utf8')} >> stream\n${textOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${obj}\n`;
  }
  const xrefPos = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  fs.writeFileSync(target, pdf, 'utf8');
  return filename;
}

function loadDefaultProfileSections(): ProfileSection[] {
  try {
    const raw = fs.readFileSync(AUTHOR_PROFILE_SEED, 'utf8');
    return JSON.parse(raw) as ProfileSection[];
  } catch {
    return [];
  }
}

function createInitialStore(): LibraryStore {
  const now = '2026-06-15T08:00:00.000Z';

  const catTausiyah: Category = {
    id: 'cat-1000-0001',
    nama: 'Tausiyah',
    slug: 'tausiyah',
    created_at: now,
  };
  const catPendidikan: Category = {
    id: 'cat-1000-0002',
    nama: 'Pendidikan Islam',
    slug: 'pendidikan-islam',
    created_at: now,
  };
  const catModerasi: Category = {
    id: 'cat-1000-0003',
    nama: 'Moderasi Beragama',
    slug: 'moderasi-beragama',
    created_at: now,
  };
  const catHaji: Category = {
    id: 'cat-1000-0004',
    nama: 'Haji dan Umrah',
    slug: 'haji-dan-umrah',
    created_at: now,
  };
  const catUmum: Category = {
    id: 'cat-1000-0005',
    nama: 'Umum',
    slug: 'umum',
    created_at: now,
  };

  const pdfInovasi = ensureSamplePdf(
    'inovasi-manajemen-pendidikan-islam.pdf',
    'Inovasi Manajemen Pendidikan Islam',
    'Dr. H. Muhammad Fakih Khusni, S.Ag., M.S.I., M.M.',
    [
      'Ringkasan Eksekutif & Kerangka Tata Kelola Lembaga Pendidikan Islam',
      '1. Penguatan kepemimpinan transformasional di madrasah dan pesantren.',
      '2. Integrasi kurikulum keilmuan klasik dengan manajemen mutu kontemporer.',
      '3. Pemberdayaan tenaga pendidik berbasis akhlakul karimah dan akuntabilitas.',
      '4. Pengembangan ekosistem literasi santri menuju generasi berdaya saing.',
    ],
  );

  const pdfManasik = ensureSamplePdf(
    'menuju-kabah-menggapai-berkah.pdf',
    "Menuju Ka'bah Menggapai Berkah",
    'Dr. H. Muhammad Fakih Khusni, S.Ag., M.S.I., M.M.',
    [
      'Panduan Reflektif Manasik Haji dan Umrah',
      '1. Meluruskan niat dan kesiapan ruhani sebelum keberangkatan ke Tanah Suci.',
      '2. Memahami makna simbolik ihram, thawaf, sa-i, dan wuquf di Arafah.',
      '3. Menjaga kemabruran haji dalam kehidupan bermasyarakat sepulang dari Makkah.',
    ],
  );

  const pdfKepuasanKua = ensureSamplePdf(
    'kajian-pelayanan-pencatatan-nikah-kua.pdf',
    'Mengukur Kepuasan Masyarakat: Kajian Pelayanan KUA',
    'Dr. H. Muhammad Fakih Khusni, S.Ag., M.S.I., M.M.',
    [
      'Studi Empiris Kualitas Pelayanan Publik Keagamaan di Kecamatan',
      '1. Dimensi ketepatan waktu, transparansi biaya, dan keramahan aparatur.',
      '2. Peran penghulu fungsional dalam edukasi ketahanan keluarga sakinah.',
      '3. Rekomendasi peningkatan layanan berbasis digital dan responsivitas warga.',
    ],
  );

  const collections: Collection[] = [
    {
      id: 'col-2026-0000-a3f9',
      judul: 'Genggam Semangat Moderasi Beragama: Meneguhkan Nilai Rahmatan Lil Alamin',
      slug: 'genggam-semangat-moderasi-beragama',
      deskripsi:
        'Kajian mendalam mengenai prinsip tawasuth, tasamuh, dan keseimbangan dalam merawat kerukunan umat beragama di ruang publik Indonesia.',
      jenis: 'artikel',
      isi_artikel: `## Merawat Ruang Bersama dengan Hikmah

Moderasi beragama bukanlah upaya memoderasi ajaran agama itu sendiri, melainkan cara pandang, sikap, dan praktik beragama dalam kehidupan bersama dengan mengejawantahkan esensi ajaran agama yang melindungi martabat kemanusiaan dan membangun kemaslahatan umum.

Di tengah arus informasi yang serba cepat, masyarakat acap kali dihadapkan pada bacaan keagamaan yang terpotong dari konteks sejarah dan tujuan syariat (maqashid al-syari'ah). Sikap beragama yang bijaksana menuntut ketenangan batin, keluasan literasi, serta keberanian untuk berdialog secara santun.

> Keberagamaan yang matang selalu melahirkan keteduhan: ia menjaga prinsip keyakinan dengan teguh sekaligus menghormati keragaman saudara sebangsa dengan lapang dada.

## Empat Pilar Praktis Moderasi

Pertama, komitmen kebangsaan yang memandang Pancasila dan Undang-Undang Dasar 1945 sebagai kesepakatan luhur yang sejalan dengan prinsip keislaman. Kedua, toleransi (tasamuh) yang memberi ruang penghormatan atas perbedaan keyakinan tanpa mengorbankan integritas iman pribadi.

Ketiga, sikap anti-kekerasan yang menolak segala bentuk pemaksaan kehendak, ujaran kebencian, maupun tindakan destruktif atas nama agama. Keempat, penerimaan terhadap tradisi lokal yang selaras dengan nilai kebaikan universal, sebagaimana diwariskan oleh para ulama Nusantara dalam membimbing masyarakat Wonosobo dan Jawa pada umumnya.

## Peran Lembaga Pendidikan dan Majelis Taklim

Pesantren, madrasah, dan majelis taklim memiliki posisi strategis sebagai laboratorium moderasi. Melalui tradisi sanad keilmuan yang bersambung, para santri dan jamaah diajak menimbang perbedaan pendapat para imam mazhab dengan penuh adab, sehingga perbedaan fikih tidak berubah menjadi perpecahan sosial.`,
      file_path: null,
      file_name: null,
      cover_url: '/src/assets/images/cover_moderasi_beragama_1796054678476.jpg',
      category_id: catModerasi.id,
      category_nama: catModerasi.nama,
      category_slug: catModerasi.slug,
      tahun: 2026,
      featured: true,
      dilihat: 284,
      created_at: '2026-05-14T08:00:00.000Z',
      updated_at: '2026-05-14T08:00:00.000Z',
      categories: { nama: catModerasi.nama, slug: catModerasi.slug },
    },
    {
      id: 'col-2026-0000-b7c2',
      judul: 'Inovasi Manajemen Pendidikan Islam & Transformasi Pesantren',
      slug: 'inovasi-manajemen-pendidikan-islam',
      deskripsi:
        'Monograf tata kelola kelembagaan madrasah dan pesantren dalam memadukan keteladanan ruhani, akuntabilitas modern, dan mutu pembelajaran.',
      jenis: 'pdf',
      isi_artikel: `## Tantangan Tata Kelola Lembaga Pendidikan Islam

Lembaga pendidikan Islam—baik madrasah maupun pondok pesantren—memikul amanah ganda: menjaga otentisitas tradisi keilmuan Islam (turats) sekaligus menjawab tuntutan tata kelola organisasi yang profesional, transparan, dan adaptif terhadap perkembangan zaman.

Inovasi manajemen pendidikan Islam berangkat dari kesadaran bahwa kualitas sebuah lembaga sangat ditentukan oleh sinergi antara kepemimpinan kiai atau kepala madrasah, budaya mutu pendidik, serta partisipasi wali santri dan masyarakat sekitar.

> Manajemen yang baik bukanlah sekadar tumpukan berkas administratif, melainkan ikhtiar kolektif menertibkan langkah agar nilai ilmu dan akhlak mengalir jernih kepada setiap peserta didik.

## Kerangka Strategis Lima Dimensi

Pertama, perencanaan berbasis data dan kebutuhan nyata peserta didik. Kedua, pengelolaan sumber daya pendidik melalui pembinaan berkelanjutan, bukan sekadar evaluasi rutin. Ketiga, penguatan ekosistem literasi dan tradisi riset sederhana di tingkat siswa serta mahasiswa pascasarjana.

Naskah lengkap dalam format PDF di bawah ini memuat instrumen pemetaan mutu madrasah serta studi kasus implementasi di wilayah Wonosobo dan Jawa Tengah.`,
      file_path: pdfInovasi,
      file_name: 'Inovasi-Manajemen-Pendidikan-Islam.pdf',
      cover_url: '/src/assets/images/cover_manajemen_pesantren_1796054679714.jpg',
      category_id: catPendidikan.id,
      category_nama: catPendidikan.nama,
      category_slug: catPendidikan.slug,
      tahun: 2026,
      featured: true,
      dilihat: 342,
      created_at: '2026-04-22T09:30:00.000Z',
      updated_at: '2026-04-22T09:30:00.000Z',
      categories: { nama: catPendidikan.nama, slug: catPendidikan.slug },
    },
    {
      id: 'col-2025-0000-c4e1',
      judul: 'Sejenak Temukan Inspirasi Tematik Ayat Al-Qur’an: Tausiyah Shubuh',
      slug: 'sejenak-temukan-inspirasi-tematik-ayat-al-quran',
      deskripsi:
        'Himpunan renungan subuh yang menautkan makna tematik ayat-ayat Al-Qur’an dengan etos kerja, ketenangan hati, dan tanggung jawab sosial sehari-hari.',
      jenis: 'artikel',
      isi_artikel: `## Cahaya Fajar dan Kejernihan Hati

Waktu subuh selalu menjadi ruang paling hening untuk menata ulang arah hidup sebelum kesibukan harian mengambil alih. Tradisi pengajian subuh di Masjid Agung Jami’ Wonosobo mengajarkan bahwa membaca ayat Al-Qur’an secara tematik membantu jamaah merasakan kedekatan firman Ilahi dengan realitas kerja, keluarga, dan pengabdian sosial.

Setiap ayat yang direnungkan bukanlah teks yang terpisah dari kehidupan modern. Ketika Al-Qur’an berbicara tentang amanah, kesabaran, dan syukur, ia sedang menyapa seorang pegawai pelayanan publik, seorang guru madrasah, seorang pedagang pasar, dan para orang tua yang mendidik anak-anaknya.

> Ketenangan jiwa tidak lahir dari ketiadaan ujian, melainkan dari keyakinan bahwa setiap langkah yang dilandasi niat tulus dan ikhtiar terbaik selalu berada dalam pengawasan kasih sayang Allah.

## Tiga Renungan Utama: Amanah, Syukur, dan Istiqamah

Pertama, memaknai pekerjaan sebagai ladang ibadah menuntut kejujuran bahkan ketika tidak ada pengawas manusia. Kedua, syukur bukan hanya ucapan lisan ketika menerima kelapangan, tetapi kesediaan memanfaatkan nikmat ilmu dan waktu untuk meringankan beban sesama.

Ketiga, istiqamah dalam kebaikan kecil jauh lebih lestari daripada semangat sesaat yang mudah padam. Membaca satu halaman kitab, menjaga tutur kata di ruang digital, dan menyapa tetangga dengan hangat adalah wujud nyata performa spiritual seorang mukmin.`,
      file_path: null,
      file_name: null,
      cover_url: '/src/assets/images/cover_tausiyah_tematik_1796054679980.jpg',
      category_id: catTausiyah.id,
      category_nama: catTausiyah.nama,
      category_slug: catTausiyah.slug,
      tahun: 2025,
      featured: true,
      dilihat: 418,
      created_at: '2025-11-18T05:30:00.000Z',
      updated_at: '2025-11-18T05:30:00.000Z',
      categories: { nama: catTausiyah.nama, slug: catTausiyah.slug },
    },
    {
      id: 'col-2025-0000-d8a2',
      judul: 'Sejarah Perkembangan Islam di Wonosobo: Historiografi Ulama dan Pesantren',
      slug: 'sejarah-perkembangan-islam-di-wonosobo',
      deskripsi:
        'Penelusuran historiografis jaringan ulama, surau, dan pesantren awal di dataran tinggi Wonosobo dalam membentuk karakter keislaman masyarakat pegunungan.',
      jenis: 'artikel',
      isi_artikel: `## Geografi Pegunungan dan Jaringan Keilmuan Ulama

Dataran tinggi Wonosobo memiliki lanskap sejarah keislaman yang unik. Jauh dari hiruk-pikuk pelabuhan pesisir utara Jawa, dakwah Islam di kawasan lembah Serayu dan lereng Dieng-Sindoro-Sumbing tumbuh melalui ketekunan para kiai, pendirian surau-surau kecil, dan tradisi pengajaran kitab kuning yang bersahaja.

Penulisan historiografi lokal menjadi penting agar generasi muda tidak kehilangan jejak keteladanan para perintis. Para ulama Wonosobo terdahulu tidak hanya mengajarkan fikih dan akhlak, tetapi juga memandu warga dalam tata kelola pertanian, etika bertetangga, dan perjuangan mempertahankan kemerdekaan.

> Menulis sejarah ulama lokal bukan sekadar mengenang masa lalu, melainkan menyalakan kembali pelita kebijaksanaan yang telah menjaga harmoni masyarakat selama berabad-abad.

## Transformasi Surau Menjadi Pesantren Modern

Dari bilik-bilik bambu yang sederhana, pesantren di Wonosobo berkembang menjadi pusat pendidikan formal dan nonformal yang melahirkan banyak tokoh masyarakat. Hubungan kekeluargaan dan sanad keilmuan antara ulama Wonosobo, Temanggung, Magelang, hingga Yogyakarta memperlihatkan betapa dinamisnya mobilitas santri sejak abad ke-19.

Dokumentasi naskah, prasasti makam, dan tuturan lisan para sesepuh menjadi sumber primer yang berharga untuk terus dirawat dalam perpustakaan daerah maupun arsip digital.`,
      file_path: null,
      file_name: null,
      cover_url: '/src/assets/images/cover_historiografi_nusantara_1796054680738.jpg',
      category_id: catUmum.id,
      category_nama: catUmum.nama,
      category_slug: catUmum.slug,
      tahun: 2025,
      featured: true,
      dilihat: 265,
      created_at: '2025-09-04T10:00:00.000Z',
      updated_at: '2025-09-04T10:00:00.000Z',
      categories: { nama: catUmum.nama, slug: catUmum.slug },
    },
    {
      id: 'col-2025-0000-e5f4',
      judul: "Menuju Ka'bah Menggapai Berkah: Refleksi Manasik Haji dan Umrah",
      slug: 'menuju-kabah-menggapai-berkah',
      deskripsi:
        'Materi bimbingan manasik haji dan umrah yang memadukan tuntunan fikih praktis dengan penghayatan makna spiritual di setiap rukun ibadah.',
      jenis: 'pdf',
      isi_artikel: `## Mempersiapkan Bekal Lahir dan Batin ke Tanah Suci

Ibadah haji dan umrah adalah perjalanan fisik sekaligus perjalanan pulang menuju kerendahan hati di hadapan Sang Pencipta. Calon jamaah sering kali memusatkan perhatian hanya pada hafalan doa dan teknis perjalanan, padahal inti dari manasik adalah menumbuhkan keikhlasan, kesabaran menghadapi keramaian, serta kepedulian terhadap sesama jamaah.

> Dua helai kain ihram yang seragam menanggalkan seluruh sekat status sosial, mengingatkan manusia bahwa kemuliaan di sisi Allah semata-mata diukur oleh ketakwaan dan kebersihan hati.

## Makna Reflektif Thawaf, Sa’i, dan Wuquf

Thawaf tujuh putaran mengelilingi Ka'bah melambangkan gerak kehidupan yang selalu berpusat pada ketauhidan. Sa'i antara Shafa dan Marwah merekam keteguhan ikhtiar Ibunda Hajar yang tidak pernah putus asa mencari pertolongan Allah. Adapun wuquf di Arafah menjadi momen muhasabah agung untuk memohon ampunan dan menata tekad baru sepulang ke tanah air.`,
      file_path: pdfManasik,
      file_name: 'Menuju-Kabah-Menggapai-Berkah.pdf',
      cover_url: null,
      category_id: catHaji.id,
      category_nama: catHaji.nama,
      category_slug: catHaji.slug,
      tahun: 2025,
      featured: false,
      dilihat: 198,
      created_at: '2025-06-12T07:45:00.000Z',
      updated_at: '2025-06-12T07:45:00.000Z',
      categories: { nama: catHaji.nama, slug: catHaji.slug },
    },
    {
      id: 'col-2025-0000-f1a9',
      judul: 'Cahaya Terang di Atas Pesantren: Transformasi Pendidikan Pesantren Indonesia',
      slug: 'cahaya-terang-di-atas-pesantren',
      deskripsi:
        'Telaah perkembangan ekosistem pondok pesantren pasca Undang-Undang Pesantren dalam memperkuat kemandirian ilmu, dakwah, dan pemberdayaan ekonomi umat.',
      jenis: 'artikel',
      isi_artikel: `## Tiga Fungsi Utama Pesantren dalam Undang-Undang

Pesantren telah berabad-abad menjadi penyangga peradaban bangsa Indonesia. Melalui fungsi pendidikan, dakwah, dan pemberdayaan masyarakat, pesantren membuktikan kemampuannya beradaptasi tanpa kehilangan ruh keikhlasan dan kesederhanaan.

## Membangun Lingkungan Belajar yang Aman dan Ramah Santri

Transformasi pesantren masa kini juga menuntut perhatian serius terhadap kenyamanan asrama, kesehatan santri, pencegahan perundungan, serta komunikasi yang terbuka antara pengasuh dan wali santri. Ketika pesantren menjadi ruang yang aman dan penuh kasih sayang, potensi intelektual dan spiritual santri akan tumbuh optimal.`,
      file_path: null,
      file_name: null,
      cover_url: null,
      category_id: catPendidikan.id,
      category_nama: catPendidikan.nama,
      category_slug: catPendidikan.slug,
      tahun: 2025,
      featured: false,
      dilihat: 173,
      created_at: '2025-03-20T11:15:00.000Z',
      updated_at: '2025-03-20T11:15:00.000Z',
      categories: { nama: catPendidikan.nama, slug: catPendidikan.slug },
    },
    {
      id: 'col-2024-0000-a9b3',
      judul: 'Mengukur Kepuasan Masyarakat: Kajian Pelayanan Pencatatan Nikah KUA',
      slug: 'mengukur-kepuasan-masyarakat-pelayanan-kua',
      deskripsi:
        'Kajian empiris mengenai mutu layanan publik, integritas aparatur, dan pendampingan keluarga sakinah pada Kantor Urusan Agama Kecamatan.',
      jenis: 'pdf',
      isi_artikel: `## Pelayanan Keagamaan sebagai Wajah Kehadiran Negara

Kantor Urusan Agama (KUA) merupakan unit pelayanan terdepan Kementerian Agama yang bersentuhan langsung dengan peristiwa paling penting dalam siklus kehidupan warga negara, terutama pencatatan nikah, bimbingan perkawinan, dan konsultasi keagamaan.

Kualitas pelayanan diukur tidak hanya dari kecepatan administrasi, tetapi juga dari kejelasan informasi, keramahan petugas, serta terbebasnya layanan dari pungutan yang tidak semestinya.`,
      file_path: pdfKepuasanKua,
      file_name: 'Kajian-Pelayanan-Pencatatan-Nikah-KUA.pdf',
      cover_url: null,
      category_id: catUmum.id,
      category_nama: catUmum.nama,
      category_slug: catUmum.slug,
      tahun: 2024,
      featured: false,
      dilihat: 146,
      created_at: '2024-11-08T08:00:00.000Z',
      updated_at: '2024-11-08T08:00:00.000Z',
      categories: { nama: catUmum.nama, slug: catUmum.slug },
    },
    {
      id: 'col-2024-0000-b2d7',
      judul: 'Fenomena Kawin Hamil dalam Konteks Fikih dan Sosial Keindonesiaan',
      slug: 'fenomena-kawin-hamil-dalam-konteks-keindonesiaan',
      deskripsi:
        'Analisis perbandingan mazhab fikih dan Kompilasi Hukum Islam (KHI) terhadap perlindungan hak anak, ketertiban pencatatan, dan pembinaan moral remaja.',
      jenis: 'dokumen',
      isi_artikel: `## Perspektif Perbandingan Mazhab dan Kompilasi Hukum Islam

Dalam khazanah fikih klasik maupun hukum positif di Indonesia (Pasal 53 Kompilasi Hukum Islam), persoalan pernikahan bagi perempuan yang hamil di luar nikah dibahas dengan sangat hati-hati demi menjaga kemaslahatan nasab, perlindungan psikologis ibu dan anak, serta pencegahan kemudaratan sosial yang lebih luas.

Pendekatan seorang penghulu dan pendidik bukan menghakimi secara kasar, melainkan memberi kepastian hukum yang sah sekaligus membina kesadaran taubat dan tanggung jawab rumah tangga di masa depan.`,
      file_path: null,
      file_name: null,
      cover_url: null,
      category_id: catUmum.id,
      category_nama: catUmum.nama,
      category_slug: catUmum.slug,
      tahun: 2024,
      featured: false,
      dilihat: 132,
      created_at: '2024-07-19T14:20:00.000Z',
      updated_at: '2024-07-19T14:20:00.000Z',
      categories: { nama: catUmum.nama, slug: catUmum.slug },
    },
    {
      id: 'col-2024-0000-c8e6',
      judul: 'Wisata Religi: Meningkatkan Spiritualitas dan Membentuk Karakter Jamaah',
      slug: 'wisata-religi-spiritualitas-dan-karakter',
      deskripsi:
        'Naskah pengajian dan materi presentasi tentang ziarah edukatif sebagai sarana tadabbur sejarah perjuangan ulama dan penumbuhan akhlak mulia.',
      jenis: 'ppt',
      isi_artikel: `## Ziarah Sebagai Ruang Tadabbur dan Pendidikan Karakter

Wisata religi atau ziarah ke makam para wali, ulama, dan situs sejarah Islam di Jawa bukan semata perjalanan rekreasi, melainkan perjalanan batin untuk mengingat hakikat kefanaan manusia dan meneladani pengorbanan generasi terdahulu.

## Etika dan Adab Perjalanan Ziarah

Rombongan majelis taklim diajak menjaga kebersihan tempat ibadah, menghormati warga sekitar situs ziarah, memelihara kekhusyukan doa, serta menumbuhkan solidaritas antarsesama musafir.`,
      file_path: null,
      file_name: null,
      cover_url: null,
      category_id: catTausiyah.id,
      category_nama: catTausiyah.nama,
      category_slug: catTausiyah.slug,
      tahun: 2024,
      featured: false,
      dilihat: 109,
      created_at: '2024-05-02T09:00:00.000Z',
      updated_at: '2024-05-02T09:00:00.000Z',
      categories: { nama: catTausiyah.nama, slug: catTausiyah.slug },
    },
  ];

  const author_profile: AuthorProfile = {
    id: 1,
    site_title: 'Dr. H. Muhammad Fakih Khusni',
    nama: 'Dr. H. Muhammad Fakih Khusni, S.Ag., M.S.I., M.M.',
    tagline: 'Perpustakaan digital: artikel, monograf, presentasi, dan karya tulis keislaman.',
    foto_url: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_09.34.03_e9a7eba0.jpeg',
    ringkasan:
      'Aparatur Sipil Negara Kementerian Agama di Wonosobo, Jawa Tengah, yang saat ini menjabat Kasi Penma Kankemenag Wonosobo. Beliau juga mengajar sebagai dosen Pascasarjana di UNSIQ Wonosobo, aktif berdakwah dan mengasuh pengajian, serta telah menulis 14 buku.',
    sections: loadDefaultProfileSections(),
    updated_at: now,
  };

  return {
    admins: [],
    categories: [catTausiyah, catPendidikan, catModerasi, catHaji, catUmum],
    collections,
    author_profile,
  };
}

let cachedStore: LibraryStore | null = null;

type AdminRow = { id: string; username: string; email: string; nama: string | null; password_hash: string; created_at: Date | string };
type CategoryRow = { id: string; nama: string; slug: string; created_at: Date | string };
type CollectionRow = {
  id: string; judul: string; slug: string; deskripsi: string | null; jenis: string;
  isi_artikel: string | null; file_path: string | null; file_name: string | null; cover_url: string | null;
  category_id: string | null; tahun: number; featured: number; dilihat: number;
  created_at: Date | string; updated_at: Date | string;
};
type ProfileRow = {
  id: number; site_title: string; nama: string; tagline: string | null; foto_url: string | null;
  ringkasan: string | null; sections: string | ProfileSection[]; updated_at: Date | string;
};

const iso = (value: Date | string): string => (value instanceof Date ? value.toISOString() : String(value));
const dbDate = (value: string): string => new Date(value).toISOString().slice(0, 19).replace('T', ' ');

export async function initStore(): Promise<void> {
  await initSchema();
  const [admins, categories, collections, profiles] = await Promise.all([
    query<AdminRow>('SELECT * FROM admins ORDER BY created_at'),
    query<CategoryRow>('SELECT * FROM categories ORDER BY nama'),
    query<CollectionRow>('SELECT * FROM collections ORDER BY created_at'),
    query<ProfileRow>('SELECT * FROM author_profile WHERE id = 1'),
  ]);

  if (!admins.length && !categories.length && !collections.length && !profiles.length) {
    cachedStore = createInitialStore();
    await saveStore(cachedStore);
    return;
  }

  cachedStore = {
    admins: admins.map((a) => ({
      id: a.id, username: a.username, email: a.email, nama: a.nama,
      password_hash: a.password_hash, created_at: iso(a.created_at),
    })),
    categories: categories.map((c) => ({
      id: c.id, nama: c.nama, slug: c.slug, created_at: iso(c.created_at),
    })),
    collections: collections.map((c) => ({
      id: c.id, judul: c.judul, slug: c.slug, deskripsi: c.deskripsi,
      jenis: c.jenis as Collection['jenis'], isi_artikel: c.isi_artikel,
      file_path: c.file_path, file_name: c.file_name, cover_url: c.cover_url,
      category_id: c.category_id, tahun: c.tahun, featured: Boolean(c.featured),
      dilihat: c.dilihat, created_at: iso(c.created_at), updated_at: iso(c.updated_at),
    })),
    author_profile: profiles.length
      ? {
          id: 1,
          site_title: profiles[0].site_title,
          nama: profiles[0].nama,
          tagline: profiles[0].tagline || '',
          foto_url: profiles[0].foto_url || '',
          ringkasan: profiles[0].ringkasan || '',
          sections: (typeof profiles[0].sections === 'string'
            ? JSON.parse(profiles[0].sections || '[]')
            : profiles[0].sections || []) as ProfileSection[],
          updated_at: iso(profiles[0].updated_at),
        }
      : createInitialStore().author_profile,
  };
}

export function getStore(): LibraryStore {
  if (!cachedStore) throw new Error('Store belum diinisialisasi. Panggil initStore() dulu.');
  return cachedStore;
}

export async function saveStore(store: LibraryStore): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM collections');
    await connection.execute('DELETE FROM categories');
    await connection.execute('DELETE FROM admins');
    await connection.execute('DELETE FROM author_profile');

    for (const a of store.admins) {
      await connection.execute(
        'INSERT INTO admins (id, username, email, nama, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [a.id, a.username, a.email, a.nama, a.password_hash, dbDate(a.created_at)],
      );
    }
    for (const c of store.categories) {
      await connection.execute(
        'INSERT INTO categories (id, nama, slug, created_at) VALUES (?, ?, ?, ?)',
        [c.id, c.nama, c.slug, dbDate(c.created_at)],
      );
    }
    for (const k of store.collections) {
      await connection.execute(
        `INSERT INTO collections (id, judul, slug, deskripsi, jenis, isi_artikel, file_path,
          file_name, cover_url, category_id, tahun, featured, dilihat, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          k.id, k.judul, k.slug, k.deskripsi, k.jenis, k.isi_artikel, k.file_path,
          k.file_name, k.cover_url, k.category_id, k.tahun, k.featured ? 1 : 0,
          k.dilihat, dbDate(k.created_at), dbDate(k.updated_at),
        ],
      );
    }
    const p = store.author_profile;
    await connection.execute(
      `INSERT INTO author_profile (id, site_title, nama, tagline, foto_url, ringkasan, sections, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
      [p.site_title, p.nama, p.tagline, p.foto_url, p.ringkasan, JSON.stringify(p.sections), dbDate(p.updated_at)],
    );
    await connection.commit();
    cachedStore = store;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function ensureEnvAdminSynced(): Promise<void> {
  const email = normalizeIdentifier(process.env.ADMIN_EMAIL || '');
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) return;

  const store = getStore();
  const username = normalizeIdentifier(process.env.ADMIN_USERNAME || 'admin');
  const nama = (process.env.ADMIN_NAMA || 'Administrator').trim();
  const passwordHash = await hashPassword(password);

  const existing = store.admins.find(
    (a) => a.email === email || a.username === username,
  );
  if (existing) {
    existing.email = email;
    existing.username = username;
    existing.nama = nama;
    existing.password_hash = passwordHash;
  } else {
    store.admins.push({
      id: crypto.randomUUID(),
      username,
      email,
      nama,
      password_hash: passwordHash,
      created_at: new Date().toISOString(),
    });
  }
  await saveStore(store);
}

export function hydrateCollection(c: Collection, categories: Category[]): Collection {
  const cat = c.category_id ? categories.find((item) => item.id === c.category_id) : null;
  return {
    ...c,
    category_nama: cat?.nama || null,
    category_slug: cat?.slug || null,
    categories: cat ? { nama: cat.nama, slug: cat.slug } : null,
  };
}

export function toPublicAdmin(admin: StoredAdmin): AdminUser {
  return {
    id: admin.id,
    username: admin.username,
    email: admin.email,
    nama: admin.nama,
    created_at: admin.created_at,
  };
}
