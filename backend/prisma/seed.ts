import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import argon2 from 'argon2';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const prisma = new PrismaClient();

async function hashPass(plain: string): Promise<string> {
  return argon2.hash(plain, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

async function main() {
  console.log('Memulai proses seed database TENANGIN.ID...');

  // 1. Seed Roles (3 Role: Superadmin, Siswa, Guru BK)
  const roleSeeds = [
    {
      name: 'admin' as const,
      displayName: 'Superadmin',
      description:
        'Superadmin pengelola sistem TENANGIN.ID, persetujuan pendaftaran Siswa & Guru BK, pustaka psikoedukasi, dan audit log.',
    },
    {
      name: 'student' as const,
      displayName: 'Siswa',
      description:
        'Peserta didik SMA/MA/sederajat (kelas X–XII) yang menggunakan layanan manajemen stres akademik dan regulasi emosi TENANGIN.ID.',
    },
    {
      name: 'counselor' as const,
      displayName: 'Guru BK',
      description:
        'Guru Bimbingan dan Konseling yang memantau ringkasan agregat perkembangan siswa dan menindaklanjuti permintaan bantuan sukarela.',
    },
  ];

  const rolesMap: Record<string, number> = {};
  for (const r of roleSeeds) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { displayName: r.displayName, description: r.description },
      create: r,
    });
    rolesMap[r.name] = role.id;
  }

  // 2. Bootstrap Akun Superadmin (Default password 8 karakter untuk lokal/pengembangan)
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'superadmin@tenangin.id';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const adminFullName = process.env.ADMIN_FULL_NAME?.trim() || 'Superadmin TENANGIN.ID';

  let adminId: number | null = null;
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (existingAdmin) {
    adminId = existingAdmin.id;
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: { passwordHash: await hashPass(adminPassword), status: 'approved', roleId: rolesMap.admin },
    });
    console.log(`Akun Superadmin diperbarui (${adminEmail}).`);
  } else {
    const passwordHash = await hashPass(adminPassword);
    const createdAdmin = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        fullName: adminFullName,
        roleId: rolesMap.admin,
        status: 'approved',
      },
    });
    adminId = createdAdmin.id;
    console.log(`Akun Superadmin berhasil dibuat (${adminEmail}).`);
  }

  // 3. Seed System Settings (Sesuai Proposal TENANGIN.ID)
  const defaultSettings = [
    {
      key: 'school_name',
      value: 'SMA/MA Mitra TENANGIN.ID',
      description: 'Nama sekolah/madrasah penyelenggara layanan BK digital TENANGIN.ID.',
    },
    {
      key: 'allow_counselor_self_check_view',
      value: 'true',
      description:
        'Mengizinkan Guru BK melihat ringkasan agregat skrining stres siswa sesuai kebijakan privasi (tanpa catatan jurnal pribadi).',
    },
    {
      key: 'allow_reapplication',
      value: 'true',
      description: 'Mengizinkan pendaftar yang ditolak untuk mengajukan pendaftaran ulang.',
    },
    {
      key: 'privacy_notice_version',
      value: '1.0',
      description:
        'Versi lembar informasi, persetujuan data, dan pernyataan bukan layanan darurat TENANGIN.ID.',
    },
  ];

  for (const s of defaultSettings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { description: s.description },
      create: { ...s, updatedById: adminId },
    });
  }

  // 4. Seed Pustaka Psikoedukasi (F8 Proposal TENANGIN.ID)
  const categories = [
    {
      slug: 'stres-akademik',
      name: 'Memahami Stres Akademik',
      description: 'Mengenali tanda fisik dan psikologis tekanan belajar tanpa menghakimi diri sendiri.',
      sortOrder: 1,
    },
    {
      slug: 'regulasi-emosi',
      name: 'Regulasi Emosi & Reappraisal',
      description: 'Melatih penilaian ulang kognitif (cognitive reappraisal) untuk menyusun pikiran alternatif realistis.',
      sortOrder: 2,
    },
    {
      slug: 'relaksasi-tidur-bantuan',
      name: 'Relaksasi, Tidur & Jalur Bantuan',
      description: 'Panduan singkat latihan menenangkan diri 3–5 menit, kualitas tidur, dan cara meminta bantuan Guru BK.',
      sortOrder: 3,
    },
  ];

  const catMap: Record<string, number> = {};
  for (const c of categories) {
    const cat = await prisma.materialCategory.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, sortOrder: c.sortOrder },
      create: c,
    });
    catMap[c.slug] = cat.id;
  }

  const materialsData = [
    {
      slug: 'memahami-stres-akademik-sebagai-respons-wajar',
      categoryId: catMap['stres-akademik'],
      title: 'Memahami Stres Akademik: Respons Wajar, Bukan Kelemahan',
      stage: 'MENGENALI' as const,
      summary: 'Mengenal bagaimana tuntutan tugas, ujian, dan organisasi memicu ketegangan fisik maupun psikologis.',
      estimatedMinutes: 4,
      sortOrder: 1,
      content: `Stres akademik adalah pengalaman tekanan yang bersumber dari tuntutan belajar seperti tugas menumpuk, ujian, target nilai, maupun padatnya kegiatan sekolah.

Tekanan ini dapat muncul sebagai ketegangan fisik (mudah lelah, bahu tegang, sulit tidur) maupun psikologis (cemas, sulit berkonsentrasi, mudah kewalahan).

Di TENANGIN.ID, stres tidak dipandang sebagai kelemahan pribadi atau label negatif, melainkan respons wajar yang keterampilan menghadapinya dapat dipelajari, dilatih, dan direfleksikan secara bertahap.`,
    },
    {
      slug: 'penilaian-ulang-kognitif-cognitive-reappraisal',
      categoryId: catMap['regulasi-emosi'],
      title: 'Regulasi Emosi dengan Cognitive Reappraisal',
      stage: 'URAIKAN' as const,
      summary: 'Cara menafsirkan ulang situasi pemicu tekanan secara lebih realistis tanpa memaksa berpikir positif.',
      estimatedMinutes: 5,
      sortOrder: 2,
      content: `Regulasi emosi membantu kita memengaruhi bagaimana emosi dialami saat menghadapi tekanan belajar. Salah satu strategi utamanya adalah penilaian ulang kognitif (cognitive reappraisal).

Langkah praktis di Jurnal Pemicu & Pikiran TENANGIN.ID:
1. Tulis situasi yang sedang terjadi secara objektif.
2. Kenali pikiran otomatis yang memperbesar rasa tertekan (misal: "Aku pasti gagal").
3. Akui perasaan yang muncul tanpa menyalahkan diri sendiri.
4. Susun pikiran alternatif yang lebih realistis (misal: "Tugas ini memang menantang, aku bisa mulai dari satu bagian kecil dulu").`,
    },
    {
      slug: 'latihan-napas-4-6-dan-relaksasi-otot',
      categoryId: catMap['relaksasi-tidur-bantuan'],
      title: 'Latihan Napas 4-6 & Relaksasi Otot Progresif (3–5 Menit)',
      stage: 'LAKUKAN' as const,
      summary: 'Teknik relaksasi singkat dan sukarela untuk meredakan ketegangan tubuh saat belajar atau menjelang ujian.',
      estimatedMinutes: 4,
      sortOrder: 3,
      content: `Saat tubuh terasa tegang, pikiran cenderung semakin sulit fokus. Latihan menenangkan diri berdurasi 3–5 menit dapat membantu menurunkan ketegangan fisik:

- Napas 4-6: Tarik napas perlahan selama 4 detik lewat hidung, lalu hembuskan lembut selama 6 detik. Hembusan yang lebih panjang memberi sinyal tenang pada tubuh.
- Relaksasi Otot Progresif: Kencangkan bahu atau genggaman tangan selama 5 detik, lalu lepaskan perlahan selama 10 detik.

Latihan ini bersifat sukarela — kamu boleh menjeda atau menghentikannya kapan saja sesuai kenyamananmu.`,
    },
    {
      slug: 'mindfulness-singkat-untuk-remaja',
      categoryId: catMap['relaksasi-tidur-bantuan'],
      title: 'Mindfulness 3 Menit: Hadir Sejenak Tanpa Menghakimi',
      stage: 'LAKUKAN' as const,
      summary: 'Mengembalikan fokus ke momen saat ini ketika pikiran dipenuhi kekhawatiran tentang nilai atau masa depan.',
      estimatedMinutes: 3,
      sortOrder: 4,
      content: `Mindfulness singkat membantu kita memberi jeda dari pikiran yang berlarian tentang tugas besok atau hasil ujian.

Cukup luangkan 3 menit: sadari perasaan yang hadir saat ini tanpa melabelinya, arahkan perhatian pada ritme napas alami, lalu rasakan kembali tubuhmu sebelum melanjutkan aktivitas.

Ingat bahwa mindfulness di TENANGIN.ID adalah keterampilan pendukung sehari-hari, bukan terapi klinis atau pengganti layanan konseling.`,
    },
    {
      slug: 'kualitas-tidur-dan-perencana-beban-belajar',
      categoryId: catMap['relaksasi-tidur-bantuan'],
      title: 'Menjaga Kualitas Tidur & Memecah Beban Tugas Besar',
      stage: 'ATUR' as const,
      summary: 'Mengapa tidur cukup sangat penting bagi regulasi emosi dan cara menyusun prioritas Penting–Mendesak.',
      estimatedMinutes: 5,
      sortOrder: 5,
      content: `Begadang menjelang ujian membuat otak lebih rentan cemas dan sulit mengelola emosi keesokan harinya.

Di Perencana Beban & Prioritas TENANGIN.ID:
1. Pecah tugas besar menjadi langkah-langkah kecil yang jelas.
2. Tandai mana yang benar-benar Penting–Mendesak untuk hari ini.
3. Masukkan waktu istirahat dan jadwal tidur ke dalam rencanamu sebagai bagian penting dari belajar.`,
    },
    {
      slug: 'kapan-dan-bagaimana-meminta-bantuan-guru-bk',
      categoryId: catMap['relaksasi-tidur-bantuan'],
      title: 'Cara Meminta Bantuan ke Guru BK Secara Nyaman',
      stage: 'ISTIQOMAH' as const,
      summary: 'Memahami peran Guru BK sebagai pendamping dan cara menggunakan tombol "Butuh bicara?" secara sukarela.',
      estimatedMinutes: 4,
      sortOrder: 6,
      content: `Datang ke ruang BK bukan berarti kamu "bermasalah". Guru BK hadir untuk mendampingi peserta didik mengelola tekanan belajar, emosi, dan perencanaan diri.

Jika kamu merasa beban belajar sulit ditangani sendiri, gunakan tombol "Butuh bicara?" yang selalu tersedia di setiap layar TENANGIN.ID. Permintaan dikirim secara sukarela, dan catatan jurnal pribadimu tetap tidak dibagikan tanpa persetujuanmu.

Bila berada dalam kondisi darurat, segera hubungi Guru BK secara langsung, orang tua/wali, atau layanan darurat setempat.`,
    },
  ];

  for (const m of materialsData) {
    await prisma.material.upsert({
      where: { slug: m.slug },
      update: {
        categoryId: m.categoryId,
        title: m.title,
        stage: m.stage,
        summary: m.summary,
        content: m.content,
        estimatedMinutes: m.estimatedMinutes,
        sortOrder: m.sortOrder,
        isPublished: true,
      },
      create: {
        ...m,
        authorId: adminId,
        isPublished: true,
      },
    });
  }

  // 5. Seed Skrining Stres Akademik Mandiri (F2 Proposal — Deskriptif, Tanpa Diagnosis/Label Negatif)
  const existingConfig = await prisma.selfCheckConfig.findFirst();
  if (!existingConfig) {
    await prisma.selfCheckConfig.create({
      data: {
        title: 'Skrining Stres Akademik Mandiri TENANGIN.ID',
        description:
          'Gambaran singkat kondisi tekanan belajar dan regulasi emosi minggu ini. Hasil bersifat deskriptif dan suportif untuk membantu refleksi diri.',
        disclaimer:
          'Hasil skrining ini hanya sebagai gambaran diri, BUKAN alat diagnosis psikologis, BUKAN layanan darurat, dan tidak menggantikan konseling dengan Guru BK.',
        version: 1,
        isActive: true,
        isDraftDefault: true,
        updatedById: adminId,
        thresholdsJson: [
          {
            key: 'low',
            label: 'Kondisi Cukup Terkendali',
            minScore: 6,
            maxScore: 11,
            interpretation:
              'Tekanan belajar saat ini tampak cukup terkendali. Pertahankan jadwal istirahat, tidur yang cukup, dan refleksi mingguan ringan.',
          },
          {
            key: 'moderate',
            label: 'Tekanan Belajar Mulai Terasa',
            minScore: 12,
            maxScore: 17,
            interpretation:
              'Beberapa tuntutan belajar mulai terasa menekan. Kamu bisa mencoba latihan Napas 4-6 selama 3 menit, memecah tugas besar, atau mencatat di Jurnal Pemicu & Pikiran.',
          },
          {
            key: 'high',
            label: 'Tekanan Belajar Sedang Tinggi — Pertimbangkan Jeda & Dukungan Guru BK',
            minScore: 18,
            maxScore: 24,
            interpretation:
              'Tekanan yang kamu rasakan saat ini tampak cukup berat. Merasa kewalahan itu wajar — luangkan waktu menenangkan diri dan pertimbangkan menggunakan tombol "Butuh bicara?" untuk berdiskusi dengan Guru BK.',
          },
        ],
        questions: {
          create: [
            {
              prompt: 'Saya merasa tugas dan ujian sekolah sedang menumpuk sehingga terasa berat.',
              dimension: 'Sumber Tekanan Belajar',
              sortOrder: 1,
              options: {
                create: [
                  { label: 'Sangat tidak sesuai', scoreValue: 1, sortOrder: 1 },
                  { label: 'Kurang sesuai', scoreValue: 2, sortOrder: 2 },
                  { label: 'Sesuai', scoreValue: 3, sortOrder: 3 },
                  { label: 'Sangat sesuai', scoreValue: 4, sortOrder: 4 },
                ],
              },
            },
            {
              prompt: 'Saya sulit tidur atau merasa tubuh tegang ketika memikirkan ujian atau tugas.',
              dimension: 'Respons Fisik & Tidur',
              sortOrder: 2,
              options: {
                create: [
                  { label: 'Sangat tidak sesuai', scoreValue: 1, sortOrder: 1 },
                  { label: 'Kurang sesuai', scoreValue: 2, sortOrder: 2 },
                  { label: 'Sesuai', scoreValue: 3, sortOrder: 3 },
                  { label: 'Sangat sesuai', scoreValue: 4, sortOrder: 4 },
                ],
              },
            },
            {
              prompt: 'Saya sering merasa cemas atau khawatir terhadap hasil evaluasi dan nilai belajar.',
              dimension: 'Respons Emosi Akademik',
              sortOrder: 3,
              options: {
                create: [
                  { label: 'Sangat tidak sesuai', scoreValue: 1, sortOrder: 1 },
                  { label: 'Kurang sesuai', scoreValue: 2, sortOrder: 2 },
                  { label: 'Sesuai', scoreValue: 3, sortOrder: 3 },
                  { label: 'Sangat sesuai', scoreValue: 4, sortOrder: 4 },
                ],
              },
            },
            {
              prompt: 'Pikiran saya sering membesar-besarkan kekhawatiran saat menghadapi tugas sulit.',
              dimension: 'Pola Pikiran',
              sortOrder: 4,
              options: {
                create: [
                  { label: 'Sangat tidak sesuai', scoreValue: 1, sortOrder: 1 },
                  { label: 'Kurang sesuai', scoreValue: 2, sortOrder: 2 },
                  { label: 'Sesuai', scoreValue: 3, sortOrder: 3 },
                  { label: 'Sangat sesuai', scoreValue: 4, sortOrder: 4 },
                ],
              },
            },
            {
              prompt: 'Saya kesulitan menenangkan diri ketika sedang merasa tegang atau kewalahan belajar.',
              dimension: 'Keterampilan Menenangkan Diri',
              sortOrder: 5,
              options: {
                create: [
                  { label: 'Sangat tidak sesuai', scoreValue: 1, sortOrder: 1 },
                  { label: 'Kurang sesuai', scoreValue: 2, sortOrder: 2 },
                  { label: 'Sesuai', scoreValue: 3, sortOrder: 3 },
                  { label: 'Sangat sesuai', scoreValue: 4, sortOrder: 4 },
                ],
              },
            },
            {
              prompt: 'Saya jarang menyisihkan waktu istirahat terencana di sela-sela aktivitas belajar.',
              dimension: 'Pengaturan Beban & Istirahat',
              sortOrder: 6,
              options: {
                create: [
                  { label: 'Sangat tidak sesuai', scoreValue: 1, sortOrder: 1 },
                  { label: 'Kurang sesuai', scoreValue: 2, sortOrder: 2 },
                  { label: 'Sesuai', scoreValue: 3, sortOrder: 3 },
                  { label: 'Sangat sesuai', scoreValue: 4, sortOrder: 4 },
                ],
              },
            },
          ],
        },
      },
    });
  }

  // 6. Seed Kuis Psikoedukasi TENANGIN.ID
  const existingQuiz = await prisma.quiz.findUnique({ where: { slug: 'kuis-dasar-tenangin' } });
  if (!existingQuiz) {
    await prisma.quiz.create({
      data: {
        slug: 'kuis-dasar-tenangin',
        title: 'Kuis Pemahaman Stres Akademik & Regulasi Emosi',
        description:
          'Uji pemahamanmu mengenai stres akademik, teknik Napas 4-6, cognitive reappraisal, dan etika layanan TENANGIN.ID.',
        stage: 'URAIKAN' as const,
        passingScore: 70,
        isPublished: true,
        createdById: adminId,
        questions: {
          create: [
            {
              prompt: 'Bagaimana cara pandang yang sehat terhadap stres akademik di TENANGIN.ID?',
              explanation:
                'Stres akademik adalah respons wajar terhadap tuntutan belajar yang keterampilan mengelolanya dapat dilatih, bukan kelemahan pribadi.',
              sortOrder: 1,
              options: {
                create: [
                  { label: 'Respons wajar terhadap tuntutan belajar yang bisa dipelajari cara mengelolanya', isCorrect: true, sortOrder: 1 },
                  { label: 'Tanda bahwa siswa lemah dan tidak mampu belajar', isCorrect: false, sortOrder: 2 },
                  { label: 'Hal yang harus selalu disembunyikan dari Guru BK', isCorrect: false, sortOrder: 3 },
                ],
              },
            },
            {
              prompt: 'Apa tujuan utama dari teknik Cognitive Reappraisal pada Jurnal Pemicu & Pikiran?',
              explanation:
                'Cognitive reappraisal membantu menafsirkan ulang situasi secara lebih realistis tanpa memaksa diri selalu berpikir positif.',
              sortOrder: 2,
              options: {
                create: [
                  { label: 'Menyusun pikiran alternatif yang lebih realistis terhadap situasi pemicu stres', isCorrect: true, sortOrder: 1 },
                  { label: 'Memaksa diri melupakan semua perasaan sedih atau cemas', isCorrect: false, sortOrder: 2 },
                  { label: 'Menghindari semua tugas sekolah agar tidak stres', isCorrect: false, sortOrder: 3 },
                ],
              },
            },
            {
              prompt: 'Dalam latihan Napas 4-6, bagaimana pola ritme pernapasan yang dianjurkan?',
              explanation:
                'Tarik napas perlahan selama 4 detik dan hembuskan lembut selama 6 detik untuk membantu tubuh lebih rileks.',
              sortOrder: 3,
              options: {
                create: [
                  { label: 'Tarik napas 4 detik, lalu hembuskan perlahan selama 6 detik', isCorrect: true, sortOrder: 1 },
                  { label: 'Tahan napas selama 60 detik penuh tanpa jeda', isCorrect: false, sortOrder: 2 },
                  { label: 'Bernapas secepat mungkin selama 1 menit', isCorrect: false, sortOrder: 3 },
                ],
              },
            },
            {
              prompt: 'Apa yang dapat dilihat Guru BK pada dasbor TENANGIN.ID?',
              explanation:
                'Sesuai prinsip privasi TENANGIN.ID, Guru BK hanya melihat ringkasan agregat dan permintaan bantuan sukarela, bukan catatan jurnal pribadi siswa.',
              sortOrder: 4,
              options: {
                create: [
                  { label: 'Ringkasan agregat perkembangan dan permintaan "Butuh bicara?" yang dikirim sukarela', isCorrect: true, sortOrder: 1 },
                  { label: 'Seluruh isi jurnal pribadi siswa secara otomatis tanpa persetujuan', isCorrect: false, sortOrder: 2 },
                  { label: 'Peringkat siswa paling stres di sekolah', isCorrect: false, sortOrder: 3 },
                ],
              },
            },
          ],
        },
      },
    });
  }

  // 7. Seed Studi Kasus (Konteks SMA/MA)
  const caseStudies = [
    {
      slug: 'studi-kasus-tekanan-ujian-sma',
      title: 'Cemas & Sulit Tidur Menjelang Ujian Semester',
      scenario:
        'Alya siswi kelas XI SMA merasa dada sesak dan sulit tidur karena besok ada 2 ulangan dan 1 tugas presentasi. Ia berpikir, "Kalau nilaiku turun, semuanya hancur."',
      choicesJson: [
        {
          id: 'a',
          label: 'Begadang semalaman tanpa jeda sambil terus memikirkan kemungkinan gagal.',
          isOptimal: false,
          feedback:
            'Kurang tidur justru menurunkan konsentrasi dan membuat regulasi emosi semakin sulit keesokan harinya.',
        },
        {
          id: 'b',
          label: 'Melakukan latihan Napas 4-6 selama 3 menit, menulis pikiran alternatif yang lebih realistis di Jurnal Pikiran, lalu membagi prioritas belajar dan tidur cukup.',
          isOptimal: true,
          feedback:
            'Tepat! Menenangkan tubuh terlebih dahulu lalu membingkai ulang pikiran secara realistis membantu menghadapi ujian dengan lebih jernih.',
        },
        {
          id: 'c',
          label: 'Menutup semua buku dan mengabaikan persiapan ujian sama sekali.',
          isOptimal: false,
          feedback: 'Menghindari sepenuhnya dapat menambah kecemasan saat hari ujian tiba.',
        },
      ],
    },
    {
      slug: 'studi-kasus-kewalahan-tugas-dan-organisasi',
      title: 'Kewalahan Mengatur Tugas Sekolah & Organisasi',
      scenario:
        'Dimas siswa kelas X MA merasa sangat lelah karena jadwal pelajaran padat, tugas kelompok menumpuk, dan rapat ekstrakurikuler. Ia bingung harus mulai dari mana dan sungkan bercerita.',
      choicesJson: [
        {
          id: 'a',
          label: 'Memecah tugas menjadi langkah kecil di Perencana Beban, menjadwalkan istirahat, dan menekan tombol "Butuh bicara?" bila ingin berdiskusi dengan Guru BK.',
          isOptimal: true,
          feedback:
            'Bagus! Memecah beban dan berani meminta dukungan Guru BK secara sukarela adalah langkah regulasi diri yang sehat.',
        },
        {
          id: 'b',
          label: 'Memendam semuanya sendiri dan memaksakan diri bekerja tanpa istirahat.',
          isOptimal: false,
          feedback: 'Memaksakan diri tanpa istirahat dapat memicu kelelahan fisik dan emosional.',
        },
        {
          id: 'c',
          label: 'Membandingkan diri terus-menerus dengan teman yang tampak selalu santai.',
          isOptimal: false,
          feedback: 'Membandingkan diri hanya menambah tekanan mental tanpa membantu menyelesaikan beban tugas.',
        },
      ],
    },
  ];

  for (const cs of caseStudies) {
    await prisma.caseStudy.upsert({
      where: { slug: cs.slug },
      update: { title: cs.title, scenario: cs.scenario, choicesJson: cs.choicesJson, isPublished: true },
      create: { ...cs, isPublished: true },
    });
  }

  // 8. Seed 2 Akun Default lainnya (Guru BK & Siswa) dengan password tepat 8 karakter
  const seedDemo = process.env.SEED_DEMO_DATA !== 'false';
  const counselorEmail = process.env.DEMO_COUNSELOR_EMAIL?.trim().toLowerCase() || 'bk@tenangin.id';
  const counselorPass = process.env.DEMO_COUNSELOR_PASSWORD || 'bk123456';
  const studentNisn = process.env.DEMO_STUDENT_NISN?.trim() || '0081234567';
  const studentPass = process.env.DEMO_STUDENT_PASSWORD || 'siswa123';

  if (seedDemo) {
    const counselorHash = await hashPass(counselorPass);
    const studentHash = await hashPass(studentPass);

    const counselorUser = await prisma.user.upsert({
      where: { email: counselorEmail },
      update: { passwordHash: counselorHash, status: 'approved', roleId: rolesMap.counselor },
      create: {
        email: counselorEmail,
        passwordHash: counselorHash,
        fullName: 'Ibu Sari Rahmawati, S.Pd. (Guru BK)',
        roleId: rolesMap.counselor,
        status: 'approved',
        counselorProfile: {
          create: {
            nip: '198805122015032001',
            schoolName: 'SMA/MA Mitra TENANGIN.ID',
            specialization: 'Manajemen Stres Akademik & Regulasi Emosi',
          },
        },
      },
      include: { counselorProfile: true },
    });

    const studentUser = await prisma.user.upsert({
      where: { email: `${studentNisn}@siswa.tenangin.id` },
      update: { passwordHash: studentHash, status: 'approved', roleId: rolesMap.student },
      create: {
        email: `${studentNisn}@siswa.tenangin.id`,
        passwordHash: studentHash,
        fullName: 'Alya Putri (Siswa)',
        roleId: rolesMap.student,
        status: 'approved',
        studentProfile: {
          create: {
            nisn: studentNisn,
            schoolName: 'SMA/MA Mitra TENANGIN.ID',
            gradeLevel: 10,
            className: 'X-IPA-1',
            guardianName: 'Orang Tua Alya',
            parentalConsentAccepted: true,
            consentRecordedAt: new Date(),
          },
        },
      },
      include: { studentProfile: true },
    });

    if (counselorUser.counselorProfile && studentUser.studentProfile) {
      await prisma.counselorAssignment.upsert({
        where: {
          studentProfileId_counselorProfileId: {
            studentProfileId: studentUser.studentProfile.id,
            counselorProfileId: counselorUser.counselorProfile.id,
          },
        },
        update: { isActive: true },
        create: {
          studentProfileId: studentUser.studentProfile.id,
          counselorProfileId: counselorUser.counselorProfile.id,
          assignedById: adminId,
          isActive: true,
          notes: 'Penugasan awal binaan Guru BK TENANGIN.ID',
        },
      });
    }

    console.log(
      `3 Akun default siap -> Superadmin: ${adminEmail} | Guru BK: ${counselorEmail} | Siswa NISN: ${studentNisn}`
    );
  }

  console.log('Proses seed database TENANGIN.ID selesai.');
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
