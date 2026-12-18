import { useForm } from '@inertiajs/react';
import { Check } from 'lucide-react';
import { useId } from 'react';
import type { FormEvent } from 'react';
import { tinjauanTeknis } from '@/routes/rekomendasi';
import type { ConflictItem } from '@/types/sipakainge';

const SIKAP = [
    { nilai: 'MENDUKUNG', label: 'Mendukung' },
    { nilai: 'MENDUKUNG_DENGAN_SYARAT', label: 'Dengan syarat' },
    { nilai: 'KEBERATAN', label: 'Keberatan' },
] as const;

/** Tinjauan teknis Dinas PU atas sebuah konflik, tersimpan di server. */
export default function TinjauanTeknisForm({
    conflict,
}: {
    conflict: ConflictItem;
}) {
    const idCatatan = useId();
    const tersimpan = conflict.tinjauanTeknis ?? null;
    const form = useForm({
        sikap: tersimpan?.sikap ?? '',
        catatan: tersimpan?.catatan ?? '',
    });
    const pesanGalat = form.errors.sikap ?? form.errors.catatan;

    const simpan = (event: FormEvent) => {
        event.preventDefault();
        form.post(tinjauanTeknis(conflict.id).url, {
            preserveScroll: true,
            onSuccess: () => form.setDefaults(),
        });
    };

    return (
        <form onSubmit={simpan} className="mt-3">
            <div className="flex flex-wrap gap-1.5">
                {SIKAP.map(({ nilai, label }) => {
                    const aktif = form.data.sikap === nilai;

                    return (
                        <button
                            key={nilai}
                            type="button"
                            aria-pressed={aktif}
                            onClick={() => form.setData('sikap', nilai)}
                            className={`cursor-pointer rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all ${
                                aktif
                                    ? 'bg-[#0f7a45] text-white shadow-[0_14px_28px_-16px_rgba(15,122,69,0.9)]'
                                    : 'border border-[#dfe8da] bg-white text-[#35483e] hover:bg-[#f4f8f0]'
                            }`}
                        >
                            {label}
                        </button>
                    );
                })}
            </div>

            <div className="mt-2.5 flex items-center gap-2">
                <input
                    id={idCatatan}
                    type="text"
                    value={form.data.catatan}
                    onChange={(event) =>
                        form.setData('catatan', event.target.value)
                    }
                    maxLength={500}
                    aria-label={`Catatan teknis untuk konflik di ${conflict.ruasJalan}`}
                    aria-invalid={pesanGalat !== undefined}
                    placeholder="Catatan teknis pemulihan/pengaspalan..."
                    className="h-9 min-w-0 flex-1 rounded-full border border-transparent bg-[#f2f5ed] px-3.5 text-xs text-[#12261f] placeholder:text-[#6d7f75] focus:border-[#1bab65] focus:bg-white focus:outline-none"
                />
                <button
                    type="submit"
                    disabled={
                        form.processing ||
                        form.data.sikap === '' ||
                        !form.isDirty
                    }
                    className="h-9 shrink-0 cursor-pointer rounded-full bg-[#0f7a45] px-4 text-xs font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                >
                    Simpan
                </button>
            </div>

            <p aria-live="polite" className="mt-1.5 text-[11px] font-semibold">
                {pesanGalat !== undefined && (
                    <span className="text-red-700">{pesanGalat}</span>
                )}
                {pesanGalat === undefined && tersimpan && !form.isDirty && (
                    <span className="inline-flex items-center gap-1 text-[#0f7a45]">
                        <Check className="size-3" />
                        Tersimpan
                    </span>
                )}
            </p>
        </form>
    );
}
