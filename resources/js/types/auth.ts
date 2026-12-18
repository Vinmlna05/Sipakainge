export type UserRoleCode =
    | 'SUPER_ADMIN'
    | 'ADMIN_PEMKOT'
    | 'DINAS_PU'
    | 'PDAM'
    | 'PLN'
    | 'ISP';

export type User = {
    id: number;
    name: string;
    email: string;
    role?: UserRoleCode;
    roleLabel?: string;
    instansi?: string | null;
    is_active?: boolean;
    homeUrl?: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
};
