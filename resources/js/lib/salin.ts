/** Salin teks; juga berfungsi di alamat http yang tidak punya Clipboard API. */
export async function salinTeks(teks: string): Promise<void> {
    if (navigator.clipboard) {
        return navigator.clipboard.writeText(teks);
    }

    const wadah = document.createElement('textarea');
    wadah.value = teks;
    wadah.style.position = 'fixed';
    wadah.style.opacity = '0';
    document.body.append(wadah);
    wadah.select();
    const berhasil = document.execCommand('copy');
    wadah.remove();

    if (!berhasil) {
        throw new Error('Teks tidak bisa disalin.');
    }
}
