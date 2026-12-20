import type { UserRoleCode } from './auth';

export type ProjectItem = {
    id: string;
    nama: string;
    instansi: 'PEMKOT' | 'DINAS_PU' | 'PDAM' | 'PLN' | 'ISP';
    jenisPekerjaan: string;
    jenisLabel: string;
    ruasJalan: string;
    kelurahan: string[];
    tanggalMulai: string;
    tanggalSelesai: string;
    statusIzin: 'DALAM_PENGAJUAN' | 'BERIZIN' | 'PERLU_REVISI' | null;
    statusPelaksanaan: 'DIRENCANAKAN' | 'SEDANG_BERJALAN' | 'SELESAI';
    progres: number | null;
    dampakAkses: string | null;
    dampakLabel: string | null;
    koridor: [number, number][];
    conflictIds: string[];
    izinBlockedReason: string | null;
    /** Hanya ada untuk proyek sendiri dan Admin. */
    dokumenKurang?: string[];
    isZoneOnly: boolean;
};

export type ConflictItem = {
    id: string;
    projectAId: string;
    projectBId: string;
    tipe: 'LOKASI_JADWAL' | 'GALI_TUTUP_GALI' | 'JADWAL_BERDEKATAN';
    tipeLabel: string;
    tingkat: 'TINGGI' | 'SEDANG' | 'UNGU';
    status: 'BARU' | 'DALAM_KOORDINASI' | 'DISEPAKATI' | 'TERSELESAIKAN';
    instansiA: string;
    instansiB: string;
    ruasJalan: string;
    jarakM: number;
    ringkasanWaktu: string;
    center: [number, number];
    /** Langkah berikutnya per instansi; kosong bila tinggal menunggu. */
    tugas: Record<string, 'USULKAN' | 'JAWAB' | 'TERAPKAN'>;
    /** Pendapat tiap pihak, dengan kode instansi sebagai kunci. */
    pendapat: Partial<Record<string, PendapatInstansi>>;
};

export type PendapatInstansi = {
    sikap: string;
    catatan: string | null;
    waktu: string;
};

export type NotificationItem = {
    id: string;
    tipe: string;
    pesan: string;
    waktu: string;
    tautan: string | null;
    unread: boolean;
};

export type PavingWindowItem = {
    pavingId: string;
    pavingName: string;
    ruasJalan: string;
    pavingEnd: string;
    protectionEndsAt: string;
    daysElapsed: number;
    excavations: {
        id: string;
        instansi: string;
        jenisLabel: string;
        tanggalMulai: string;
        tanggalSelesai: string;
        daysAfterPaving: number;
        jarakM: number;
        status: string;
    }[];
};

export type DigOnceOpportunityItem = {
    targetId: string;
    ownProjectId: string;
    instansi: string;
    jenisLabel: string;
    ruasJalan: string;
    targetMulai: string;
    targetSelesai: string;
    ownMulai: string;
    ownSelesai: string;
    jarakM: number;
    gapHari: number;
};

/** Data terbuka Pemkot, hanya dikirim ke Admin Pemkot. */
export type KondisiJalan = {
    tahun: number;
    sumber: string;
    url: string;
    kondisi: { kode: string; label: string; km: number }[];
};

export type DashboardProps = {
    today: string;
    role: UserRoleCode;
    roleLabel: string;
    instansi: string | null;
    isAdmin: boolean;
    metrics: Record<string, number>;
    projects: ProjectItem[];
    conflicts: ConflictItem[];
    kondisiJalan: KondisiJalan | null;
    roleInsights: {
        pavingWindows: PavingWindowItem[];
        digOnceOpportunities: DigOnceOpportunityItem[];
    };
};

export type ProjectListItem = {
    id: string;
    nama: string;
    instansi: ProjectItem['instansi'];
    jenisPekerjaan: string;
    jenisLabel: string;
    ruasJalan: string;
    kelurahan: string[];
    tanggalMulai: string;
    tanggalSelesai: string;
    statusIzin: ProjectItem['statusIzin'];
    statusPelaksanaan: ProjectItem['statusPelaksanaan'] | null;
    progres: number | null;
    dampakAkses: string | null;
    dampakLabel: string | null;
    conflictIds: string[];
    izinBlockedReason: string | null;
    isZoneOnly: boolean;
};

export type ProjectListProps = {
    today: string;
    role: UserRoleCode;
    roleLabel: string;
    instansi: string | null;
    isAdmin: boolean;
    projects: ProjectListItem[];
};

export type ProjectDetailAccess = 'full' | 'limited';

export type ProjectDetailItem = Omit<
    ProjectItem,
    'statusIzin' | 'statusPelaksanaan' | 'progres'
> & {
    statusIzin: ProjectItem['statusIzin'];
    statusPelaksanaan: ProjectItem['statusPelaksanaan'] | null;
    progres: number | null;
    picNama: string | null;
    picKontak: string | null;
    catatanAdmin: string | null;
    caraKerja: { label: string; nilai: string }[];
    terlaluDangkal: boolean;
    dokumenKurang: string[];
};

export type ProjectDetailProps = {
    today: string;
    role: UserRoleCode;
    roleLabel: string;
    instansi: string | null;
    isAdmin: boolean;
    isOwner: boolean;
    access: ProjectDetailAccess;
    canValidatePermit: boolean;
    canUpdateProgress: boolean;
    project: ProjectDetailItem;
    conflicts: ConflictItem[];
    aspalDilindungiSampai: string | null;
    qrDataUri: string | null;
    publicDetailAvailable: boolean;
    publicUrl: string;
};

export type SafeDateSuggestionItem = {
    label: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    catatan: string;
};

export type ProjectConflictReport = {
    savedProjectId: string;
    mode: 'create' | 'edit';
    conflicts: ConflictItem[];
    resolvedConflictIds: string[];
    suggestions: SafeDateSuggestionItem[];
    statusPelaksanaan: ProjectItem['statusPelaksanaan'];
};

export type CaraKerja = {
    metode?: string;
    posisi?: string;
    kedalaman?: number | string;
    pemulihan?: string;
    lalulintas?: string;
};

export type ProjectFormInitial = {
    id: string | null;
    nama: string;
    instansi: string;
    jenisPekerjaan: string;
    ruasJalan: string;
    kelurahan: string[];
    picNama: string;
    picKontak: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    dampakAkses: string;
    dampakKeterangan: string | null;
    statusIzin: NonNullable<ProjectItem['statusIzin']>;
    statusPelaksanaan: ProjectItem['statusPelaksanaan'];
    progres: number;
    koridor: [number, number][];
    caraKerja: CaraKerja;
    dokumen: string[];
};

export type KelurahanGroup = {
    kecamatan: string;
    kelurahan: string[];
};

export type ProjectFormProps = {
    mode: 'create' | 'edit';
    role: UserRoleCode;
    roleLabel: string;
    instansi: string | null;
    isAdmin: boolean;
    instansiLocked: boolean;
    initial: ProjectFormInitial;
    instansiOptions: Record<string, string>;
    jenisPerInstansi: Record<string, Record<string, string>>;
    dampakOptions: Record<string, string>;
    caraKerjaForm: {
        instansiUtilitas: string[];
        pilihan: Record<string, Record<string, string>>;
        dokumen: Record<string, string>;
        kedalamanMinimal: number;
    };
    kelurahanGroups: KelurahanGroup[];
    ruasJalan: Record<string, { kelurahan: string[]; pusat: [number, number] }>;
    zonaTerpakai: ZonaTerpakai[];
    today: string;
    conflictReport: ProjectConflictReport | null;
};

export type SuperAdminSection =
    | 'ringkasan'
    | 'pengguna'
    | 'peran'
    | 'aktivitas';

export type ManagedUserItem = {
    id: number;
    name: string;
    email: string;
    role: UserRoleCode;
    roleLabel: string;
    instansi: string | null;
    isActive: boolean;
    lastLoginFormatted: string;
};

export type RoleMetadataItem = {
    value: UserRoleCode;
    label: string;
    instansi: string | null;
    description: string;
    activeCount: number;
};

export type LoginEventItem = {
    id: number;
    email: string;
    role: string;
    instansi: string | null;
    status: 'BERHASIL' | 'GAGAL';
    metode: string;
    browser: string;
    os: string;
    deviceType: string;
    ipMasked: string;
    isNewDevice: boolean;
    timeFormatted: string;
};

export type RoleAuditItem = {
    id: number;
    actorName: string;
    targetName: string;
    targetEmail: string;
    field: string;
    dari: string;
    ke: string;
    timeFormatted: string;
};

export type SuperAdminAlertItem = {
    id: string;
    severity: 'warn' | 'alert' | 'info';
    title: string;
    detail: string;
};

/** Konflik yang belum selesai, tanpa nama proyek, PIC, maupun izin. */
export type BentrokItem = {
    id: string;
    ruasJalan: string;
    tipe: ConflictItem['tipe'];
    status: ConflictItem['status'];
    ringkasanWaktu: string;
    pihak: {
        instansi: string;
        akun: string | null;
        mulai: string;
        selesai: string;
    }[];
};

export type SuperAdminProps = {
    today: string;
    activeSection: SuperAdminSection;
    stats: {
        totalUsers: number;
        activeUsers: number;
        inactiveUsers: number;
        logins24h: number;
        failedLogins24h: number;
        activeSuperAdmins: number;
    };
    alerts: SuperAdminAlertItem[];
    bentrok: BentrokItem[];
    users: ManagedUserItem[];
    roles: RoleMetadataItem[];
    loginEvents: LoginEventItem[];
    roleAudits: RoleAuditItem[];
};

export type ConflictProjectDetail = {
    id: string;
    nama: string;
    instansi: ProjectItem['instansi'];
    instansiLabel: string;
    jenisPekerjaan: string;
    jenisLabel: string;
    ruasJalan: string;
    kelurahan: string[];
    tanggalMulai: string;
    tanggalSelesai: string;
    statusIzin: ProjectItem['statusIzin'];
    statusPelaksanaan: ProjectItem['statusPelaksanaan'] | null;
    progres: number | null;
    dampakAkses: string | null;
    dampakLabel: string | null;
    koridor: [number, number][];
    picNama: string | null;
    picKontak: string | null;
    caraKerja: { label: string; nilai: string }[];
};

export type ConflictDetailItem = ConflictItem & {
    instansiALabel: string;
    instansiBLabel: string;
    tingkatLabel: string;
    statusLabel: string;
    projectA: ConflictProjectDetail;
    projectB: ConflictProjectDetail;
    contactA: { nama: string | null; kontak: string | null };
    contactB: { nama: string | null; kontak: string | null };
    interval: {
        start: string;
        end: string;
        days: number;
        label: string;
    } | null;
    gapDays: number | null;
    rangeLabel: string;
};

export type KonflikWorkspaceProps = {
    today: string;
    role: UserRoleCode;
    roleLabel: string;
    instansi: string | null;
    isAdmin: boolean;
    conflicts: ConflictDetailItem[];
    selectedConflict: ConflictDetailItem | null;
};

export type RecommendationCoreData = {
    ringkasan: string;
    opsi1: {
        judul: string;
        uraian: string;
        langkah: string[];
        syarat: string[];
    };
    opsi2: {
        judul: string;
        uraian: string;
        urutanKerja: {
            /** Kosong pada saran yang tersimpan sebelum 20 Desember 2026. */
            projectId?: string;
            instansi: string;
            mulai: string;
            selesai: string;
            catatan: string;
        }[];
    };
    pertimbangan: {
        aspek: string;
        catatan: string;
    }[];
};

export type RecommendationPayload = {
    /** `memuat` hanya dipakai di peramban selama hasil belum datang. */
    source: 'gemini' | 'simulasi' | 'error' | 'memuat';
    model: string | null;
    generatedAt: string | null;
    generatedLabel: string;
    badge: string;
    data: RecommendationCoreData | null;
    validasiAlgoritma: {
        konflikBaru: boolean;
        rincian: string[];
    } | null;
    /** Aturan yang dipakai AI. Judul dan tautannya diisi server. */
    dasar: {
        id: string;
        instansi: string;
        judul: string;
        pasal: string | null;
        penerapan: string;
        url: string;
    }[];
    stale: boolean;
    error: string | null;
};

export type PerspectiveData = {
    sudutPandang: string;
    ringkasan: string;
    prioritas: string[];
    risiko: string[];
    langkahUntukPeran: string[];
    pertanyaanUntukPihakLain: string[];
};

export type PerspectivePayload = {
    role: string;
    roleLabel: string;
    title: string;
    /** `memuat` hanya dipakai di peramban selama hasil belum datang. */
    source: 'gemini' | 'simulasi' | 'error' | 'memuat';
    model: string | null;
    generatedAt: string | null;
    generatedLabel: string;
    badge: string;
    available: boolean;
    error: string | null;
    data: PerspectiveData | null;
};

export type CoordinationReviewItem = {
    instansi: string;
    instansiLabel: string;
    status: 'MENUNGGU' | 'SEPAKAT' | 'MINTA_PENYESUAIAN';
    statusLabel: string;
    alasan: string | null;
    waktu: string | null;
    waktuLabel: string | null;
};

export type CoordinationAppliedItem = {
    oldMulai: string;
    oldSelesai: string;
    newMulai: string;
    newSelesai: string;
    appliedAt: string;
};

export type CoordinationPayload = {
    option: 1 | 2 | null;
    optionLabel: string | null;
    submittedBy: string | null;
    submittedByLabel: string;
    submittedAt: string | null;
    submittedAtLabel: string;
    applied: CoordinationAppliedItem[];
    active: boolean;
    adjustmentPending: boolean;
};

export type CoordinationPermissions = {
    canSubmit: boolean;
    canApprove: boolean;
    canRequestAdjustment: boolean;
    canApplySchedule: boolean;
    canGiveOpinion: boolean;
    canRegenerate: boolean;
    actorRole: UserRoleCode;
    actorRoleLabel: string;
    actorInstansi: string;
    actorIsAdmin: boolean;
};

export type ApplyPreviewPayload = {
    projectId: string;
    projectNama: string;
    instansi: string;
    oldMulai: string;
    oldSelesai: string;
    newMulai: string;
    newSelesai: string;
    oldLabel: string;
    newLabel: string;
};

export type CoordinationNotificationItem = {
    id: string;
    pesan: string;
    tipe: string;
    waktu: string;
    waktuLabel: string;
};

export type JalanTengahPayload = {
    bisaDicari: boolean;
    /** Instansi yang belum menyampaikan pendapat. */
    menunggu: string[];
    /** Belum ada usulan yang menunggu jawaban. */
    terbuka: boolean;
    basi: boolean;
    generatedLabel: string | null;
    data: {
        ringkasan: string;
        keinginan: { instansi: string; isi: string }[];
        titikTemu: string[];
        opsi: 1 | 2;
        usulan: string;
        syarat: string[];
        belumTerjawab: string[];
    } | null;
};

export type RekomendasiProps = {
    today: string;
    role: UserRoleCode;
    roleLabel: string;
    isAdmin: boolean;
    conflict: ConflictDetailItem;
    /** Menyusul setelah halaman tampil bila Gemini harus dipanggil. */
    recommendation?: RecommendationPayload;
    perspective?: PerspectivePayload;
    reviews: CoordinationReviewItem[];
    jalanTengah: JalanTengahPayload | null;
    coordination: CoordinationPayload;
    permissions: CoordinationPermissions;
    applyPreview: ApplyPreviewPayload | null;
    reviewsNotifications: CoordinationNotificationItem[];
    reviewStatusLabels: Record<string, string>;
};

/** Rincian konflik baca saja. Kontak PIC selalu dikosongkan server. */
export type SuperAdminKonflikProps = {
    today: string;
    conflict: ConflictDetailItem;
    akun: Record<string, string | null>;
    reviews: CoordinationReviewItem[];
    option: 1 | 2 | null;
    recommendation: RecommendationPayload | null;
};

/** Koridor proyek lain yang boleh dilihat semua instansi. */
export type ZonaTerpakai = {
    id: string;
    instansi: string;
    ruasJalan: string;
    tanggalMulai: string;
    tanggalSelesai: string;
    koridor: [number, number][];
};
