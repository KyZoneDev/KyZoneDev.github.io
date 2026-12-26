// Ambil rilis GitHub dari repo kernel secara otomatis.
// Isi "repo" dengan nama repo persis (tanpa "KyZoneDev/"). Repo harus publik.
const KERNEL_REPOS = [
    { repo: 'KyZone-Kernel-GKI', title: 'GKI 5.10 Kernel', device: 'GKI 5.10 (gki)', version: 'Android 12+ (Linux 5.10)' },
    { repo: 'Kernel-Ert', title: 'Earth Kernel', device: 'Redmi 12C (earth)', version: 'Android' }
];
const KERNEL_OWNER = 'KyZoneDev';

function escapeHtml(s) {
    return String(s).replace(/[&<>"'`]/g, c => '&#' + c.charCodeAt(0) + ';');
}

function releaseToItem(cfg, rel) {
    const files = rel.assets || [];
    const file = files.find(a => /\.(zip|img|7z)$/i.test(a.name)) || files[0];
    return {
        id: `${cfg.repo}-${rel.id}`,
        name: escapeHtml(`${cfg.title} ${rel.name || rel.tag_name}`),
        device: cfg.device,
        version: cfg.version,
        category: 'Kernel',
        buildDate: rel.published_at,
        banner: '',
        downloadUrl: file ? file.browser_download_url : rel.html_url,
        description: rel.body || 'Tidak ada changelog.',
        notes: '',
        flashInstruction: `Ikuti petunjuk di [halaman rilis](${rel.html_url}).`,
        credits: 'KyZone',
        screenshots: []
    };
}

async function fetchReleases(cfg) {
    const key = 'kz-releases-' + cfg.repo;
    let cache = null;
    try { cache = JSON.parse(localStorage.getItem(key)); } catch (e) {}
    // Cache 5 menit: API GitHub tanpa login dibatasi 60 request per jam per IP
    if (cache && Date.now() - cache.time < 5 * 60 * 1000) return cache.data;
    try {
        const res = await fetch(`https://api.github.com/repos/${KERNEL_OWNER}/${cfg.repo}/releases?per_page=30`,
            { signal: AbortSignal.timeout(5000) });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = (await res.json()).filter(r => !r.draft && !r.prerelease);
        try { localStorage.setItem(key, JSON.stringify({ time: Date.now(), data })); } catch (e) {}
        return data;
    } catch (e) {
        console.warn('Gagal ambil rilis', cfg.repo, e);
        return cache ? cache.data : [];
    }
}

window.loadKernelReleases = async function () {
    const lists = await Promise.all(KERNEL_REPOS.filter(c => c.repo).map(async c =>
        (await fetchReleases(c)).map(r => releaseToItem(c, r))));
    return lists.flat();
};
