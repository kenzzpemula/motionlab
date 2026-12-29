import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export const isApp = Capacitor.isNativePlatform();
/** Di APK, unduhan browser tidak jalan: tulis berkas lalu buka menu bagikan/simpan. */
export async function shareFile(blob: Blob, name: string) {
  try {
    const data = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
    const { uri } = await Filesystem.writeFile({ path: name.replace(/[^\w.\- ]/g, '_'), data, directory: Directory.Cache });
    await Share.share({ title: name, url: uri });
  } catch (e) {
    if (!/cancel/i.test(String(e))) alert('Berkas gagal dibagikan: ' + (e as Error).message);
  }
}
