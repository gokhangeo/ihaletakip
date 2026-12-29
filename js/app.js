window.addEventListener('beforeunload', function (e) {
    if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
    }
});

// UTF-8 ve büyük verilerle uyumlu Güvenli Base64 Dönüştürücüler
function encodeBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binString = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binString += String.fromCharCode(bytes[i]);
    }
    return btoa(binString);
}

function decodeBase64(b64) {
    const binString = atob(b64);
    const bytes = new Uint8Array(binString.length);
    for (let i = 0; i < binString.length; i++) {
        bytes[i] = binString.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
}

const _p1 = "ghp_";
const _p2 = "1Im4128x";
const _p3 = "UP1uC8Oo";
const _p4 = "v8yBd7oa";
const _p5 = "hk2S6a0a";
const _p6 = "GBTj";
const _getToken = () => _p1 + _p2 + _p3 + _p4 + _p5 + _p6;
const _repo = "gokhangeo/ihaletakip";
const _path = "data.json";
const _durumlarPath = "durumlar.json";
const _yatirimPath = "yatirim.json";
const _branch = "main";
const _docsPath = "docs";

let isAdmin = false;
let clickCount = 0;
let clickTimer;

let activePersonFilter = null;
let activeCardFilter = null;
let activeRegionFilter = null;
let hasUnsavedChanges = localStorage.getItem('ihaleUnsavedChanges') === 'true';
let githubSaveInProgress = false;
let openDropdowns = new Set();
let draggedSn = null;
let computedReportData = null; 
let currentNoteSn = null;

const defaultPersonnel = {
    muhendis: ["TEVFİK YILDIZ", "HİLMİ MÜFTÜOĞLU", "HİKMET GÜLCAN", "MEHTAP AKDOĞAN", "VOLKAN İZCİ"],
    tekniker: ["MUSTAFA BAYSAL", "SÜLEYMAN YILMAZ", "HÜSEYİN BÜYÜK", "BARIŞ YAYLAGÜL", "KAYHAN KARTPAK", "ÖMER ÇEVİK", "SERDAR ŞAHİN", "CANER OKAY", "MUSTAFA GÜRBÜZ"],
    kadastro: ["MEHMET AKDENİZ"],
    fen: ["MAHMUT GÖK", "MÜMİN AKDOĞAN"],
    tas: ["MUSTAFA BICAK"]
};

const defaultDurumlar = [
    "HERHANGİ BİRŞEY YAPILMADI", "ÇALIŞMA PROGRAMINA ALINDI(ONAY GELMEDİ)", "ÇALIŞMA PROGRAMINA ALINDI",
    "BİLİRKİŞİ SEÇİMİ YAPILIYOR", "BİLİRKİŞİ YEMİNLERİ YAPTIRILACAK", "YER TESLİMİ YAPILDI",
    "TAPU KAYIT KARŞILAŞTIRMA", "ÇALIŞMA ALANI İLANI YAPILDI", "BİLİRKİŞİ YEMİN/ADA-MEVKİ İLAN",
    "ARAZİ DEVAM EDİYOR", "VERİLER ELEKTRONİK ORTAMDA HAZIRLANDI", "DEĞERLENDİRMEDE",
    "ORMAN ASKISI", "FİRMAYA TESLİM EDİLDİ", "KROKİ/TUTANAK KONTROLÜ", "ASKI İLANINA HAZIRLANIYOR",
    "BİLGİLENDİRME İLANINDA", "KOMİSYON AŞAMASINDA", "KOMİSYON YAPILDI", "KESİN ASKIDA",
    "KESİN ASKIDAN İNDİ. BEKLEMEDE", "DEVİR YAPILDI", "TESCİL AŞAMASINDA", "İHALEDEN/PROGRAMDAN ÇIKARILDI", "TESCİLİ BİTTİ"
];

const colorPalette = [
    { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' }, { bg: '#fee2e2', text: '#991b1b', border: '#fca5a5' },
    { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' }, { bg: '#dcfce7', text: '#166534', border: '#86efac' },
    { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' }, { bg: '#f3e8ff', text: '#6b21a8', border: '#d8b4fe' },
    { bg: '#fce7f3', text: '#9d174d', border: '#f9a8d4' }, { bg: '#ffedd5', text: '#9a3412', border: '#fdba74' },
    { bg: '#e0e7ff', text: '#3730a3', border: '#a5b4fc' }, { bg: '#ccfbf1', text: '#115e59', border: '#5eead4' },
    { bg: '#fef08a', text: '#854d0e', border: '#fde047' }, { bg: '#e0f2fe', text: '#075985', border: '#7dd3fc' },
    { bg: '#fae8ff', text: '#86198f', border: '#f0abfc' }, { bg: '#ffe4e6', text: '#9f1239', border: '#fda4af' },
    { bg: '#d1fae5', text: '#065f46', border: '#6ee7b7' }, { bg: '#e2e8f0', text: '#334155', border: '#94a3b8' }
];

let personnel = JSON.parse(localStorage.getItem('customPersonnel')) || JSON.parse(JSON.stringify(defaultPersonnel));
let durumListesi = JSON.parse(localStorage.getItem('ihaleDurumListesi')) || [...defaultDurumlar];
let data = JSON.parse(localStorage.getItem('ihaleData')) || [];
let currentFilteredData = data; 

// Yatırım & Firma Not Verileri
let yatirimData = JSON.parse(localStorage.getItem('yatirimData')) || {
    sozlesme: 56880248,
    odenen: 5669990,
    fiziksel: 10,
    firmaNotlari: "",
    firmaNotlariTamamlandi: [],
    firmaNotKayitlari: [],
    firmaNotlariSilinen: []
};

function normalizeFirmaNoteData() {
    if (!yatirimData || typeof yatirimData !== 'object') yatirimData = {};
    if (!Array.isArray(yatirimData.firmaNotlariTamamlandi)) yatirimData.firmaNotlariTamamlandi = [];
    if (!Array.isArray(yatirimData.firmaNotlariSilinen)) yatirimData.firmaNotlariSilinen = [];
    if (!Array.isArray(yatirimData.firmaNotKayitlari)) {
        yatirimData.firmaNotKayitlari = Array.isArray(yatirimData.firmaNotlari) ? yatirimData.firmaNotlari : [];
    }
    yatirimData.firmaNotKayitlari = yatirimData.firmaNotKayitlari.map((rawNote, index) => {
        const note = typeof rawNote === 'string' ? { text: rawNote } : (rawNote || {});
        const rawType = String(note.tur || note.scope || note.type || 'genel').toLocaleLowerCase('tr-TR');
        const type = rawType.includes('birim') || rawType.includes('unit') ? 'birim' : 'genel';
        return {
            ...note,
            id: note.id || `firma-${index}`,
            tur: type,
            birimSn: note.birimSn ?? note.unitSn ?? note.sn ?? note.birim ?? null,
            text: String(note.text ?? note.note ?? note.not ?? note.content ?? '').trim(),
            tamamlandi: note.tamamlandi === true || note.completed === true,
            createdAt: note.createdAt || note.tarih || ''
        };
    }).filter(note => note.text);
    const legacySource = typeof yatirimData.firmaNotlari === 'string' ? yatirimData.firmaNotlari : '';
    const legacyLines = legacySource.split('\n').map(text => text.trim()).filter(Boolean);
    legacyLines.forEach((text, index) => {
        const legacyId = `legacy-${index}`;
        const alreadyDeleted = yatirimData.firmaNotlariSilinen.includes(legacyId);
        const alreadyExists = yatirimData.firmaNotKayitlari.some(note => note.tur === 'genel' && String(note.text || '').trim() === text);
        if (!alreadyDeleted && !alreadyExists) yatirimData.firmaNotKayitlari.push({
            id: legacyId, tur: 'genel', birimSn: null, text, tamamlandi: yatirimData.firmaNotlariTamamlandi[index] === true, createdAt: ''
        });
    });
    yatirimData.firmaNotlariAktarildi = true;
}
normalizeFirmaNoteData();

function populateDurumFilter() {
    const filterSelect = document.getElementById('statusFilter');
    filterSelect.innerHTML = '<option value="">Tüm Durumlar</option>';
    durumListesi.forEach(durum => {
        const opt = document.createElement('option');
        opt.value = durum;
        opt.innerText = durum;
        filterSelect.appendChild(opt);
    });
}

function getStringColorInfo(str) {
    if(!str) return colorPalette[0];
    if(str.includes("BİTTİ") || str.includes("YAPILDI") || str === "Yapıldı") return { bg: '#d1fae5', text: '#047857', border: '#6ee7b7' };
    if(str.includes("DEVAM") || str.includes("AŞAMASINDA") || str.includes("HAZIRLANIYOR") || str.includes("DEĞERLENDİRMEDE")) return { bg: '#fef3c7', text: '#b45309', border: '#fcd34d' };
    
    let hash = 0;
    for (let i = 0; i < str.length; i++) { hash = str.charCodeAt(i) + ((hash << 5) - hash); }
    const index = Math.abs(hash) % colorPalette.length;
    return colorPalette[index];
}

function showToast(title, msg, type = "success") {
    const toast = document.getElementById('toast');
    document.getElementById('toastTitle').innerText = title;
    document.getElementById('toastMsg').innerText = msg;
    const icon = document.getElementById('toastIcon');
    icon.className = `w-8 h-8 rounded-full flex items-center justify-center ${type === 'error' ? 'bg-red-500' : type === 'info' ? 'bg-blue-500' : 'bg-emerald-500'}`;
    icon.innerHTML = `<i class="fas ${type === 'error' ? 'fa-times' : type === 'info' ? 'fa-info' : 'fa-check'}"></i>`;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function handleLogin() {
    const user = document.getElementById('loginUsername').value;
    const pass = document.getElementById('loginPassword').value;
    const remember = document.getElementById('rememberMe').checked;
    const errorDiv = document.getElementById('loginError');

    if (user === 'mersinkm' && pass === '503344') {
        errorDiv.classList.add('hidden');
        if (remember) localStorage.setItem('isLoggedIn', 'true');
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('appContainer').classList.remove('hidden');
        fetchFromGithub(true);
    } else {
        errorDiv.classList.remove('hidden');
    }
}

function logout() {
    localStorage.removeItem('isLoggedIn');
    document.getElementById('loginUsername').value = "";
    document.getElementById('loginPassword').value = "";
    document.getElementById('loginScreen').classList.remove('hidden');
    document.getElementById('appContainer').classList.add('hidden');
}

document.addEventListener('keypress', function (e) {
    if (e.key === 'Enter' && !document.getElementById('loginScreen').classList.contains('hidden')) handleLogin();
});

document.getElementById('titleContainer').addEventListener('click', () => {
    clickCount++;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => clickCount = 0, 1500);
    
    if (clickCount >= 5) {
        clickCount = 0;
        if (!isAdmin) {
            let pass = prompt("Yönetici Şifresi:");
            if (pass === "5034") {
                isAdmin = true;
                document.getElementById('adminBadge').classList.remove('hidden');
                document.getElementById('adminControls').classList.remove('hidden');
                document.getElementById('adminDocControls').classList.remove('hidden');
                showToast("Admin Modu Aktif", "Değişiklik yapabilirsiniz.", "success");
                renderTable();
                renderYatirim();
            } else { alert("Hatalı şifre!"); }
        } else {
            isAdmin = false;
            document.getElementById('adminBadge').classList.add('hidden');
            document.getElementById('adminControls').classList.add('hidden');
            document.getElementById('adminDocControls').classList.add('hidden');
            showToast("İzleme Modu", "Admin yetkileri kapatıldı.", "info");
            renderTable();
            renderYatirim();
        }
    }
});

function setUnsavedState(state) {
    hasUnsavedChanges = state;
    localStorage.setItem('ihaleUnsavedChanges', String(state));
    localStorage.setItem('ihaleDurumListesi', JSON.stringify(durumListesi));
    updatePlanningSaveStatus();
    const topBtn = document.getElementById('saveBtn');
    const tableBtn = document.getElementById('tableSaveBtn');
    const alertBox = document.getElementById('unsavedAlert');
    
    if (state) {
        if(topBtn) { topBtn.classList.add('bg-red-600', 'animate-soft-blink'); topBtn.classList.remove('bg-indigo-600'); }
        if(tableBtn) { tableBtn.classList.remove('hidden'); tableBtn.classList.add('flex'); }
        alertBox.classList.remove('hidden');
    } else {
        if(topBtn) { topBtn.classList.remove('bg-red-600', 'animate-soft-blink'); topBtn.classList.add('bg-indigo-600'); }
        if(tableBtn) { tableBtn.classList.add('hidden'); tableBtn.classList.remove('flex'); }
        alertBox.classList.add('hidden');
    }
}

async function fetchFromGithub(isAuto = false) {
    if (isAuto && hasUnsavedChanges && data.length) {
        populateDurumFilter(); renderTable(); renderYatirim(); setUnsavedState(true);
        return;
    }
    try {
        if(!isAuto) showToast("Bağlanıyor...", "GitHub'dan veriler çekiliyor.", "info");
        
        // 1. Tablo Verisi
        const resData = await fetch(`https://api.github.com/repos/${_repo}/contents/${_path}?t=${new Date().getTime()}`, {
            headers: { 'Authorization': `Bearer ${_getToken()}`, 'Accept': 'application/vnd.github.v3+json' }, cache: 'no-store'
        });
        if (resData.status === 200) {
            const fileData = await resData.json();
            data = JSON.parse(decodeBase64(fileData.content));
            localStorage.setItem('ihaleData', JSON.stringify(data));
        }

        // 2. Durum Listesi
        const resDurum = await fetch(`https://api.github.com/repos/${_repo}/contents/${_durumlarPath}?t=${new Date().getTime()}`, {
            headers: { 'Authorization': `Bearer ${_getToken()}`, 'Accept': 'application/vnd.github.v3+json' }, cache: 'no-store'
        });
        if (resDurum.status === 200) {
            const fileDurum = await resDurum.json();
            durumListesi = JSON.parse(decodeBase64(fileDurum.content));
        } else {
            durumListesi = [...defaultDurumlar];
        }

        // 3. Yatırım Verisi (Firma Notları dahil)
        const resYatirim = await fetch(`https://api.github.com/repos/${_repo}/contents/${_yatirimPath}?t=${new Date().getTime()}`, {
            headers: { 'Authorization': `Bearer ${_getToken()}`, 'Accept': 'application/vnd.github.v3+json' }, cache: 'no-store'
        });
        if (resYatirim.status === 200) {
            const fileYatirim = await resYatirim.json();
            yatirimData = JSON.parse(decodeBase64(fileYatirim.content));
            normalizeFirmaNoteData();
            localStorage.setItem('yatirimData', JSON.stringify(yatirimData));
        }

        setUnsavedState(false);
        populateDurumFilter();
        renderTable();
        renderYatirim();
        if(!isAuto) showToast("Başarılı", "Veriler güncellendi.", "success");
    } catch (e) {
        if(!isAuto) showToast("Çevrimdışı Mod", "Güncel veriye ulaşılamadı. Yerel veri gösteriliyor.", "info");
        populateDurumFilter();
        renderTable();
        renderYatirim();
    }
}

async function githubApi(path, options = {}) {
    const res = await fetch(`https://api.github.com/repos/${_repo}/${path}`, {
        cache: 'no-store', ...options,
        headers: { 'Authorization': `Bearer ${_getToken()}`, 'Accept': 'application/vnd.github.v3+json', 'Content-Type': 'application/json' }
    });
    if (!res.ok) {
        const err = new Error(`GitHub isteği başarısız: ${path} (${res.status})`);
        err.status = res.status;
        throw err;
    }
    return res.json();
}

// Üç dosyayı tek commit ile kaydeder: ya hepsi yazılır ya hiçbiri.
async function commitFilesAtomically(files, message) {
    for (let attempt = 1; attempt <= 3; attempt++) {
        const ref = await githubApi(`git/ref/heads/${_branch}`);
        const parent = await githubApi(`git/commits/${ref.object.sha}`);
        const tree = await githubApi('git/trees', {
            method: 'POST',
            body: JSON.stringify({ base_tree: parent.tree.sha, tree: files.map(f => ({ path: f.path, mode: '100644', type: 'blob', content: f.content })) })
        });
        const commit = await githubApi('git/commits', {
            method: 'POST',
            body: JSON.stringify({ message, tree: tree.sha, parents: [ref.object.sha] })
        });
        try {
            await githubApi(`git/refs/heads/${_branch}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) });
            return;
        } catch (e) {
            // Arada başka bir kayıt geldiyse (fast-forward değil) yeniden dene
            if (e.status !== 422 || attempt === 3) throw e;
        }
    }
}

async function saveToGithub(isAuto = false) {
    if (githubSaveInProgress) return;
    githubSaveInProgress = true;
    try {
        if(!isAuto) showToast("Kaydediliyor...", "GitHub'a gönderiliyor.", "info");

        data.forEach((d, i) => d.sn = i + 1);
        const dataJson = JSON.stringify(data, null, 2);
        const durumJson = JSON.stringify(durumListesi, null, 2);
        const yatirimJson = JSON.stringify(yatirimData, null, 2);

        await commitFilesAtomically([
            { path: _path, content: dataJson },
            { path: _durumlarPath, content: durumJson },
            { path: _yatirimPath, content: yatirimJson }
        ], `Update Data - ${new Date().toLocaleString()}`);

        const changedWhileSaving = dataJson !== JSON.stringify(data, null, 2) || durumJson !== JSON.stringify(durumListesi, null, 2) || yatirimJson !== JSON.stringify(yatirimData, null, 2);
        setUnsavedState(changedWhileSaving);
        localStorage.setItem('ihaleData', JSON.stringify(data));
        renderTable();
        if(!isAuto) showToast("Kaydedildi", changedWhileSaving ? "Kayıt sırasında yeni değişiklik yapıldı. Son değişiklikler için tekrar kaydedin." : "Tüm veriler buluta başarıyla aktarıldı.", "success");
    } catch (e) {
        console.error("Kayıt Hatası:", e);
        if(!isAuto) showToast("Hata", "Buluta kaydedilemedi! Lütfen tekrar deneyin.", "error");
    } finally {
        githubSaveInProgress = false;
    }
}

// ====================== PERSONEL TESLİM PLANLAMASI ======================
const planningEndDate = '2027-08-10';
const planningLeadDays = 45;
const planningRegions = {
    region1: {label:'Anamur–Bozyazı', districts:['ANAMUR', 'BOZYAZI'], exportName:'Anamur_Bozyazi'},
    region2: {label:'Silifke–Gülnar–Aydıncık', districts:['SİLİFKE', 'GÜLNAR', 'AYDINCIK'], exportName:'Silifke_Gulnar_Aydincik'}
};
let activePlanningRegion = 'region1';
const planningFields = ['plan_personel_hedef', 'plan_personel_aciklama', 'plan_kesin_hedef', 'plan_mudur_degerlendirme'];
let planningInputUpdateInProgress = false;
let planningShowFirmaNotes = true;
let planningKesinSort = '';
let planningView = 'table'; // 'table' | 'monthly'

function getPlanningLimitDate() {
    const date = new Date(planningEndDate + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() - planningLeadDays);
    return date.toISOString().slice(0, 10);
}

function formatPlanningDate(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(value || '')) ? String(value).split('-').reverse().join('.') : '';
}

function hasPlanningAnnouncement(item) {
    const status = String(item.genel_durum || '').trim().toLocaleUpperCase('tr-TR');
    return !!(item.bilgilendirme_tarihi || item.kesin_aski_tarihi) || [
        'BİLGİLENDİRME İLANINDA', 'KOMİSYON AŞAMASINDA', 'KOMİSYON YAPILDI', 'KESİN ASKIDA',
        'KESİN ASKIDAN İNDİ. BEKLEMEDE', 'DEVİR YAPILDI', 'TESCİL AŞAMASINDA', 'TESCİLİ BİTTİ', 'İHALEDEN/PROGRAMDAN ÇIKARILDI'
    ].includes(status);
}

// Firmaya teslim ve sonrasındaki tüm durumlar teslim edilmiş sayılır (ilan aşamaları hasPlanningAnnouncement ile kapsanır)
const planningDeliveredStatuses = ['FİRMAYA TESLİM EDİLDİ', 'KROKİ/TUTANAK KONTROLÜ', 'ASKI İLANINA HAZIRLANIYOR'];
function isPlanningDelivered(item) {
    return planningDeliveredStatuses.includes(String(item.genel_durum || '').trim().toLocaleUpperCase('tr-TR')) || hasPlanningAnnouncement(item);
}

function getPlanningRegionData() {
    return data.filter(item => planningRegions[activePlanningRegion].districts.includes(String(item.ilce || '').trim().toLocaleUpperCase('tr-TR')));
}

function selectPlanningRegion(region) {
    if (!planningRegions[region] || activePlanningRegion === region) return;
    activePlanningRegion = region;
    document.getElementById('planningEngineer').value = '';
    document.getElementById('planningSearch').value = '';
    document.querySelector('#planningModal .planning-scroll').scrollTop = 0;
    renderPlanningModal();
}

function getPlanningRows() {
    const engineer = document.getElementById('planningEngineer')?.value || '';
    const scope = document.getElementById('planningScope')?.value || 'pending';
    const search = (document.getElementById('planningSearch')?.value || '').trim().toLocaleLowerCase('tr-TR');
    return getPlanningRegionData().filter(item =>
        (!engineer || item.muhendis === engineer) &&
        (scope === 'all' || !hasPlanningAnnouncement(item)) &&
        (!search || `${item.ilce || ''} ${item.mahalle || ''}`.toLocaleLowerCase('tr-TR').includes(search))
    ).sort((a, b) => comparePlanningKesinHedef(a, b) || String(a.muhendis || '').localeCompare(String(b.muhendis || ''), 'tr') || String(a.ilce || '').localeCompare(String(b.ilce || ''), 'tr') || String(a.mahalle || '').localeCompare(String(b.mahalle || ''), 'tr'));
}

// Kesin teslim hedefi sıralaması: '' (varsayılan) → 'asc' → 'desc'. Tarihi boş olanlar her iki yönde de sonda kalır.
function comparePlanningKesinHedef(a, b) {
    if (!planningKesinSort) return 0;
    const first = a.plan_kesin_hedef || '', second = b.plan_kesin_hedef || '';
    if (first === second) return 0;
    if (!first) return 1;
    if (!second) return -1;
    return (first < second ? -1 : 1) * (planningKesinSort === 'asc' ? 1 : -1);
}

function togglePlanningKesinSort() {
    planningKesinSort = planningKesinSort === '' ? 'asc' : planningKesinSort === 'asc' ? 'desc' : '';
    renderPlanningModal();
}

function updatePlanningSortHeader() {
    const button = document.getElementById('planningKesinSortBtn');
    if (!button) return;
    const labels = { '': 'Tarihe göre sırala (eskiden yeniye)', asc: 'Eskiden yeniye sıralı · yeniden eskiye çevir', desc: 'Yeniden eskiye sıralı · sıralamayı kaldır' };
    button.closest('th').setAttribute('aria-sort', planningKesinSort === 'asc' ? 'ascending' : planningKesinSort === 'desc' ? 'descending' : 'none');
    button.title = labels[planningKesinSort];
    button.querySelector('i').className = 'fas ' + (planningKesinSort === 'asc' ? 'fa-sort-up' : planningKesinSort === 'desc' ? 'fa-sort-down' : 'fa-sort');
}

function getPlanningNoteEntries(item) {
    const lines = getNoteLines(item.notlar);
    const states = getNoteCompletionStates(item, lines.length);
    const unitNotes = lines.map((text, index) => ({text, completed:states[index], source:'Birim notu', id:`unit-line-${item.sn}-${index}`}));
    const firmaNotes = (yatirimData.firmaNotKayitlari || []).filter(note => note.tur === 'birim' && String(note.birimSn) === String(item.sn))
        .map(note => ({text:note.text, completed:note.tamamlandi === true, source:'Firma notu', id:String(note.id), createdAt:note.createdAt || note.tarih || ''}));
    const noteDate = note => {
        // Tek haneli gün/ay da kabul edilir (ör. [5.11.2026]); aksi halde not tarihsiz sayılıp en sona düşer
        const match = String(note.text || '').match(/(?:^|\s)\[?(\d{1,2})\.(\d{1,2})\.(\d{4})\]?/);
        if (match) return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
        const iso = String(note.createdAt || '').match(/^(\d{4}-\d{2}-\d{2})/);
        return iso ? iso[1] : '9999-12-31';
    };
    return [...unitNotes, ...(planningShowFirmaNotes ? firmaNotes : [])]
        .sort((a, b) => noteDate(a).localeCompare(noteDate(b)));
}

function togglePlanningFirmaNotes() {
    planningShowFirmaNotes = !planningShowFirmaNotes;
    renderPlanningModal();
}

function getPlanningNotesText(item) {
    const entries = getPlanningNoteEntries(item);
    return [...entries.map(note => `${note.source}: ${note.text} — ${note.completed ? 'Tamamlandı (kayıt)' : 'Tamamlanmadı (kayıt)'}`)].join('\n');
}

function updatePlanningSaveStatus() {
    const status = document.getElementById('planningSaveStatus');
    if (!status) return;
    status.textContent = hasUnsavedChanges ? 'Değişiklikler bu tarayıcıda saklandı; ortak kayda aktarmak için Değişiklikleri Kaydet’e basın.' : 'Kaydedilmiş kayıtlar gösteriliyor.';
    status.style.color = hasUnsavedChanges ? '#b45309' : '#047857';
}

function openPlanningModal() {
    normalizeFirmaNoteData();
    document.getElementById('planningModal').classList.remove('hidden');
    renderPlanningModal();
}

function closePlanningModal() {
    document.getElementById('planningModal').classList.add('hidden');
    document.getElementById('planningOpenBtn')?.focus();
}

function showPlanningDatePicker(input) {
    if (typeof input.showPicker === 'function') {
        try { input.showPicker(); } catch (_) { /* Native calendar icon remains available. */ }
    }
}

function renderPlanningDateInput(item, field, label) {
    const value = String(item[field] || '');
    const late = value && value > getPlanningLimitDate();
    return `<input type="date" value="${escapeNoteHtml(value)}" aria-label="${escapeNoteHtml(item.mahalle + ' ' + label)}" data-planning-sn="${item.sn}" data-planning-field="${field}" class="${late ? 'planning-late' : ''}" onclick="showPlanningDatePicker(this)" onchange="updatePlanningValue(${item.sn}, '${field}', this.value)">${late ? '<div class="planning-late-message">45 günlük süre payının sonrasında.</div>' : ''}`;
}

function renderPlanningNotes(item) {
    const notes = getPlanningNoteEntries(item);
    const noteRows = notes.map(note => {
        const id = escapeNoteHtml(JSON.stringify(note.id));
        return `<div class="planning-note-row"><button onclick="toggleFirmaNoteComplete(${id})" class="${note.completed ? 'done' : ''}" aria-label="${note.completed ? 'Notu tamamlanmadı yap' : 'Notu tamamlandı yap'}" title="${note.completed ? 'Tamamlandı' : 'Tamamlanmadı'}">${note.completed ? '✓' : '○'}</button><div class="planning-note-text"><span class="planning-note-source">${note.source} · ${note.completed ? 'Tamamlandı' : 'Tamamlanmadı'}</span>${escapeNoteHtml(note.text)}</div><button onclick="editFirmaNote(${id})" aria-label="Notu düzenle"><i class="fas fa-pen"></i></button></div>`;
    }).join('');
    const latest = notes.slice(-1)[0];
    const latestBox = latest
        ? `<div class="planning-latest-note${latest.completed ? ' done' : ''}"><span class="planning-latest-label"><i class="fas fa-sticky-note"></i> En son not · ${escapeNoteHtml(latest.source)}${latest.completed ? ' · Tamamlandı' : ''}</span>${escapeNoteHtml(latest.text)}</div>`
        : '<div class="planning-latest-note empty">Henüz not yazılmamış.</div>';
    return `<div class="planning-notes">${latestBox}<details><summary>Tüm tarihli notlar (${notes.length})</summary>${noteRows || '<div class="planning-note-preview">Kayıtlı not yok.</div>'}<button class="planning-button" onclick="addPlanningNote(${item.sn})">+ Tarihli birim notu ekle</button></details></div>`;
}

function renderPlanningStatus(item) {
    return `<div class="planning-status">${createGenelDurumSelect(item.genel_durum, item.sn, 'genel_durum')}</div>`;
}

// Excel için: en son not ve tüm notların metni
function getPlanningLatestNoteText(item) {
    const latest = getPlanningNoteEntries(item).slice(-1)[0];
    return latest ? `${latest.text}${latest.completed ? ' (Tamamlandı)' : ''}` : '';
}

function renderPlanningModal() {
    const modal = document.getElementById('planningModal');
    if (!modal || modal.classList.contains('hidden')) return;
    document.getElementById('planningRegionSubtitle').textContent = planningRegions[activePlanningRegion].label;
    modal.querySelectorAll('[data-planning-region]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.planningRegion === activePlanningRegion)));
    const firmaToggle = document.getElementById('planningFirmaNotesToggle');
    firmaToggle.textContent = planningShowFirmaNotes ? 'Firma notlarını gizle' : 'Firma notlarını göster';
    firmaToggle.setAttribute('aria-pressed', String(!planningShowFirmaNotes));
    modal.querySelectorAll('[data-planning-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.planningView === planningView)));
    modal.classList.toggle('planning-monthly-mode', planningView === 'monthly');
    if (planningInputUpdateInProgress) {
        renderPlanningSummary(getPlanningRows());
        modal.querySelectorAll('input[data-planning-field]').forEach(input => {
            const late = !!input.value && input.value > getPlanningLimitDate();
            input.classList.toggle('planning-late', late);
            input.parentElement.querySelector('.planning-late-message')?.remove();
            if (late) {
                const warning = document.createElement('div');
                warning.className = 'planning-late-message'; warning.textContent = '45 günlük süre payının sonrasında.';
                input.after(warning);
            }
        });
        updatePlanningSaveStatus();
        return;
    }
    const scroll = modal.querySelector('.planning-scroll');
    const scrollTop = scroll.scrollTop, scrollLeft = scroll.scrollLeft;
    const openNotes = new Set([...modal.querySelectorAll('tr[data-planning-unit] details[open]')].map(details => details.closest('tr').dataset.planningUnit));
    const selector = document.getElementById('planningEngineer');
    const selected = selector.value;
    const engineers = [...new Set(getPlanningRegionData().map(item => item.muhendis).filter(Boolean))].sort((a,b) => a.localeCompare(b,'tr'));
    selector.innerHTML = '<option value="">Tüm mühendisler</option>' + engineers.map(name => `<option value="${escapeNoteHtml(name)}">${escapeNoteHtml(name)}</option>`).join('');
    selector.value = engineers.includes(selected) ? selected : '';
    updatePlanningSortHeader();
    const rows = getPlanningRows();
    renderPlanningSummary(rows);
    document.getElementById('planningTableBody').innerHTML = rows.length ? rows.map(item => `<tr data-planning-unit="${item.sn}"><td><strong>${escapeNoteHtml(item.muhendis || 'Atanmadı')}</strong><div class="planning-technician">Tekniker: ${escapeNoteHtml(item.tekniker || 'Atanmadı')}</div></td><td>${escapeNoteHtml(item.ilce)}</td><td><strong>${escapeNoteHtml(item.mahalle)}</strong>${String(item.genel_durum || '').trim() === 'FİRMAYA TESLİM EDİLDİ' ? '<div class="planning-delivered">Firma teslimi yapılmış; ilan bekliyor.</div>' : ''}</td><td>${renderPlanningStatus(item)}</td><td>${renderPlanningNotes(item)}</td><td class="staff">${renderPlanningDateInput(item,'plan_personel_hedef','personel teslim hedefi')}</td><td class="staff"><textarea rows="3" aria-label="${escapeNoteHtml(item.mahalle + ' personel açıklaması')}" data-planning-sn="${item.sn}" data-planning-field="plan_personel_aciklama" onchange="updatePlanningValue(${item.sn}, 'plan_personel_aciklama', this.value)">${escapeNoteHtml(item.plan_personel_aciklama || '')}</textarea></td><td class="manager">${renderPlanningDateInput(item,'plan_kesin_hedef','kesin teslim hedefi')}</td><td class="manager"><textarea rows="3" aria-label="${escapeNoteHtml(item.mahalle + ' müdür değerlendirmesi')}" data-planning-sn="${item.sn}" data-planning-field="plan_mudur_degerlendirme" onchange="updatePlanningValue(${item.sn}, 'plan_mudur_degerlendirme', this.value)">${escapeNoteHtml(item.plan_mudur_degerlendirme || '')}</textarea></td></tr>`).join('') : '<tr><td colspan="9" style="text-align:center;padding:40px;color:#64748b">Bu seçime uygun birim bulunamadı.</td></tr>';
    modal.querySelectorAll('tr[data-planning-unit]').forEach(row => { if (openNotes.has(row.dataset.planningUnit)) row.querySelector('details').open = true; });
    scroll.scrollTop = scrollTop; scroll.scrollLeft = scrollLeft;
    if (planningView === 'monthly') renderPlanningMonthly();
    updatePlanningSaveStatus();
}

function selectPlanningView(view) {
    if (!['table', 'monthly'].includes(view) || planningView === view) return;
    planningView = view;
    renderPlanningModal();
}

// Aylık takip verisi: kesin teslim hedefine göre ay ay gruplanmış birimler (ekran ve Excel ortak kullanır)
function getPlanningMonthlyData() {
    const engineer = document.getElementById('planningEngineer')?.value || '';
    const search = (document.getElementById('planningSearch')?.value || '').trim().toLocaleLowerCase('tr-TR');
    const units = getPlanningRegionData().filter(item =>
        (!engineer || item.muhendis === engineer) &&
        (!search || `${item.ilce || ''} ${item.mahalle || ''}`.toLocaleLowerCase('tr-TR').includes(search)));
    return summarizeMonthlyTargets(units);
}

function summarizeMonthlyTargets(units) {
    const withTarget = units.filter(item => /^\d{4}-\d{2}-\d{2}/.test(String(item.plan_kesin_hedef || '')));
    const now = new Date();
    const pad = value => String(value).padStart(2, '0');
    const currentMonth = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
    const todayKey = `${currentMonth}-${pad(now.getDate())}`;
    const hasTarget = item => /^\d{4}-\d{2}-\d{2}/.test(String(item.plan_kesin_hedef || ''));
    // Tarihi girilmemiş birim gecikmiş/bekliyor sayılmaz: teslim edildiyse 'done', değilse 'none'
    const stateOf = item => isPlanningDelivered(item) ? 'done' : !hasTarget(item) ? 'none' : item.plan_kesin_hedef.slice(0, 10) < todayKey ? 'late' : 'waiting';
    const groups = {};
    withTarget.forEach(item => { (groups[item.plan_kesin_hedef.slice(0, 7)] ||= []).push(item); });
    const months = Object.keys(groups).sort().map(key => {
        const items = groups[key].sort((a, b) => a.plan_kesin_hedef.localeCompare(b.plan_kesin_hedef) || String(a.ilce || '').localeCompare(String(b.ilce || ''), 'tr') || String(a.mahalle || '').localeCompare(String(b.mahalle || ''), 'tr'));
        const count = state => items.filter(item => stateOf(item) === state).length;
        return { key, label: new Date(`${key}-01T12:00:00`).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }), items, done: count('done'), late: count('late'), waiting: count('waiting') };
    });
    // Kesin hedefi girilmemiş birimler: ay olmadan, ilçe-mahalle sırasıyla tam liste
    const undated = units.filter(item => !hasTarget(item))
        .sort((a, b) => String(a.ilce || '').localeCompare(String(b.ilce || ''), 'tr') || String(a.mahalle || '').localeCompare(String(b.mahalle || ''), 'tr'));
    return { months, undated, undatedDone: undated.filter(isPlanningDelivered).length, currentMonth, stateOf };
}

// Aylık takip: kesin teslim hedefine göre ay ay ilçe, mahalle ve görevli personel
function renderPlanningMonthly() {
    const container = document.getElementById('planningMonthly');
    if (!container) return;
    const { months, undated, undatedDone, currentMonth, stateOf } = getPlanningMonthlyData();
    const head = '<thead><tr><th>Kesin hedef</th><th>İlçe</th><th>Mahalle</th><th>Mühendis</th><th>Tekniker</th><th>Durum</th><th>En son not</th></tr></thead>';
    const renderRows = items => items.map(item => {
            const state = stateOf(item);
            const delivered = state === 'done', isLate = state === 'late';
            const latestNote = getPlanningNoteEntries(item).slice(-1)[0];
            const icon = delivered ? 'fa-check-circle' : isLate ? 'fa-exclamation-circle' : state === 'none' ? 'fa-minus-circle' : 'fa-clock';
            const dateCell = state === 'none' || !item.plan_kesin_hedef ? '<span class="planning-month-nodate">—</span>' : formatPlanningDate(item.plan_kesin_hedef.slice(0, 10));
            const statusText = escapeNoteHtml(String(item.genel_durum || '').trim() || 'Durum girilmemiş');
            return `<tr class="${state}"><td class="planning-month-date">${dateCell}</td><td>${escapeNoteHtml(item.ilce || '')}</td><td><strong>${escapeNoteHtml(item.mahalle || '')}</strong></td><td>${escapeNoteHtml(item.muhendis || 'Atanmadı')}</td><td>${escapeNoteHtml(item.tekniker || 'Atanmadı')}</td><td><span class="planning-month-status ${state}"><i class="fas ${icon}"></i>${statusText}${isLate ? ' · gecikti' : ''}</span></td><td class="planning-month-note">${latestNote ? `<span class="planning-month-note-text${latestNote.completed ? ' done' : ''}">${escapeNoteHtml(latestNote.text)}</span>` : '<span class="planning-month-note-empty">Not yok</span>'}</td></tr>`;
        }).join('');
    const sections = months.map(({ key, label, items, done, late, waiting }) => {
        const rows = renderRows(items);
        const badges = `<span class="badge total">${items.length} birim</span>${done ? `<span class="badge done"><i class="fas fa-check"></i> ${done} teslim edildi</span>` : ''}${waiting ? `<span class="badge waiting">${waiting} bekliyor</span>` : ''}${late ? `<span class="badge late">${late} gecikti</span>` : ''}`;
        return `<section class="planning-month${key === currentMonth ? ' current' : ''}${key < currentMonth ? ' past' : ''}"><header><h4><i class="fas fa-calendar-alt"></i> ${escapeNoteHtml(label)}${key === currentMonth ? ' <span class="planning-month-now">Bu ay</span>' : ''}</h4><div class="planning-month-badges">${badges}</div></header><div class="planning-month-table-wrap"><table class="planning-month-table">${head}<tbody>${rows}</tbody></table></div></section>`;
    }).join('');
    const undatedSection = undated.length ? `<section class="planning-month undated"><header><h4><i class="fas fa-list"></i> Kesin teslim hedefi girilmemiş birimler</h4><div class="planning-month-badges"><span class="badge total">${undated.length} birim</span>${undatedDone ? `<span class="badge done"><i class="fas fa-check"></i> ${undatedDone} teslim edildi</span>` : ''}</div></header><div class="planning-month-table-wrap"><table class="planning-month-table">${head}<tbody>${renderRows(undated)}</tbody></table></div></section>` : '';
    container.innerHTML = (sections + undatedSection) || '<div class="planning-month-empty">Seçili bölge ve filtrelerde birim yok.</div>';
}

function renderPlanningSummary(rows) {
    const delivered = rows.filter(item => String(item.genel_durum || '').trim() === 'FİRMAYA TESLİM EDİLDİ').length;
    const personTargets = rows.filter(item => item.plan_personel_hedef).length;
    const managerTargets = rows.filter(item => item.plan_kesin_hedef).length;
    document.getElementById('planningLimitLabel').textContent = formatPlanningDate(getPlanningLimitDate());
    document.getElementById('planningSummary').innerHTML = `<span><strong>${rows.length}</strong> birim</span><span><strong>${personTargets}</strong> personel hedefi</span><span><strong>${managerTargets}</strong> kesin hedef</span><span><strong>${delivered}</strong> firmaya teslim edilmiş</span><span>26.06.2027 sonrasındaki hedefler kırmızı görünür.</span>`;
}

function updatePlanningValue(sn, field, value) {
    if (!planningFields.includes(field)) return;
    const text = String(value || '').trim();
    if (field.endsWith('_hedef') && text) {
        const parsed = new Date(text + 'T12:00:00Z');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,10) !== text) {
            showToast('Geçerli tarih seçin', 'Hedef tarihini takvimden seçin.', 'error');
            renderPlanningModal();
            return;
        }
    }
    planningInputUpdateInProgress = true;
    try { updateValue(Number(sn), field, text); }
    finally { planningInputUpdateInProgress = false; }
}

function addPlanningNote(sn) {
    const item = data.find(row => Number(row.sn) === Number(sn));
    if (!item) return;
    const value = prompt(`${item.mahalle} için yeni birim notu:`);
    if (!value || !value.trim()) return;
    const lines = getNoteLines(item.notlar);
    const states = getNoteCompletionStates(item, lines.length);
    const text = value.trim();
    lines.push(/^\[\d{2}\.\d{2}\.\d{4}\]/.test(text) ? text : `[${new Date().toLocaleDateString('tr-TR')}] ${text}`);
    states.push(false); item.notlar_tamamlandi = states;
    updateValue(Number(sn), 'notlar', lines.join('\n'));
}

function exportPlanningToExcel() {
    if (typeof XLSX === 'undefined') return showToast('Excel hazırlanamadı', 'Excel bileşeni yüklenemedi. Sayfayı yenileyip tekrar deneyin.', 'error');
    if (planningView === 'monthly') return exportPlanningMonthlyToExcel();
    normalizeFirmaNoteData();
    const rows = getPlanningRows();
    const engineer = document.getElementById('planningEngineer').value || 'Tüm mühendisler';
    const scope = document.getElementById('planningScope').selectedOptions[0].textContent;
    const excelDate = value => value ? new Date(value + 'T00:00:00') : null;
    const content = [
        ['MRS-ANM II · Personel Teslim Planı'],
        [`${planningRegions[activePlanningRegion].label} | ${engineer} | ${scope} | ${new Date().toLocaleDateString('tr-TR')}`],
        [`İhale bitişi: ${formatPlanningDate(planningEndDate)} | 45 gün önce: ${formatPlanningDate(getPlanningLimitDate())}`],
        ['Personel hedefleri öneridir. Kesin hedef müdür değerlendirmesinden sonra belirlenir.'],
        [],
        ['Mühendis / Tekniker','İlçe','Birim','Durum','En son not','Tüm tarihli notlar','Personel teslim hedefi','Personel açıklaması','Kesin teslim hedefi','Müdür değerlendirmesi'],
        ...rows.map(item => [`${item.muhendis || 'Atanmadı'}\nTekniker: ${item.tekniker || 'Atanmadı'}`, item.ilce || '', item.mahalle || '', item.genel_durum || 'HERHANGİ BİRŞEY YAPILMADI', getPlanningLatestNoteText(item), getPlanningNotesText(item), excelDate(item.plan_personel_hedef), item.plan_personel_aciklama || '', excelDate(item.plan_kesin_hedef), item.plan_mudur_degerlendirme || ''])
    ];
    const sheet = XLSX.utils.aoa_to_sheet(content, {cellDates:true,dateNF:'dd/mm/yyyy'});
    sheet['!cols'] = [25,13,25,24,45,70,21,35,21,35].map(wch => ({wch}));
    sheet['!merges'] = [0,1,2,3].map(r => ({s:{r,c:0},e:{r,c:9}}));
    sheet['!rows'] = [{hpt:28},{hpt:24},{hpt:24},{hpt:24},{hpt:12},{hpt:28}];
    if (rows.length) sheet['!autofilter'] = {ref:`A6:J${content.length}`};
    const fill = rgb => ({patternType:'solid', fgColor:{rgb}});
    for (let r = 0; r < content.length; r++) {
        if (r >= 6) sheet['!rows'][r] = {hpt:Math.min(120, Math.max(42, 14 * Math.min(7, getPlanningNoteEntries(rows[r - 6]).length + 2)))};
        for (let c = 0; c < 10; c++) {
            const ref = XLSX.utils.encode_cell({r,c});
            const cell = sheet[ref];
            if (!cell) continue;
            const header = r === 5;
            const background = r < 5 ? (r === 4 ? 'FFFFFF' : '173B62') : header ? (c === 6 || c === 7 ? '997117' : c >= 8 ? '356C9C' : '173B62') : (c === 6 || c === 7 ? 'FFF5D4' : c >= 8 ? 'EDF4FD' : r % 2 ? 'F8FAFC' : 'FFFFFF');
            cell.s = {
                fill:fill(background),
                font:{name:'Aptos',sz:r === 0 ? 16 : header ? 11 : 10,bold:r < 6 || (r >= 6 && (c === 2 || c === 3)),color:{rgb:r < 4 || header ? 'FFFFFF' : '334155'}},
                alignment:{vertical:'top',wrapText:true},
                border:r >= 5 ? {bottom:{style:'thin',color:{rgb:'E2E8F0'}}} : {}
            };
            if (r >= 6 && (c === 6 || c === 8) && cell.t === 'd') {
                cell.z = 'dd.mm.yyyy';
                if (cell.v.toISOString().slice(0,10) > getPlanningLimitDate()) cell.s = {...cell.s,fill:fill('FEE2E2'),font:{...cell.s.font,color:{rgb:'991B1B'}}};
            }
        }
    }
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook,sheet,'Personel Teslim Planı');
    XLSX.writeFile(workbook,`MRS_ANM_II_Planlama_${planningRegions[activePlanningRegion].exportName}_${new Date().toLocaleDateString('tr-TR').replace(/\./g,'-')}.xlsx`);
}

// Aylık Takip görünümünün Excel çıktısı: her ay için başlık + birim satırları
function exportPlanningMonthlyToExcel() {
    const { months, undated, undatedDone, currentMonth, stateOf } = getPlanningMonthlyData();
    if (!months.length && !undated.length) return showToast('Excel hazırlanamadı', 'Seçili bölge ve filtrelerde birim yok.', 'error');
    const engineer = document.getElementById('planningEngineer').value || 'Tüm mühendisler';
    const statusLabel = item => {
        const status = String(item.genel_durum || '').trim() || 'Durum girilmemiş';
        return stateOf(item) === 'done' ? `✓ ${status}` : stateOf(item) === 'late' ? `${status} · GECİKTİ` : status;
    };
    const content = [
        ['MRS-ANM II · Personel Teslim Planı · Aylık Takip'],
        [`${planningRegions[activePlanningRegion].label} | ${engineer} | ${new Date().toLocaleDateString('tr-TR')}`],
        [`Kesin teslim hedefine göre gruplanmıştır. Yeşil: firmaya teslim edildi veya ileri aşamada · Kırmızı: hedef tarihi geçti${undated.length ? ` · Kesin hedefi girilmemiş ${undated.length} birim en altta ayrı listelenmiştir.` : ''}`],
        []
    ];
    const rowKinds = ['title', 'subtitle', 'subtitle', 'blank'];
    months.forEach(month => {
        const counts = [`${month.items.length} birim`, month.done && `${month.done} teslim edildi`, month.waiting && `${month.waiting} bekliyor`, month.late && `${month.late} gecikti`].filter(Boolean).join(' · ');
        content.push([`${month.label.toLocaleUpperCase('tr-TR')}${month.key === currentMonth ? ' (BU AY)' : ''}  —  ${counts}`]); rowKinds.push('month');
        content.push(['Kesin hedef', 'İlçe', 'Mahalle', 'Mühendis', 'Tekniker', 'Durum', 'En son not']); rowKinds.push('header');
        month.items.forEach(item => {
            content.push([new Date(item.plan_kesin_hedef.slice(0, 10) + 'T00:00:00'), item.ilce || '', item.mahalle || '', item.muhendis || 'Atanmadı', item.tekniker || 'Atanmadı', statusLabel(item), getPlanningLatestNoteText(item)]);
            rowKinds.push(stateOf(item));
        });
        content.push([]); rowKinds.push('blank');
    });
    if (undated.length) {
        content.push([`KESİN TESLİM HEDEFİ GİRİLMEMİŞ BİRİMLER  —  ${undated.length} birim${undatedDone ? ` · ${undatedDone} teslim edildi` : ''}`]); rowKinds.push('month');
        content.push(['Kesin hedef', 'İlçe', 'Mahalle', 'Mühendis', 'Tekniker', 'Durum', 'En son not']); rowKinds.push('header');
        undated.forEach(item => {
            content.push(['—', item.ilce || '', item.mahalle || '', item.muhendis || 'Atanmadı', item.tekniker || 'Atanmadı', statusLabel(item), getPlanningLatestNoteText(item)]);
            rowKinds.push(stateOf(item));
        });
    }
    const sheet = XLSX.utils.aoa_to_sheet(content, {cellDates:true,dateNF:'dd/mm/yyyy'});
    sheet['!cols'] = [14,14,24,24,24,40,60].map(wch => ({wch}));
    sheet['!merges'] = [];
    sheet['!rows'] = [];
    const fill = rgb => ({patternType:'solid', fgColor:{rgb}});
    const rowFills = { done:'ECFDF5', late:'FEF2F2', waiting:'FFFFFF', none:'FFFFFF' };
    const statusColors = { done:'047857', late:'B91C1C', waiting:'1E40AF', none:'475569' };
    content.forEach((row, r) => {
        const kind = rowKinds[r];
        if (['title','subtitle','month'].includes(kind)) sheet['!merges'].push({s:{r,c:0},e:{r,c:6}});
        sheet['!rows'][r] = {hpt: kind === 'title' ? 28 : kind === 'month' ? 24 : kind === 'blank' ? 10 : rowFills[kind] ? 32 : 20};
        for (let c = 0; c < 7; c++) {
            const ref = XLSX.utils.encode_cell({r,c});
            const cell = sheet[ref];
            if (!cell) continue;
            const base = {font:{name:'Aptos',sz:10,color:{rgb:'334155'}},alignment:{vertical:'center',wrapText:true},border:{bottom:{style:'thin',color:{rgb:'E2E8F0'}}}};
            if (kind === 'title') cell.s = {...base, fill:fill('173B62'), font:{name:'Aptos',sz:16,bold:true,color:{rgb:'FFFFFF'}}};
            else if (kind === 'subtitle') cell.s = {...base, fill:fill('173B62'), font:{name:'Aptos',sz:10,color:{rgb:'FFFFFF'}}};
            else if (kind === 'month') cell.s = {...base, fill:fill('356C9C'), font:{name:'Aptos',sz:12,bold:true,color:{rgb:'FFFFFF'}}};
            else if (kind === 'header') cell.s = {...base, fill:fill('EDF4FD'), font:{name:'Aptos',sz:10,bold:true,color:{rgb:'173B62'}}};
            else if (rowFills[kind]) {
                cell.s = {...base, fill:fill(rowFills[kind]), font:{name:'Aptos',sz:10,bold:c === 2 || c === 5,color:{rgb:c === 5 ? statusColors[kind] : '334155'}}};
                if (c === 0 && cell.t === 'd') cell.z = 'dd.mm.yyyy';
            }
        }
    });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook,sheet,'Aylık Takip');
    XLSX.writeFile(workbook,`MRS_ANM_II_Aylik_Takip_${planningRegions[activePlanningRegion].exportName}_${new Date().toLocaleDateString('tr-TR').replace(/\./g,'-')}.xlsx`);
}

document.addEventListener('keydown', event => { if (event.key === 'Escape' && !document.getElementById('planningModal').classList.contains('hidden')) closePlanningModal(); });

// ====================== NOT MODALI VE RAPORU ======================
function openNoteModal(sn) {
    currentNoteSn = sn;
    const item = data.find(d => d.sn === sn);
    document.getElementById('noteTextarea').value = item.notlar || '';
    document.getElementById('unitNoteChoice').value = '';
    document.getElementById('unitNoteManual').value = '';
    document.getElementById('unitNoteDate').value = new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Istanbul'});
    updateUnitNoteChoice();
    renderNoteChecklist();
    document.getElementById('noteModal').classList.remove('hidden');
}

function updateUnitNoteChoice() {
    const choice = document.getElementById('unitNoteChoice').value;
    document.getElementById('unitNoteEntry').classList.toggle('hidden', !choice);
    document.getElementById('unitNoteManual').classList.toggle('hidden', choice !== 'manuel');
    if (choice && !document.getElementById('unitNoteDate').value) {
        document.getElementById('unitNoteDate').value = new Date().toLocaleDateString('sv-SE', {timeZone:'Europe/Istanbul'});
    }
}

function addSelectedUnitNote() {
    const choice = document.getElementById('unitNoteChoice').value;
    const text = (choice === 'manuel' ? document.getElementById('unitNoteManual').value : choice).trim();
    const date = document.getElementById('unitNoteDate').value;
    if (!text || !date) return showToast('Eksik not', 'Durum, açıklama ve tarihi kontrol edin.', 'error');
    const parsed = new Date(date + 'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0,10) !== date) {
        return showToast('Geçersiz tarih', 'Takvimden geçerli bir tarih seçin.', 'error');
    }
    const textarea = document.getElementById('noteTextarea');
    const formatted = date.split('-').reverse().join('.');
    textarea.value = [...getNoteLines(textarea.value), `[${formatted}] ${text.replace(/\s*\n+\s*/g, ' ')}`].join('\n');
    document.getElementById('unitNoteChoice').value = '';
    document.getElementById('unitNoteManual').value = '';
    updateUnitNoteChoice();
    renderNoteChecklist();
}

function closeNoteModal() {
    document.getElementById('noteModal').classList.add('hidden');
    currentNoteSn = null;
}

function saveNote() {
    if (currentNoteSn === null) return;
    const textarea = document.getElementById('noteTextarea');
    const item = data.find(d => d.sn === currentNoteSn);
    if (item) item.notlar_tamamlandi = getNoteCompletionStates(item, getNoteLines(textarea.value).length);
    updateValue(currentNoteSn, 'notlar', textarea.value);
    closeNoteModal();
}

function getNoteLines(text) {
    return String(text || '').split('\n').map(line => line.trim()).filter(Boolean);
}

function getNoteCompletionStates(item, lineCount) {
    if (Array.isArray(item.notlar_tamamlandi)) {
        return Array.from({ length: lineCount }, (_, index) => item.notlar_tamamlandi[index] === true);
    }
    return item.notlar_tamamlandi === true ? Array(lineCount).fill(true) : Array(lineCount).fill(false);
}

function escapeNoteHtml(value) {
    return String(value || '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
}

function renderNoteChecklist() {
    const container = document.getElementById('noteChecklist');
    if (!container || currentNoteSn === null) return;
    const item = data.find(d => d.sn === currentNoteSn);
    const lines = getNoteLines(document.getElementById('noteTextarea').value);
    const states = getNoteCompletionStates(item || {}, lines.length);
    container.innerHTML = lines.length ? `<div class="text-[10px] font-bold text-slate-400 uppercase mb-1">Not satırlarını tek tek tamamla</div>${lines.map((line, index) => `<div class="flex items-center gap-2 p-2 rounded-lg border ${states[index] ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white border-slate-200'}"><button onclick="toggleNoteLineComplete(${currentNoteSn}, ${index})" class="w-6 h-6 rounded border flex items-center justify-center ${states[index] ? 'bg-emerald-100 text-emerald-600 border-emerald-300' : 'bg-white text-slate-300 border-slate-300'}"><i class="fas fa-check text-[10px]"></i></button><span class="text-xs text-slate-700 ${states[index] ? 'line-through' : ''}">${escapeNoteHtml(line)}</span></div>`).join('')}` : '<div class="text-[11px] text-slate-400">Not satırı eklediğinizde burada tamamlanma kutusu görünür.</div>';
}

function toggleNoteLineComplete(sn, index) {
    const item = data.find(d => d.sn === sn);
    if (!item) return;
    const textarea = document.getElementById('noteTextarea');
    if (currentNoteSn === sn && textarea) item.notlar = textarea.value;
    const lines = getNoteLines(item.notlar);
    const states = getNoteCompletionStates(item, lines.length);
    if (index < states.length) states[index] = !states[index];
    item.notlar_tamamlandi = states;
    localStorage.setItem('ihaleData', JSON.stringify(data));
    setUnsavedState(true);
    renderTable();
    generateNotesReport();
    renderNoteChecklist();
}

function insertDateToNote() {
    const textarea = document.getElementById('noteTextarea');
    const today = new Date().toLocaleDateString('tr-TR');
    const dateStr = `[${today}] `;
    
    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const text = textarea.value;
    
    textarea.value = text.substring(0, startPos) + dateStr + text.substring(endPos);
    textarea.selectionStart = textarea.selectionEnd = startPos + dateStr.length;
    textarea.focus();
}

function openNotesReportModal() {
    normalizeFirmaNoteData();
    populateFirmaNoteUnits();
    renderFirmaNotesPreview();
    renderFirmaAllNotes();
    generateNotesReport();
    document.getElementById('notesReportModal').classList.remove('hidden');
}

function closeNotesReportModal() {
    document.getElementById('notesReportModal').classList.add('hidden');
}

function getRegionFilteredData() {
    if (!Array.isArray(activeRegionFilter) || activeRegionFilter.length === 0) return data;

    const selectedDistricts = new Set(
        activeRegionFilter.map(district => String(district).trim().toLocaleUpperCase('tr-TR'))
    );

    return data.filter(item => selectedDistricts.has(
        String(item.ilce || '').trim().toLocaleUpperCase('tr-TR')
    ));
}

function openManagerNotesReportModal() {
    normalizeFirmaNoteData();
    prepareOverview();
    populateManagerNoteUnits();
    updateManagerNoteScope();
    closeManagerNoteForm();
    generateManagerNotesReport();
    document.getElementById('managerNotesReportModal').classList.remove('hidden');
}

function closeManagerNotesReportModal() {
    document.getElementById('managerNotesReportModal').classList.add('hidden');
}

function populateManagerNoteUnits() {
    const select = document.getElementById('managerNoteUnit');
    const previousValue = select.value;
    select.innerHTML = getRegionFilteredData().map(item => `<option value="${escapeNoteHtml(item.sn)}">${escapeNoteHtml(item.ilce || '')} — ${escapeNoteHtml(item.mahalle || '')}</option>`).join('');
    if (Array.from(select.options).some(option => option.value === previousValue)) select.value = previousValue;
}

function updateManagerNoteScope() {
    const isGeneral = document.getElementById('managerNoteScope').value === 'firma-genel';
    document.getElementById('managerNoteUnitLabel').classList.toggle('hidden', isGeneral);
    document.getElementById('managerNoteUnit').disabled = isGeneral;
}

function openManagerNoteForm(scope, sn) {
    populateManagerNoteUnits();
    if (scope) document.getElementById('managerNoteScope').value = scope;
    if (sn !== undefined) document.getElementById('managerNoteUnit').value = String(sn);
    const date = document.getElementById('managerNoteDate');
    if (!date.value) date.value = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
    updateManagerNoteScope();
    document.getElementById('managerNoteForm').classList.remove('hidden');
    document.getElementById('managerNoteText').focus();
}

function closeManagerNoteForm() {
    document.getElementById('managerNoteForm').classList.add('hidden');
}

function refreshManagerNotesReport() {
    const modal = document.getElementById('managerNotesReportModal');
    if (modal && !modal.classList.contains('hidden')) generateManagerNotesReport();
}

function addManagerNote() {
    const scope = document.getElementById('managerNoteScope').value;
    const sn = document.getElementById('managerNoteUnit').value;
    const date = document.getElementById('managerNoteDate').value;
    const text = document.getElementById('managerNoteText').value.trim();
    if (!text || !date) return showToast('Eksik bilgi', 'Not ve tarih girin.', 'error');
    const parsedDate = new Date(date + 'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
        return showToast('Geçersiz tarih', 'Takvimden geçerli bir tarih seçin.', 'error');
    }
    const unit = getRegionFilteredData().find(item => String(item.sn) === sn);
    if (scope !== 'firma-genel' && !unit) return showToast('Eksik bilgi', 'Not eklenecek birimi seçin.', 'error');
    const datePrefix = `[${date.split('-').reverse().join('.')}] `;
    if (scope === 'birim') {
        const lines = getNoteLines(unit.notlar);
        const states = getNoteCompletionStates(unit, lines.length);
        const newLines = getNoteLines(text).map(line => datePrefix + line);
        unit.notlar_tamamlandi = [...states, ...newLines.map(() => false)];
        updateValue(unit.sn, 'notlar', [...lines, ...newLines].join('\n'));
    } else {
        normalizeFirmaNoteData();
        yatirimData.firmaNotKayitlari.push({ id: crypto.randomUUID(), tur: scope === 'firma-birim' ? 'birim' : 'genel', birimSn: scope === 'firma-birim' ? sn : null, text: datePrefix + text, tamamlandi: false, createdAt: new Date().toISOString() });
        localStorage.setItem('yatirimData', JSON.stringify(yatirimData));
        setUnsavedState(true);
    }
    document.getElementById('managerNoteText').value = '';
    generateNotesReport();
    renderFirmaNotesPreview();
    renderFirmaAllNotes();
    showToast('Not eklendi', 'Değişiklikleri buluta göndermek için Kaydet düğmesini kullanın.', 'success');
}

function renderManagerNoteActions(id) {
    const argument = escapeNoteHtml(JSON.stringify(String(id)));
    return `<span class="manager-note-controls flex gap-1 shrink-0"><button onclick="editFirmaNote(${argument})" class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100" title="Notu düzenle" aria-label="Notu düzenle"><i class="fas fa-pen text-[10px]"></i></button><button onclick="deleteFirmaNote(${argument})" class="w-7 h-7 rounded-lg bg-red-50 text-red-600 hover:bg-red-100" title="Notu sil" aria-label="Notu sil"><i class="fas fa-trash text-[10px]"></i></button></span>`;
}

function generateManagerNotesReport() {
    const container = document.getElementById('managerNotesReportPrintable');
    if (!container) return;

    normalizeFirmaNoteData();
    const hideCompleted = document.getElementById('managerHideCompleted')?.checked === true;
    const search = overviewSearch.value.trim().toLocaleLowerCase('tr-TR');
    const reportData = getRegionFilteredData().filter(item =>
        [item.ilce, item.mahalle, item.muhendis, item.tekniker].join(' ').toLocaleLowerCase('tr-TR').includes(search));
    const reportUnitSns = new Set(reportData.map(item => String(item.sn)));
    const latestOnly = document.getElementById('managerLatestOnly').checked;
    const sortedFirmaNotes = [...(yatirimData.firmaNotKayitlari || [])]
        .filter(note => note.tur === 'birim' ? reportUnitSns.has(String(note.birimSn)) : !search)
        .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const firmaNotes = latestOnly
        ? Array.from(new Map(sortedFirmaNotes.map(note => [
            note.tur === 'birim' ? `birim-${note.birimSn}` : 'genel', note
        ])).values())
        : sortedFirmaNotes;

    const unitNotes = reportData.map(item => {
        const lines = getNoteLines(item.notlar);
        const states = getNoteCompletionStates(item, lines.length);
        // Düzenleme ve silme için asıl satır numarasını koru.
        const rows = lines.map((line, index) => ({ line, index, done: states[index] }));
        return { item, rows: latestOnly ? rows.slice(-1) : rows };
    }).filter(group => group.rows.length)
        .sort(({ item: a }, { item: b }) => `${a.ilce || ''}-${a.mahalle || ''}`.localeCompare(`${b.ilce || ''}-${b.mahalle || ''}`, 'tr'));
    const visibleUnitNotes = unitNotes.filter(({ rows }) => !hideCompleted || rows.some(row => !row.done));
    const totalUnitLines = unitNotes.reduce((total, group) => total + group.rows.length, 0);
    const completedUnitLines = unitNotes.reduce((total, group) => total + group.rows.filter(row => row.done).length, 0);
    const completedFirmaNotes = firmaNotes.filter(note => note.tamamlandi).length;
    const totalNotes = totalUnitLines + firmaNotes.length;
    const completedNotes = completedUnitLines + completedFirmaNotes;
    const pendingNotes = totalNotes - completedNotes;
    const reportDate = new Date().toLocaleDateString('tr-TR');
    const reportScope = !activeRegionFilter
        ? 'Tüm bölgeler'
        : activeRegionFilter.includes('ANAMUR')
            ? 'Anamur - Bozyazı Bölgesi'
            : 'Silifke - Gülnar - Aydıncık Bölgesi';

    const statusBadge = (isComplete) => isComplete
        ? '<span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-1 text-[10px] font-black"><i class="fas fa-check"></i> Tamamlandı</span>'
        : '<span class="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-700 border border-amber-200 px-2 py-1 text-[10px] font-black"><i class="fas fa-clock"></i> Bekliyor</span>';
    const formatText = (text) => escapeNoteHtml(text || '').replace(/\n/g, '<br>');
    const firmaGeneralNotes = firmaNotes.filter(note => note.tur !== 'birim' && (!hideCompleted || !note.tamamlandi));
    const firmaUnitNotes = firmaNotes.filter(note => note.tur === 'birim' && (!hideCompleted || !note.tamamlandi));
    const firmaUnitNoteGroups = Array.from(firmaUnitNotes.reduce((groups, note) => {
        const key = String(note.birimSn || 'bilinmeyen');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(note);
        return groups;
    }, new Map()).entries()).sort(([firstSn], [secondSn]) => {
        const firstUnit = data.find(item => String(item.sn) === firstSn);
        const secondUnit = data.find(item => String(item.sn) === secondSn);
        return `${firstUnit?.ilce || ''}-${firstUnit?.mahalle || ''}`.localeCompare(`${secondUnit?.ilce || ''}-${secondUnit?.mahalle || ''}`, 'tr');
    });

    const renderFirmaCard = (note, index) => {
        return `<div class="manager-notes-pdf-card bg-white border border-slate-200 rounded-lg p-3 shadow-sm" style="break-inside: avoid; page-break-inside: avoid;">
            <div class="flex items-start justify-between gap-2 mb-1"><div><div class="text-[10px] uppercase tracking-wider font-black text-indigo-600">Genel Firma Notu</div><div class="text-[10px] text-slate-400 font-bold mt-0.5">${getFirmaNoteDate(note.text) || 'Tarihsiz'} · Firma notu ${index + 1}</div></div><div class="flex flex-wrap justify-end items-center gap-2">${statusBadge(note.tamamlandi)}${renderManagerNoteActions(note.id)}</div></div>
            <div class="text-[12px] leading-snug font-medium ${note.tamamlandi ? 'text-slate-400 line-through' : 'text-slate-700'}">${formatText(note.text)}</div>
        </div>`;
    };

    const renderFirmaUnitCard = ([unitSn, notes]) => {
        const unit = data.find(item => String(item.sn) === String(unitSn));
        const label = unit ? `${escapeNoteHtml(unit.ilce || 'Birim')} - ${escapeNoteHtml(unit.mahalle || '')}` : 'Birim bilgisi bulunamadı';
        const completed = notes.filter(note => note.tamamlandi).length;
        const unitMeta = unit ? `<div class="flex flex-wrap gap-1.5 text-[10px] font-bold mt-2"><span class="rounded-md bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-1">22-A: ${unit.yirmi_iki_a || 0}</span><span class="rounded-md bg-blue-50 border border-blue-100 text-blue-700 px-2 py-1"><i class="fas fa-user-tie mr-1"></i>Müh: ${escapeNoteHtml(unit.muhendis || 'Atanmadı')}</span><span class="rounded-md bg-purple-50 border border-purple-100 text-purple-700 px-2 py-1"><i class="fas fa-tools mr-1"></i>Tek: ${escapeNoteHtml(unit.tekniker || 'Atanmadı')}</span></div>` : '';
        const noteRows = notes.map((note) => `<div class="py-2 ${note === notes[notes.length - 1] ? '' : 'border-b border-slate-100'}"><div class="flex items-start justify-between gap-2 mb-1"><span class="text-[10px] text-slate-400 font-bold">${getFirmaNoteDate(note.text) || 'Tarihsiz'}</span><div class="flex flex-wrap justify-end items-center gap-2">${statusBadge(note.tamamlandi)}${renderManagerNoteActions(note.id)}</div></div><div class="text-[12px] leading-snug font-medium ${note.tamamlandi ? 'text-slate-400 line-through' : 'text-slate-700'}">${formatText(note.text)}</div></div>`).join('');
        return `<div class="manager-notes-pdf-card bg-white border border-slate-200 rounded-lg p-3 shadow-sm" style="break-inside: avoid; page-break-inside: avoid;"><div class="border-b border-slate-100 pb-2"><div class="flex items-start justify-between gap-2"><div><h4 class="font-extrabold text-sm text-slate-800">${label}</h4></div><span class="text-[10px] font-black rounded-md bg-violet-50 text-violet-700 border border-violet-100 px-2 py-1">${completed}/${notes.length} tamamlandı</span></div>${unitMeta}</div>${noteRows}</div>`;
    };

    const renderUnitCard = ({ item, rows }) => {
        const visibleLines = rows.filter(row => !hideCompleted || !row.done);
        const lineItems = visibleLines.map(({ line, index, done }) => `<li class="flex items-start gap-2"><span class="mt-0.5 w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${done ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}"><i class="fas ${done ? 'fa-check' : 'fa-clock'} text-[8px]"></i></span><span class="flex-1 min-w-0 break-words ${done ? 'text-slate-400 line-through' : 'text-slate-700'}">${escapeNoteHtml(line)}</span>${renderManagerNoteActions(`unit-line-${item.sn}-${index}`)}</li>`).join('');
        const completed = rows.filter(row => row.done).length;
        return `<div class="manager-notes-pdf-card bg-white border border-slate-200 rounded-lg p-3 shadow-sm" style="break-inside: avoid; page-break-inside: avoid;">
            <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-slate-100 pb-2 mb-2"><div><div class="text-[10px] uppercase tracking-wider font-black text-blue-600">${escapeNoteHtml(item.ilce || 'İlçe bilgisi yok')}</div><h4 class="font-extrabold text-sm text-slate-800 mt-0.5">${escapeNoteHtml(item.mahalle || 'Mahalle bilgisi yok')}</h4><div class="flex flex-wrap gap-1.5 text-[10px] font-bold mt-2"><span class="rounded-md bg-blue-50 border border-blue-100 text-blue-700 px-2 py-1"><i class="fas fa-user-tie mr-1"></i>Müh: ${escapeNoteHtml(item.muhendis || 'Atanmadı')}</span><span class="rounded-md bg-purple-50 border border-purple-100 text-purple-700 px-2 py-1"><i class="fas fa-tools mr-1"></i>Tek: ${escapeNoteHtml(item.tekniker || 'Atanmadı')}</span></div></div><div class="flex flex-wrap gap-1.5 text-[10px] font-bold"><span class="rounded-md bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-1">22-A: ${item.yirmi_iki_a || 0}</span><span class="rounded-md bg-slate-50 border border-slate-200 text-slate-600 px-2 py-1">${completed}/${rows.length} tamamlandı</span></div></div>
            <ul class="space-y-1.5 text-[12px] leading-snug font-medium">${lineItems}</ul><button onclick="openManagerNoteForm('birim', ${item.sn})" class="manager-note-controls mt-3 text-xs font-bold text-blue-600 hover:text-blue-800"><i class="fas fa-plus mr-1"></i>Birim notu ekle</button>
        </div>`;
    };

    const empty = (message) => `<div class="manager-notes-pdf-card bg-white rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-xs font-medium text-slate-400" style="break-inside: avoid; page-break-inside: avoid;">${message}</div>`;
    container.innerHTML = `
        ${renderDeliveryOverview(reportData, reportScope, reportDate, visibleUnitNotes, firmaUnitNotes, hideCompleted)}
        <h3 class="text-lg font-black text-slate-800 mb-3">${latestOnly ? 'Son notlar' : 'Tüm notlar'}${hideCompleted ? ' · Yalnızca bekleyenler' : ''}</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-7 manager-notes-pdf-card" style="break-inside: avoid; page-break-inside: avoid;"><div class="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-center"><div class="text-[10px] font-bold uppercase text-indigo-700">Toplam Not</div><div class="text-2xl font-black text-indigo-800 mt-1">${totalNotes}</div></div><div class="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center"><div class="text-[10px] font-bold uppercase text-emerald-700">Tamamlanan</div><div class="text-2xl font-black text-emerald-800 mt-1">${completedNotes}</div></div><div class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center"><div class="text-[10px] font-bold uppercase text-amber-700">Bekleyen</div><div class="text-2xl font-black text-amber-800 mt-1">${pendingNotes}</div></div><div class="rounded-xl border border-blue-200 bg-blue-50 p-3 text-center"><div class="text-[10px] font-bold uppercase text-blue-700">Notlu Birim</div><div class="text-2xl font-black text-blue-800 mt-1">${unitNotes.length}</div></div></div>
        <section class="manager-notes-section mb-6"><h3 class="text-xs font-black tracking-widest text-slate-400 uppercase mb-3"><i class="fas fa-building text-indigo-500 mr-1"></i> Firma Genel Notları</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-3">${firmaGeneralNotes.length ? firmaGeneralNotes.map(renderFirmaCard).join('') : empty('Genel firma notu bulunmuyor.')}</div></section>
        <section class="manager-notes-section mb-6"><h3 class="text-xs font-black tracking-widest text-slate-400 uppercase mb-3"><i class="fas fa-briefcase text-violet-500 mr-1"></i> Firmaya Ait Birim Notları</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-3">${firmaUnitNoteGroups.length ? firmaUnitNoteGroups.map(renderFirmaUnitCard).join('') : empty('Firmaya ait birim notu bulunmuyor.')}</div></section>
        <section class="manager-notes-section"><h3 class="text-xs font-black tracking-widest text-slate-400 uppercase mb-3"><i class="fas fa-map-marked-alt text-blue-500 mr-1"></i> Birim Notları</h3><div class="grid grid-cols-1 md:grid-cols-2 gap-3">${visibleUnitNotes.length ? visibleUnitNotes.map(renderUnitCard).join('') : empty(hideCompleted ? 'Bekleyen birim notu bulunmuyor.' : 'Birim notu bulunmuyor.')}</div></section>`;
}

async function exportManagerNotesToPDF() {
    const printable = document.getElementById('managerNotesReportPrintable');
    if (!printable || !printable.innerHTML.trim()) return showToast('Hata', 'Önce yönetici özet raporunu oluşturmalısınız.', 'error');
    if (document.querySelector('[data-manager-pdf-export]')) return;
    showToast('Hazırlanıyor...', 'Yönetici özet not raporu PDF olarak oluşturuluyor...', 'info');
    const exportWidth = 1024;
    const exportHost = document.createElement('div');
    exportHost.dataset.managerPdfExport = 'true';
    exportHost.setAttribute('aria-hidden', 'true');
    exportHost.style.cssText = `position:absolute;left:-100000px;top:0;width:${exportWidth}px;pointer-events:none;`;
    try {
        // Modalın yükseklik ve kaydırma sınırları PDF içeriğini kesmemeli.
        const exportContent = printable.cloneNode(true);
        exportContent.removeAttribute('id');
        exportContent.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
        exportContent.querySelectorAll('.manager-note-controls').forEach(element => element.remove());
        Object.assign(exportContent.style, { width: `${exportWidth}px`, height: 'auto', maxHeight: 'none', minHeight: '0', overflow: 'visible', display: 'block', flex: 'none', boxSizing: 'border-box' });
        // Telefon ve masaüstünde aynı rapor düzenini kullan.
        exportContent.querySelectorAll('.grid').forEach(grid => {
            grid.style.gridTemplateColumns = grid.closest('.manager-notes-section') ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))';
        });
        exportContent.querySelectorAll('[class]').forEach(element => {
            if (element.classList.contains('sm:flex-row')) element.style.flexDirection = 'row';
            if (element.classList.contains('sm:items-start')) element.style.alignItems = 'flex-start';
        });
        exportHost.appendChild(exportContent);
        document.body.appendChild(exportHost);
        if (document.fonts?.ready) await document.fonts.ready;
        const reportHeight = Math.ceil(exportContent.getBoundingClientRect().height);
        const canvas = await html2canvas(exportContent, { scale: 2, useCORS: true, backgroundColor: '#f8fafc', width: exportWidth, height: reportHeight, windowWidth: 1280, windowHeight: Math.max(1024, reportHeight), scrollX: 0, scrollY: 0 });
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const margin = 8;
        const imageWidth = pdf.internal.pageSize.getWidth() - (margin * 2);
        const usableHeight = pdf.internal.pageSize.getHeight() - (margin * 2);
        const pageHeightOnCanvas = Math.floor(usableHeight * canvas.width / imageWidth);
        const scale = canvas.width / exportWidth;
        const printableTop = exportContent.getBoundingClientRect().top;
        const protectedCards = Array.from(exportContent.querySelectorAll('.manager-notes-pdf-card')).map((card) => {
            const rect = card.getBoundingClientRect();
            return { top: Math.round((rect.top - printableTop) * scale), bottom: Math.round((rect.bottom - printableTop) * scale) };
        });
        const protectedSectionStarts = Array.from(exportContent.querySelectorAll('.manager-notes-section')).map((section) => {
            const heading = section.querySelector('h3');
            const firstCard = section.querySelector('.manager-notes-pdf-card');
            if (!heading || !firstCard) return null;
            const headingRect = heading.getBoundingClientRect();
            const firstCardRect = firstCard.getBoundingClientRect();
            return {
                top: Math.round((headingRect.top - printableTop) * scale),
                bottom: Math.round((firstCardRect.bottom - printableTop) * scale)
            };
        }).filter(Boolean);
        const slices = [];
        let top = 0;
        while (top < canvas.height) {
            const idealBottom = Math.min(top + pageHeightOnCanvas, canvas.height);
            const splitSectionStart = protectedSectionStarts.find(section => section.top < idealBottom && section.bottom > idealBottom);
            const crossingCard = protectedCards.find(card => card.top < idealBottom && card.bottom > idealBottom);
            let bottom = idealBottom;
            if (splitSectionStart && splitSectionStart.top - top >= 80) bottom = splitSectionStart.top;
            else if (crossingCard && crossingCard.top - top >= 80) bottom = crossingCard.top;
            slices.push({ top, height: bottom - top });
            top = bottom;
        }
        slices.forEach((slice, index) => {
            if (index) pdf.addPage();
            const pageCanvas = document.createElement('canvas');
            pageCanvas.width = canvas.width;
            pageCanvas.height = slice.height;
            pageCanvas.getContext('2d').drawImage(canvas, 0, slice.top, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
            pdf.addImage(pageCanvas.toDataURL('image/jpeg', 0.95), 'JPEG', margin, margin, imageWidth, slice.height * imageWidth / canvas.width);
            pdf.setFontSize(8);
            pdf.setTextColor(100, 116, 139);
            pdf.text(`${index + 1} / ${slices.length}`, pdf.internal.pageSize.getWidth() / 2, pdf.internal.pageSize.getHeight() - 3, { align: 'center' });
        });
        pdf.save(`Yonetici_Ozeti_${overviewMonth.value}_${new Date().toLocaleDateString('tr-TR')}.pdf`);
        showToast('Başarılı', 'Yönetici özet not raporu PDF olarak indirildi.', 'success');
    } catch (err) {
        console.error('Yönetici özet not raporu PDF hatası:', err);
        showToast('Hata', 'Yönetici özet not raporu PDF oluşturulamadı.', 'error');
    } finally {
        exportHost.remove();
    }
}

function insertDateToFirmaNote() {
    const textarea = document.getElementById('firmaNoteTextarea');
    const today = new Date().toLocaleDateString('tr-TR');
    const dateStr = `[${today}] `;
    
    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const text = textarea.value;
    
    textarea.value = text.substring(0, startPos) + dateStr + text.substring(endPos);
    textarea.selectionStart = textarea.selectionEnd = startPos + dateStr.length;
    textarea.focus();
}

function getFirmaNoteDate(text) {
    const match = String(text || '').match(/^\s*\[(\d{2}\.\d{2}\.\d{4})\]/);
    return match ? match[1] : '';
}

function populateFirmaNoteUnits() {
    const unitSelect = document.getElementById('firmaNoteUnit');
    if (!unitSelect) return;
    const previousValue = unitSelect.value;
    unitSelect.innerHTML = data.map(item => `<option value="${item.sn}">${escapeNoteHtml(item.ilce || '')} — ${escapeNoteHtml(item.mahalle || '')}</option>`).join('');
    if (previousValue && data.some(item => String(item.sn) === previousValue)) unitSelect.value = previousValue;
}

function getSelectedFirmaNotes() {
    const scope = document.getElementById('firmaNoteScope')?.value || 'genel';
    const unitSn = document.getElementById('firmaNoteUnit')?.value || '';
    return (yatirimData.firmaNotKayitlari || []).filter(note => scope === 'genel' ? note.tur === 'genel' : note.tur === 'birim' && String(note.birimSn) === unitSn);
}

function renderFirmaNotesPreview() {
    const container = document.getElementById('firmaNotesPreview');
    const scopeSelect = document.getElementById('firmaNoteScope');
    const unitSelect = document.getElementById('firmaNoteUnit');
    if (!container || !scopeSelect || !unitSelect) return;
    const isGeneral = scopeSelect.value === 'genel';
    unitSelect.disabled = isGeneral;
    unitSelect.classList.toggle('hidden', isGeneral);
    const notes = getSelectedFirmaNotes().sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const completed = notes.filter(note => note.tamamlandi).length;
    const scopeLabel = isGeneral ? 'Genel Notlar' : unitSelect.options[unitSelect.selectedIndex]?.text || 'Birim Notları';
    const header = `<div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider"><span class="text-indigo-600"><i class="fas fa-history mr-1"></i>${escapeNoteHtml(scopeLabel)} — Eski Notlar</span><span class="text-emerald-600">${completed}/${notes.length} tamamlandı</span></div>`;
    const cards = notes.length ? notes.map((note, index) => `<div class="flex items-start gap-3 rounded-xl border ${note.tamamlandi ? 'border-emerald-200 bg-emerald-50/50 opacity-60' : 'border-slate-200 bg-slate-50'} p-3"><button onclick="toggleFirmaNoteComplete('${note.id}')" class="flex-shrink-0 w-7 h-7 rounded-full border flex items-center justify-center ${note.tamamlandi ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-white text-slate-400 border-slate-300 hover:text-emerald-600'}" title="${note.tamamlandi ? 'Tamamlanmadı yap' : 'Tamamlandı yap'}"><i class="fas fa-check text-xs"></i></button><div class="flex-shrink-0 w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center text-xs font-black">${index + 1}</div><div class="flex-1 min-w-0"><span class="text-[10px] font-black text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-md px-2 py-1">${getFirmaNoteDate(note.text) || 'Tarihsiz'}</span><div class="text-xs font-semibold text-slate-700 break-words mt-2 ${note.tamamlandi ? 'line-through' : ''}">${escapeNoteHtml(note.text)}</div></div><div class="flex gap-1"><button onclick="editFirmaNote('${note.id}')" class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100" title="Notu düzenle"><i class="fas fa-pen text-[10px]"></i></button><button onclick="deleteFirmaNote('${note.id}')" class="w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100" title="Notu sil"><i class="fas fa-trash text-[10px]"></i></button></div></div>`).join('') : '<div class="rounded-xl border border-dashed border-slate-200 p-3 text-center text-xs text-slate-400">Bu seçime ait eski not bulunmuyor. Yeni not aşağıya eklenecek.</div>';
    container.innerHTML = header + `<div class="mt-2 space-y-2 max-h-56 overflow-y-auto pr-1">${cards}</div>`;
}

function renderFirmaAllNotes() {
    const container = document.getElementById('firmaAllNotes');
    if (!container) return;
    normalizeFirmaNoteData();
    const notes = [...(yatirimData.firmaNotKayitlari || [])].sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const completed = notes.filter(note => note.tamamlandi).length;
    const summary = `<div class="grid grid-cols-2 gap-2 mb-2"><div class="rounded-lg bg-slate-50 border border-slate-200 p-2 text-center"><div class="text-[9px] font-bold text-slate-400 uppercase">Toplam</div><div class="text-lg font-black text-slate-700">${notes.length}</div></div><div class="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-center"><div class="text-[9px] font-bold text-emerald-600 uppercase">Tamamlanan</div><div class="text-lg font-black text-emerald-700">${completed}/${notes.length}</div></div></div>`;
    const renderNoteRow = (note, order) => `<div class="flex items-start gap-2 ${order > 1 ? 'pt-3 mt-3 border-t border-slate-100' : ''}"><button onclick="toggleFirmaNoteComplete('${note.id}')" class="flex-shrink-0 w-7 h-7 rounded-full border flex items-center justify-center ${note.tamamlandi ? 'bg-emerald-100 text-emerald-700 border-emerald-300' : 'bg-white text-slate-400 border-slate-300 hover:text-emerald-600'}"><i class="fas fa-check text-xs"></i></button><div class="flex-shrink-0 w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-black">${order}</div><div class="flex-1 min-w-0"><div class="flex flex-wrap gap-1.5 mb-1"><span class="text-[9px] font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-md px-2 py-1">${getFirmaNoteDate(note.text) || 'Tarihsiz'}</span></div><div class="text-xs font-semibold text-slate-700 break-words ${note.tamamlandi ? 'line-through text-slate-400' : ''}">${escapeNoteHtml(note.text)}</div></div><div class="flex gap-1"><button onclick="editFirmaNote('${note.id}')" class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100" title="Notu düzenle"><i class="fas fa-pen text-[10px]"></i></button><button onclick="deleteFirmaNote('${note.id}')" class="w-7 h-7 rounded-lg bg-red-50 text-red-500 hover:bg-red-100" title="Notu sil"><i class="fas fa-trash text-[10px]"></i></button></div></div>`;
    const generalCards = notes.filter(note => note.tur !== 'birim').map((note, index) => `<div class="rounded-xl border ${note.tamamlandi ? 'border-emerald-200 bg-emerald-50/50 opacity-60' : 'border-slate-200 bg-white'} p-3"><div class="text-[9px] font-black rounded-md px-2 py-1 inline-block mb-2 bg-indigo-50 text-indigo-700 border border-indigo-100">GENEL NOT</div>${renderNoteRow(note, index + 1)}</div>`);
    const groupedUnitNotes = Array.from(notes.filter(note => note.tur === 'birim').reduce((groups, note) => {
        const key = String(note.birimSn || 'bilinmeyen');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(note);
        return groups;
    }, new Map()).entries());
    const unitCards = groupedUnitNotes.map(([unitSn, unitNotes]) => {
        const unit = data.find(item => String(item.sn) === unitSn);
        const scopeLabel = `${unit?.ilce || 'Birim'} / ${unit?.mahalle || 'Bilinmeyen'}`;
        const unitCompleted = unitNotes.filter(note => note.tamamlandi).length;
        return `<div class="rounded-xl border border-slate-200 bg-white p-3"><div class="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100"><span class="text-[9px] font-black rounded-md px-2 py-1 bg-blue-50 text-blue-700 border border-blue-100">${escapeNoteHtml(scopeLabel)}</span><span class="text-[9px] font-bold text-emerald-700">${unitCompleted}/${unitNotes.length} tamamlandı</span></div>${unitNotes.map((note, index) => renderNoteRow(note, index + 1)).join('')}</div>`;
    });
    const cards = notes.length ? [...generalCards, ...unitCards].join('') : '<div class="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-400">Firma notu bulunmuyor.</div>';
    container.innerHTML = summary + cards;
    renderPlanningModal();
    refreshManagerNotesReport();
}

function addFirmaNote() {
    const textarea = document.getElementById('firmaNoteTextarea');
    const scope = document.getElementById('firmaNoteScope').value;
    const unitSn = document.getElementById('firmaNoteUnit').value;
    const text = textarea.value.trim();
    if (!text) return showToast('Eksik bilgi', 'Yeni notu yazmalısınız.', 'error');
    yatirimData.firmaNotKayitlari.push({ id: String(Date.now()), tur: scope, birimSn: scope === 'birim' ? unitSn : null, text, tamamlandi: false, createdAt: new Date().toISOString() });
    textarea.value = '';
    localStorage.setItem('yatirimData', JSON.stringify(yatirimData));
    setUnsavedState(true);
    renderFirmaNotesPreview();
    renderFirmaAllNotes();
}

function toggleFirmaNoteComplete(id) {
    const unitLine = /^unit-line-(\d+)-(\d+)$/.exec(String(id));
    if (unitLine) {
        toggleNoteLineComplete(Number(unitLine[1]), Number(unitLine[2]));
        renderFirmaNotesPreview();
        renderFirmaAllNotes();
        return;
    }
    const note = (yatirimData.firmaNotKayitlari || []).find(item => String(item.id) === String(id));
    if (!note) return;
    note.tamamlandi = !note.tamamlandi;
    localStorage.setItem('yatirimData', JSON.stringify(yatirimData));
    setUnsavedState(true);
    renderFirmaNotesPreview();
    renderFirmaAllNotes();
}

function editFirmaNote(id) {
    const unitLine = /^unit-line-(\d+)-(\d+)$/.exec(String(id));
    if (unitLine) {
        const item = data.find(row => Number(row.sn) === Number(unitLine[1]));
        if (!item) return;
        const lines = getNoteLines(item.notlar);
        const index = Number(unitLine[2]);
        const editedText = prompt('Notu düzenleyin:', lines[index] || '');
        if (editedText === null) return;
        if (!editedText.trim()) return showToast('Eksik bilgi', 'Not boş bırakılamaz.', 'error');
        lines[index] = editedText.trim();
        item.notlar = lines.join('\n');
        localStorage.setItem('ihaleData', JSON.stringify(data));
    } else {
        const note = (yatirimData.firmaNotKayitlari || []).find(item => String(item.id) === String(id));
        if (!note) return;
        const editedText = prompt('Notu düzenleyin:', note.text || '');
        if (editedText === null) return;
        if (!editedText.trim()) return showToast('Eksik bilgi', 'Not boş bırakılamaz.', 'error');
        note.text = editedText.trim();
        if (String(id).startsWith('legacy-') && !yatirimData.firmaNotlariSilinen.includes(String(id))) {
            yatirimData.firmaNotlariSilinen.push(String(id));
        }
        localStorage.setItem('yatirimData', JSON.stringify(yatirimData));
    }
    setUnsavedState(true);
    renderTable();
    generateNotesReport();
    renderFirmaNotesPreview();
    renderFirmaAllNotes();
}

function deleteFirmaNote(id) {
    if (!confirm('Bu notu silmek istediğinize emin misiniz?')) return;
    const unitLine = /^unit-line-(\d+)-(\d+)$/.exec(String(id));
    if (unitLine) {
        const item = data.find(row => Number(row.sn) === Number(unitLine[1]));
        if (!item) return;
        const lines = getNoteLines(item.notlar);
        const states = getNoteCompletionStates(item, lines.length);
        const index = Number(unitLine[2]);
        lines.splice(index, 1);
        states.splice(index, 1);
        item.notlar = lines.join('\n');
        item.notlar_tamamlandi = states;
        localStorage.setItem('ihaleData', JSON.stringify(data));
    } else {
        yatirimData.firmaNotKayitlari = (yatirimData.firmaNotKayitlari || []).filter(note => String(note.id) !== String(id));
        if (String(id).startsWith('legacy-') && !yatirimData.firmaNotlariSilinen.includes(String(id))) {
            yatirimData.firmaNotlariSilinen.push(String(id));
        }
        localStorage.setItem('yatirimData', JSON.stringify(yatirimData));
    }
    setUnsavedState(true);
    renderTable();
    generateNotesReport();
    renderFirmaNotesPreview();
    renderFirmaAllNotes();
    showToast('Silindi', 'Not silindi.', 'success');
}

function generateNotesReport() {
    const container = document.getElementById('notesReportContentContainer');
    const notesData = currentFilteredData.filter(d => (d.notlar || '').trim() !== '');
    const total22A = currentFilteredData.reduce((sum, d) => sum + (parseInt(d.yirmi_iki_a) || 0), 0);
    const totalNoteLines = notesData.reduce((sum, d) => sum + getNoteLines(d.notlar).length, 0);
    const completedNoteLines = notesData.reduce((sum, d) => sum + getNoteCompletionStates(d, getNoteLines(d.notlar).length).filter(Boolean).length, 0);
    document.getElementById('notesReportSummary').innerHTML = `
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
            <div class="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Toplam 22-A Parsel</div>
            <div class="text-2xl font-black text-emerald-800 mt-1">${total22A.toLocaleString('tr-TR')}</div>
        </div>
        <div class="bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
            <div class="text-[10px] font-bold uppercase tracking-wide text-blue-700">Birim Sayısı</div>
            <div class="text-2xl font-black text-blue-800 mt-1">${currentFilteredData.length.toLocaleString('tr-TR')}</div>
        </div>
        <div class="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
            <div class="text-[10px] font-bold uppercase tracking-wide text-amber-700">Not Satırı</div>
            <div class="text-2xl font-black text-amber-800 mt-1">${totalNoteLines.toLocaleString('tr-TR')}</div>
        </div>
        <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center">
            <div class="text-[10px] font-bold uppercase tracking-wide text-emerald-700">Tamamlanan Satır</div>
            <div class="text-2xl font-black text-emerald-800 mt-1">${completedNoteLines.toLocaleString('tr-TR')}</div>
        </div>`;
    
    if (notesData.length === 0) {
        container.innerHTML = '<div class="text-center text-slate-500 py-10 font-medium bg-white rounded-xl border border-slate-200">Bu görünüme ait birim notu bulunamadı.</div>';
        return;
    }

    let html = '';
    notesData.forEach(d => {
        const noteLines = getNoteLines(d.notlar);
        const noteStates = getNoteCompletionStates(d, noteLines.length);
        const notlarList = noteLines.map((line, index) => `<li class="mb-2 flex items-start gap-2"><button onclick="toggleNoteLineComplete(${d.sn}, ${index})" class="flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center ${noteStates[index] ? 'bg-emerald-100 text-emerald-600 border-emerald-300' : 'bg-white text-slate-300 border-slate-300 hover:text-emerald-600'}"><i class="fas fa-check text-[10px]"></i></button><span class="${noteStates[index] ? 'line-through text-slate-400' : ''}">${escapeNoteHtml(line)}</span></li>`).join('');
        
        html += `
            <div class="bg-white p-3 rounded-lg shadow-sm border border-slate-200">
                <div class="flex flex-col md:flex-row justify-between md:items-center border-b border-slate-100 pb-2 mb-2 gap-2">
                    <h4 class="font-bold text-sm text-slate-800 flex items-center gap-2">
                        <i class="fas fa-map-marker-alt text-blue-500"></i> <span class="text-blue-700">${d.ilce || ''}</span> - ${d.mahalle || ''}
                    </h4>
                    <div class="flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-500 bg-slate-50 px-2 py-1.5 rounded-lg border border-slate-100">
                        <span class="flex items-center gap-1.5"><i class="fas fa-layer-group text-emerald-500"></i> 22-A: ${d.yirmi_iki_a || 0}</span>
                        <span class="flex items-center gap-1.5"><i class="fas fa-user-tie text-blue-400"></i> ${d.muhendis || 'Atanmadı'}</span>
                        <span class="flex items-center gap-1.5"><i class="fas fa-tools text-purple-400"></i> ${d.tekniker || 'Atanmadı'}</span>
                    </div>
                </div>
                <ul class="text-xs leading-snug text-slate-700 font-medium pl-1">
                    ${notlarList}
                </ul>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

async function exportNotesToPDF() {
    const printable = document.getElementById('notesReportPrintable');
    localStorage.setItem('yatirimData', JSON.stringify(yatirimData));
    showToast("Hazırlanıyor...", "Not Raporu PDF olarak oluşturuluyor...", "info");

    const originalHeight = printable.style.height;
    const originalMaxHeight = printable.style.maxHeight;
    const originalOverflow = printable.style.overflow;
    printable.style.height = 'auto';
    printable.style.maxHeight = 'none';
    printable.style.overflow = 'visible';

    try {
        const canvas = await html2canvas(printable, { scale: 2, useCORS: true, backgroundColor: '#f8fafc' });
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const margin = 8;
        const imageWidth = pdfWidth - (margin * 2);
        const imageHeight = (canvas.height * imageWidth) / canvas.width;
        let heightLeft = imageHeight;
        let position = margin;
        const image = canvas.toDataURL('image/jpeg', 0.95);

        pdf.addImage(image, 'JPEG', margin, position, imageWidth, imageHeight);
        heightLeft -= (pdfHeight - margin * 2);
        while (heightLeft > 0) {
            position = margin - (imageHeight - heightLeft);
            pdf.addPage();
            pdf.addImage(image, 'JPEG', margin, position, imageWidth, imageHeight);
            heightLeft -= (pdfHeight - margin * 2);
        }
        pdf.save(`Genel_Not_Raporu_${new Date().toLocaleDateString('tr-TR')}.pdf`);
        showToast("Başarılı", "Not Raporu PDF olarak indirildi.", "success");
    } catch (err) {
        console.error('Not Raporu PDF hatası:', err);
        showToast("Hata", "Not Raporu PDF oluşturulamadı.", "error");
    } finally {
        printable.style.height = originalHeight;
        printable.style.maxHeight = originalMaxHeight;
        printable.style.overflow = originalOverflow;
    }
}

function exportNotesToExcel() {
    const notesData = currentFilteredData.filter(d => (d.notlar || '').trim() !== '');
    const firmaNotes = yatirimData.firmaNotKayitlari || [];

    if (notesData.length === 0 && firmaNotes.length === 0) {
        return showToast("Hata", "İndirilecek not bulunamadı.", "error");
    }

    const wb = XLSX.utils.book_new();

    // 1. Sayfa: İhale Firması Notları
    if (firmaNotes.length) {
        const firmaRows = [["Sıra", "Kapsam", "Tarih", "Görev / Not", "Durum"]];
        [...firmaNotes].sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || ''))).forEach((note, index) => {
            const unit = data.find(item => String(item.sn) === String(note.birimSn));
            const scope = note.tur === 'birim' ? `${unit?.ilce || ''} - ${unit?.mahalle || ''}` : 'Genel Not';
            firmaRows.push([index + 1, scope, getFirmaNoteDate(note.text) || '-', note.text, note.tamamlandi ? 'Tamamlandı' : 'Bekliyor']);
        });
        const ws1 = XLSX.utils.aoa_to_sheet(firmaRows);
        ws1['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 15 }, { wch: 80 }, { wch: 16 }];
        ws1['!autofilter'] = { ref: `A1:E${firmaRows.length}` };
        ws1['!freeze'] = { xSplit: 0, ySplit: 1 };
        XLSX.utils.book_append_sheet(wb, ws1, "Firma Notları");
    } else {
         const ws1 = XLSX.utils.aoa_to_sheet([["Not bulunmamaktadır."]]);
         XLSX.utils.book_append_sheet(wb, ws1, "Firma Notları");
    }

    // 2. Sayfa: Birim Notları
    const birimRows = [
        ["S.N", "İlçe", "Mahalle", "22-A Parsel", "Mühendis", "Tekniker", "Not", "Durum"]
    ];
    notesData.forEach(d => {
        const lines = getNoteLines(d.notlar);
        const states = getNoteCompletionStates(d, lines.length);
        lines.forEach((line, index) => {
            birimRows.push([d.sn || '', d.ilce || '', d.mahalle || '', d.yirmi_iki_a || 0, d.muhendis || '-', d.tekniker || '-', line, states[index] ? 'Tamamlandı' : 'Bekliyor']);
        });
    });

    if (notesData.length > 0) {
        const ws2 = XLSX.utils.aoa_to_sheet(birimRows);
        ws2['!cols'] = [{ wch: 5 }, { wch: 15 }, { wch: 20 }, { wch: 12 }, { wch: 20 }, { wch: 20 }, { wch: 80 }, { wch: 15 }];
        ws2['!autofilter'] = { ref: `A1:H${birimRows.length}` };
        ws2['!freeze'] = { xSplit: 0, ySplit: 1 };
        XLSX.utils.book_append_sheet(wb, ws2, "Birim Notları");
    } else {
        const ws2 = XLSX.utils.aoa_to_sheet([["Birim notu bulunmamaktadır."]]);
        XLSX.utils.book_append_sheet(wb, ws2, "Birim Notları");
    }

    XLSX.writeFile(wb, `Genel_Not_Raporu_${new Date().toLocaleDateString('tr-TR')}.xlsx`);
}
// =========================================================

// ====================== YATIRIM TAKİP ======================
function toggleYatirimPanel() {
    const panel = document.getElementById('yatirimPanelContent');
    const icon = document.getElementById('yatirimToggleIcon');
    const button = document.getElementById('yatirimToggleButton');
    if (!panel || !icon || !button) return;
    const isClosed = panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !isClosed);
    icon.classList.toggle('rotate-180', isClosed);
    button.setAttribute('aria-expanded', String(isClosed));
}

function renderYatirim() {
    const sozlesme = parseInt(yatirimData.sozlesme) || 0;
    const odenen = parseInt(yatirimData.odenen) || 0;
    const kalan = Math.max(0, sozlesme - odenen);
    const fiziksel = parseFloat(yatirimData.fiziksel) || 0;
    
    const nakdi = sozlesme > 0 ? ((odenen / sozlesme) * 100) : 0;
    
    // Proje Süresi Hesaplama
    const baslangic = new Date('2026-05-18T00:00:00');
    const bitis = new Date('2027-08-10T00:00:00');
    const bugun = new Date();
    const bugunBaslangici = new Date(bugun);
    bugunBaslangici.setHours(0, 0, 0, 0);
    const kalanGun = Math.max(0, Math.ceil((bitis - bugunBaslangici) / (1000 * 60 * 60 * 24)));
    const ihaleSuresiTamamlandi = bugunBaslangici >= bitis;
    const kalanSureLabel = document.getElementById('yatirimKalanSure');
    if (kalanSureLabel) {
        kalanSureLabel.textContent = ihaleSuresiTamamlandi
            ? '- Süre tamamlandı'
            : `- Kalan: ${kalanGun.toLocaleString('tr-TR')} gün`;
    }
    
    let sureYuzde = 0;
    if (bugun >= bitis) sureYuzde = 100;
    else if (bugun <= baslangic) sureYuzde = 0;
    else {
        const toplamGun = (bitis - baslangic) / (1000 * 60 * 60 * 24);
        const gecenGun = (bugun - baslangic) / (1000 * 60 * 60 * 24);
        sureYuzde = (gecenGun / toplamGun) * 100;
    }

    const editableAttr = isAdmin ? 'contenteditable="true"' : '';
    const spanClass = isAdmin ? "editable-finance" : "";

    document.getElementById('finansalKartlar').innerHTML = `
        <div class="bg-[#ea580c] text-white rounded-lg p-2.5 flex flex-col justify-center items-end shadow-sm transition-transform">
            <div class="text-[11px] font-medium opacity-90 leading-none mb-1">Sözleşme Tutarı</div>
            <div class="text-lg font-black tracking-tight leading-none flex items-center">
                ₺ <span class="${spanClass} ml-1" ${editableAttr} onblur="updateYatirim('sozlesme', this.innerText)">${sozlesme.toLocaleString('tr-TR')}</span>
            </div>
        </div>
        
        <div class="bg-[#4d7c0f] text-white rounded-lg p-2.5 flex flex-col justify-center items-end shadow-sm transition-transform">
            <div class="text-[11px] font-medium opacity-90 leading-none mb-1">Kalan Hakediş Tutar</div>
            <div class="text-lg font-black tracking-tight leading-none">
                ₺ <span class="ml-1">${kalan.toLocaleString('tr-TR')}</span>
            </div>
        </div>
        
        <div class="bg-[#1e3a8a] text-white rounded-lg p-2.5 flex flex-col justify-center items-end shadow-sm transition-transform">
            <div class="text-[11px] font-medium opacity-90 leading-none mb-1">Ödenen Hakediş Tutar</div>
            <div class="text-lg font-black tracking-tight leading-none flex items-center">
                ₺ <span class="${spanClass} ml-1" ${editableAttr} onblur="updateYatirim('odenen', this.innerText)">${odenen.toLocaleString('tr-TR')}</span>
            </div>
        </div>

        <div class="bg-[#7c3aed] text-white rounded-lg p-2.5 flex flex-col justify-center items-end shadow-sm transition-transform">
            <div class="text-[11px] font-medium opacity-90 leading-none mb-1">Kalan İhale Süresi</div>
            <div class="text-lg font-black tracking-tight leading-none">
                ${ihaleSuresiTamamlandi ? 'Süre Tamamlandı' : `${kalanGun.toLocaleString('tr-TR')} Gün`}
            </div>
            <div class="text-[9px] font-medium opacity-75 mt-1">Bitiş: 10.08.2027</div>
        </div>
    `;

    document.getElementById('ilerlemeCubuklari').innerHTML = `
        <div class="relative w-full h-5 bg-white rounded border border-slate-300 overflow-hidden shadow-sm">
            <div class="absolute left-0 top-0 h-full bg-[#fb923c] transition-all duration-1000" style="width: ${sureYuzde.toFixed(2)}%"></div>
            <div class="absolute inset-0 flex justify-center items-center text-[10px] font-bold text-slate-800 z-10 pointer-events-none">
                Proje Süresi (%${sureYuzde.toFixed(0)})
            </div>
        </div>
        
        <div class="relative w-full h-5 bg-white rounded border border-slate-300 overflow-hidden shadow-sm">
            <div class="absolute left-0 top-0 h-full bg-[#86efac] transition-all duration-1000" style="width: ${fiziksel.toFixed(2)}%"></div>
            <div class="absolute inset-0 flex justify-center items-center text-[10px] font-bold text-slate-800 z-10 pointer-events-none">
                Fiziksel Tamamlanma Yüzdesi (%<span class="pointer-events-auto ${isAdmin ? 'bg-white/50 px-1 rounded cursor-text outline-none border border-slate-300 ml-0.5' : ''}" ${editableAttr} onblur="updateYatirim('fiziksel', this.innerText)">${fiziksel.toFixed(0)}</span>)
            </div>
        </div>
        
        <div class="relative w-full h-5 bg-white rounded border border-slate-300 overflow-hidden shadow-sm">
            <div class="absolute left-0 top-0 h-full bg-[#7dd3fc] transition-all duration-1000" style="width: ${nakdi.toFixed(2)}%"></div>
            <div class="absolute inset-0 flex justify-center items-center text-[10px] font-bold text-slate-800 z-10 pointer-events-none">
                Nakdi Tamamlanma Yüzdesi (%${nakdi.toFixed(0)})
            </div>
        </div>
    `;
    const ilerlemeContainer = document.getElementById('ilerlemeCubuklari');
    ilerlemeContainer.className = "bg-white p-3 rounded-xl shadow-sm border border-slate-200 flex flex-col gap-2";
}

function updateYatirim(field, value) {
    if (!isAdmin) return;
    
    let numStr = value.toString().replace(/\./g, '').replace(/,/g, '.').replace(/[^0-9.]/g, '');
    let numVal = parseFloat(numStr);
    
    if (isNaN(numVal)) numVal = 0;
    if (field === 'fiziksel') numVal = Math.min(100, Math.max(0, numVal));
    
    yatirimData[field] = numVal;
    localStorage.setItem('yatirimData', JSON.stringify(yatirimData));
    setUnsavedState(true);
    renderYatirim();
}
// ===========================================================


// ====================== DURUM YÖNETİMİ ======================
function openDurumModal() { renderDurumList(); document.getElementById('durumModal').classList.remove('hidden'); }
function closeDurumModal() { document.getElementById('durumModal').classList.add('hidden'); }

function addDurum() {
    const nameInput = document.getElementById('newDurumName');
    const name = nameInput.value.trim().toLocaleUpperCase('tr-TR');
    if (!name) return alert("Lütfen durum adı girin.");
    if (durumListesi.includes(name)) return alert("Bu durum zaten ekli.");
    durumListesi.push(name);
    setUnsavedState(true);
    nameInput.value = ""; renderDurumList(); populateDurumFilter(); renderTable();
}

function removeDurum(index) {
    if(confirm("Bu durumu silmek istediğinize emin misiniz?")) {
        durumListesi.splice(index, 1);
        setUnsavedState(true);
        renderDurumList(); populateDurumFilter(); renderTable();
    }
}

function renderDurumList() {
    const container = document.getElementById('durumListContainer');
    container.innerHTML = "";
    
    durumListesi.forEach((name, idx) => {
        const div = document.createElement('div');
        div.className = "flex items-center justify-between p-2 bg-white border border-slate-200 rounded-lg shadow-sm mb-2 group cursor-grab active:cursor-grabbing";
        div.draggable = true;
        
        const colors = getStringColorInfo(name);

        div.innerHTML = `
            <div class="flex items-center gap-3">
                <i class="fas fa-grip-vertical text-slate-300 group-hover:text-blue-400"></i>
                <span class="font-bold text-[11px] px-2 py-1 rounded" style="background-color: ${colors.bg}; color: ${colors.text}; border: 1px solid ${colors.border}">${name}</span>
            </div>
            <button onclick="removeDurum(${idx})" class="text-red-400 hover:text-red-600 p-1"><i class="fas fa-trash-alt"></i></button>
        `;

        div.addEventListener('dragstart', (e) => {
            draggedSn = idx;
            e.dataTransfer.effectAllowed = 'move';
            div.classList.add('opacity-50');
        });
        
        div.addEventListener('dragover', (e) => {
            e.preventDefault();
            div.classList.add('border-t-2', 'border-blue-500');
        });
        
        div.addEventListener('dragleave', () => {
            div.classList.remove('border-t-2', 'border-blue-500');
        });
        
        div.addEventListener('drop', (e) => {
            e.preventDefault();
            div.classList.remove('border-t-2', 'border-blue-500');
            if(draggedSn !== null && draggedSn !== idx) {
                const item = durumListesi.splice(draggedSn, 1)[0];
                durumListesi.splice(idx, 0, item);
                setUnsavedState(true);
                renderDurumList(); populateDurumFilter(); renderTable();
            }
        });
        
        div.addEventListener('dragend', () => {
            div.classList.remove('opacity-50');
            draggedSn = null;
        });

        container.appendChild(div);
    });
}
// ==========================================================

// ====================== DİNAMİK RAPOR VE EXPORT ======================
function openReportModal() { generateDynamicReport(); document.getElementById('reportModal').classList.remove('hidden'); }
function closeReportModal() { document.getElementById('reportModal').classList.add('hidden'); }

function generateDynamicReport() {
    let totalBirim = currentFilteredData.length;
    let totalIDO = 0;
    let totalIhaleParsel = 0;
    
    let stats = {
        bilgilendirme: [], komisyon: [], kesinAski: [], teslim: [], degerlendirme: [], digerleri: {}
    };

    currentFilteredData.forEach(d => {
        totalIDO += parseInt(d.ido) || 0;
        totalIhaleParsel += parseInt(d.parsel) || 0;
        
        const birimName = `${d.ilce || ''}-${d.mahalle || ''}`;
        
        // ANA BAŞLIKLAR
        if (d.bilgilendirme_tarihi) {
            stats.bilgilendirme.push(birimName);
        }
        if (d.komisyon_durum === "Yapıldı" || d.genel_durum === "KOMİSYON YAPILDI") {
            stats.komisyon.push(birimName);
        }
        if (d.kesin_aski_tarihi || d.genel_durum === "KESİN ASKIDA" || d.genel_durum === "KESİN ASKIDAN İNDİ. BEKLEMEDE" || d.genel_durum === "TESCİLİ BİTTİ") {
            stats.kesinAski.push(birimName);
        }
        if (d.genel_durum === "FİRMAYA TESLİM EDİLDİ") {
            stats.teslim.push(birimName);
        }
        if (d.degerlendirme_durum === "Devam Ediyor" || d.genel_durum === "DEĞERLENDİRMEDE") {
            stats.degerlendirme.push(birimName);
        }

        // DİĞER AŞAMALAR
        const addDiger = (desc) => {
            if (!stats.digerleri[desc]) stats.digerleri[desc] = [];
            if (!stats.digerleri[desc].includes(birimName)) {
                stats.digerleri[desc].push(birimName);
            }
        };

        let hasAnyDiger = false;

        if (d.altlik_durum === "Yapıldı") {
            addDiger("ALTLIK YAPILANLAR");
            hasAnyDiger = true;
        }
        if (d.ucus_tarihi) {
            addDiger("UÇUŞ YAPILANLAR");
            hasAnyDiger = true;
        } else {
             addDiger("UÇUŞ BEKLEYENLER");
             hasAnyDiger = true;
        }
        
        if (d.ucus_kiymet_durum === "Devam Ediyor") {
            addDiger("UÇUŞ KIYMETLENDİRME BEKLEYENLER");
            hasAnyDiger = true;
        }
        if (d.degerlendirme_durum === "Yapıldı") {
            addDiger("DEĞERLENDİRMESİ BİTENLER");
            hasAnyDiger = true;
        }
        if (d.degerlendirme_durum === "Devam Ediyor" || d.genel_durum === "DEĞERLENDİRMEDE") {
            addDiger("DEĞERLENDİRME DEVAM EDENLER");
            hasAnyDiger = true;
        }

        const inAnaBaslik = stats.kesinAski.includes(birimName) || stats.komisyon.includes(birimName) || stats.bilgilendirme.includes(birimName) || stats.teslim.includes(birimName);
        
        if (!hasAnyDiger && !inAnaBaslik) {
            let gd = (d.genel_durum || "HERHANGİ BİRŞEY YAPILMADI").trim();
            if (gd && gd !== "HERHANGİ BİRŞEY YAPILMADI") {
                addDiger(gd);
            } else {
                addDiger("ÇALIŞMA BEKLİYOR");
            }
        }
    });

    const sozlesme = parseInt(yatirimData.sozlesme) || 0;
    const odenen = parseInt(yatirimData.odenen) || 0;
    const kalan = Math.max(0, sozlesme - odenen);
    const fiziksel = parseFloat(yatirimData.fiziksel) || 0;
    const nakdi = sozlesme > 0 ? ((odenen / sozlesme) * 100) : 0;
    
    const baslangic = new Date('2026-05-18T00:00:00');
    const bitis = new Date('2027-08-10T00:00:00');
    const bugun = new Date();
    let sureYuzde = 0;
    if (bugun >= bitis) sureYuzde = 100;
    else if (bugun > baslangic) {
        sureYuzde = ((bugun - baslangic) / (bitis - baslangic)) * 100;
    }

    computedReportData = { 
        totalBirim, totalIDO, totalIhaleParsel, stats, 
        yatirim: { sozlesme, odenen, kalan, fiziksel, nakdi, sureYuzde } 
    };

    const formatArray = (arr) => arr.length > 0 ? arr.join(', ') : 'Bulunmamaktadır.';
    
    const groupUnitsByDistrict = (birimler) => {
        const districts = {};
        birimler.forEach((birim) => {
            const separator = birim.indexOf('-');
            const ilce = separator >= 0 ? birim.slice(0, separator).trim() : 'İlçe bilgisi yok';
            const mahalle = separator >= 0 ? birim.slice(separator + 1).trim() : birim.trim();
            if (!districts[ilce]) districts[ilce] = [];
            districts[ilce].push(mahalle);
        });
        return Object.entries(districts)
            .sort(([a], [b]) => a.localeCompare(b, 'tr'))
            .map(([ilce, mahalleler]) => ({
                ilce,
                mahalleler: mahalleler.sort((a, b) => a.localeCompare(b, 'tr'))
            }));
    };

    let digerleriHtml = '';
    if (Object.keys(stats.digerleri).length > 0) {
        digerleriHtml = '<div class="mt-4">';
        
        const priority = { 
            "ALTLIK YAPILANLAR": 1,
            "UÇUŞ YAPILANLAR": 2, 
            "UÇUŞ BEKLEYENLER": 3,
            "UÇUŞ KIYMETLENDİRME BEKLEYENLER": 4, 
            "DEĞERLENDİRMESİ BİTENLER": 5, 
            "DEĞERLENDİRME DEVAM EDENLER": 6 
        };

        const sortedKeys = Object.keys(stats.digerleri).sort((a, b) => {
            let valA = priority[a] || 99;
            let valB = priority[b] || 99;
            if (valA !== valB) return valA - valB;
            return a.localeCompare(b);
        });

        for (const durum of sortedKeys) {
            const birimler = stats.digerleri[durum];
            const ilceKartlari = groupUnitsByDistrict(birimler).map(({ ilce, mahalleler }) => `
                <div class="bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                    <div class="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wide mb-1">${ilce} <span class="text-slate-400 font-bold">(${mahalleler.length})</span></div>
                    <div class="text-[11px] text-slate-600 leading-relaxed font-medium">${mahalleler.join(', ')}</div>
                </div>`).join('');
            digerleriHtml += `
                <div class="report-other-status-card mb-4 bg-white border border-slate-200 rounded-lg p-4 shadow-sm break-inside-avoid" style="break-inside: avoid; page-break-inside: avoid;">
                    <div class="flex justify-between items-center mb-2 pb-2 border-b border-slate-100">
                        <span class="font-bold text-[13px] text-slate-800 uppercase">${durum}</span>
                        <span class="font-bold text-[13px] text-slate-800">${birimler.length} Birim</span>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${ilceKartlari}</div>
                </div>`;
        }
        digerleriHtml += '</div>';
    } else {
        digerleriHtml = '<div class="text-[13px] text-slate-500 mt-2 font-medium">Bulunmamaktadır.</div>';
    }
    
    const html = `
        <div class="text-center mb-8">
            <h2 class="text-indigo-700 font-bold text-[13px] tracking-[0.2em] mb-2">BİLGİ NOTU</h2>
            <h1 class="text-xl md:text-2xl font-black text-slate-900 uppercase">MERSİN İLİ KADASTRO GÜNCELLEME ÇALIŞMALARI</h1>
            <h2 class="text-sm md:text-base font-bold text-slate-600 mt-1 uppercase">(MRS-ANM II GÜNCELLEME İŞİ)</h2>
        </div>
        
        <div class="text-slate-700 text-[13px] leading-relaxed mb-8">
            Mersin ili genelinde (MRS-ANM II Güncelleme İşi) yürütülen güncelleme çalışmaları kapsamında toplam <strong class="text-indigo-700">${totalBirim}</strong> adet birimde, <strong class="text-indigo-700">${totalIDO.toLocaleString('tr-TR')}</strong> adet İDÖ parseli ve <strong class="text-indigo-700">${totalIhaleParsel.toLocaleString('tr-TR')}</strong> adet parselde çalışmalar sürdürülmektedir.
        </div>

        <h3 class="font-bold text-[13px] text-slate-400 uppercase tracking-widest mb-4">YATIRIM VE İLERLEME DURUMU</h3>
        
        <!-- Rapor İçi Yatırım Kartları -->
        <div class="grid grid-cols-3 gap-3 mb-4">
            <div class="bg-orange-50 border border-orange-200 p-3 rounded-lg text-center shadow-sm">
                <div class="text-[10px] text-orange-600 font-bold uppercase mb-1">Sözleşme Tutarı</div>
                <div class="text-sm md:text-base font-black text-orange-700">₺ ${sozlesme.toLocaleString('tr-TR')}</div>
            </div>
            <div class="bg-blue-50 border border-blue-200 p-3 rounded-lg text-center shadow-sm">
                <div class="text-[10px] text-blue-600 font-bold uppercase mb-1">Ödenen Hakediş</div>
                <div class="text-sm md:text-base font-black text-blue-700">₺ ${odenen.toLocaleString('tr-TR')}</div>
            </div>
            <div class="bg-green-50 border border-green-200 p-3 rounded-lg text-center shadow-sm">
                <div class="text-[10px] text-green-600 font-bold uppercase mb-1">Kalan Hakediş</div>
                <div class="text-sm md:text-base font-black text-green-700">₺ ${kalan.toLocaleString('tr-TR')}</div>
            </div>
        </div>

        <!-- Rapor İçi İlerleme Çubukları -->
        <div class="space-y-3 mb-8 bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
            <div class="flex justify-between items-center text-[11px] font-bold text-slate-600">
                <span class="w-1/3">Proje Süresi (%${sureYuzde.toFixed(0)})</span>
                <div class="w-2/3 bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                    <div class="bg-orange-400 h-full" style="width: ${sureYuzde}%"></div>
                </div>
            </div>
            <div class="flex justify-between items-center text-[11px] font-bold text-slate-600">
                <span class="w-1/3">Fiziksel Tamamlanma (%${fiziksel.toFixed(0)})</span>
                <div class="w-2/3 bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                    <div class="bg-green-400 h-full" style="width: ${fiziksel}%"></div>
                </div>
            </div>
            <div class="flex justify-between items-center text-[11px] font-bold text-slate-600">
                <span class="w-1/3">Nakdi Tamamlanma (%${nakdi.toFixed(0)})</span>
                <div class="w-2/3 bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                    <div class="bg-blue-400 h-full" style="width: ${nakdi}%"></div>
                </div>
            </div>
        </div>

        <h3 class="font-bold text-[13px] text-slate-400 uppercase tracking-widest mb-4">SÜREÇ ÖZETLERİ</h3>
        
        <div class="space-y-3">
            <div class="flex flex-col p-3 bg-slate-50 rounded-lg text-[13px]">
                <div><i class="fas fa-bullhorn text-teal-600 w-5"></i> <strong>Bilgilendirme İlanı:</strong> Toplam <strong>${stats.bilgilendirme.length}</strong> birimin bilgilendirme ilanı yapılmıştır.</div>
            </div>
            
            <div class="flex flex-col p-3 bg-slate-50 rounded-lg text-[13px]">
                <div><i class="fas fa-gavel text-blue-600 w-5"></i> <strong>Komisyon Çalışmaları:</strong> Toplam <strong>${stats.komisyon.length}</strong> birimin komisyon çalışmaları tamamlanmıştır.</div>
            </div>
            
            <div class="flex flex-col p-3 bg-slate-50 rounded-lg text-[13px]">
                <div><i class="fas fa-check-double text-indigo-600 w-5"></i> <strong>Kesin Askı İlanı:</strong> Toplam <strong>${stats.kesinAski.length}</strong> birimin kesin askı ilanı gerçekleştirilmiştir.</div>
            </div>

            <div class="flex flex-col p-3 bg-slate-50 rounded-lg text-[13px]">
                <div><i class="fas fa-list text-amber-600 w-5"></i> <strong>Değerlendirme Aşaması:</strong> Toplam <strong>${stats.degerlendirme.length}</strong> birimde değerlendirme çalışmaları aktif olarak sürmektedir.</div>
                ${stats.degerlendirme.length > 0 ? `<div class="mt-2 text-[11px] text-slate-500 bg-white border border-slate-200 p-2 rounded">Değerlendirmedeki Birimler: ${formatArray(stats.degerlendirme)}</div>` : ''}
            </div>
            
            <div class="flex flex-col p-3 bg-slate-50 rounded-lg text-[13px]">
                <div><i class="fas fa-truck text-pink-600 w-5"></i> <strong>Firmaya Teslim:</strong> Toplam <strong>${stats.teslim.length}</strong> birim firmaya teslim edilmiş olup süreç takibindedir.</div>
            </div>
            
            <div class="flex flex-col p-3 bg-slate-50 rounded-lg text-[13px] border-none shadow-none">
                <div><i class="fas fa-info-circle text-slate-500 w-5"></i> <strong>Diğer Çalışma Aşamasındaki Birimler:</strong> Kalan birimlerin aşama durumları ve dağılımları aşağıda detaylandırılmıştır.</div>
            </div>
        </div>

        ${digerleriHtml}
    `;
    
    document.getElementById('reportContentContainer').innerHTML = html;
}

function exportReportToWord() {
    if (!computedReportData) { showToast("Hata", "Önce rapor oluşturmalısınız.", "error"); return; }
    
    const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = docx;
    
    let wordChildren = [
        new Paragraph({ text: "BİLGİ NOTU", heading: HeadingLevel.HEADING_2, alignment: AlignmentType.CENTER }),
        new Paragraph({ text: "MERSİN İLİ KADASTRO GÜNCELLEME ÇALIŞMALARI\n(MRS-ANM II GÜNCELLEME İŞİ)\n", heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER }),
        new Paragraph({
            children: [
                new TextRun("Mersin ili genelinde (MRS-ANM II Güncelleme İşi) yürütülen güncelleme çalışmaları kapsamında toplam "),
                new TextRun({ text: `${computedReportData.totalBirim}`, bold: true }),
                new TextRun(" adet birimde, "),
                new TextRun({ text: `${computedReportData.totalIDO.toLocaleString('tr-TR')}`, bold: true }),
                new TextRun(" adet İDÖ parseli ve "),
                new TextRun({ text: `${computedReportData.totalIhaleParsel.toLocaleString('tr-TR')}`, bold: true }),
                new TextRun(" adet parselde çalışmalar sürdürülmektedir.")
            ],
            spacing: { after: 400, line: 360 }
        }),
        
        new Paragraph({ text: "YATIRIM VE İLERLEME DURUMU:", bold: true, spacing: { after: 200 } }),
        new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Sözleşme Tutarı: ", bold: true }),
                new TextRun(`₺ ${computedReportData.yatirim.sozlesme.toLocaleString('tr-TR')} `),
                new TextRun({ text: "  |  Ödenen Hakediş: ", bold: true }),
                new TextRun(`₺ ${computedReportData.yatirim.odenen.toLocaleString('tr-TR')} `),
                new TextRun({ text: "  |  Kalan: ", bold: true }),
                new TextRun(`₺ ${computedReportData.yatirim.kalan.toLocaleString('tr-TR')}`)
            ],
            spacing: { after: 100, line: 360 }
        }),
        new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Proje Süresi Kullanımı: ", bold: true }),
                new TextRun(`%${computedReportData.yatirim.sureYuzde.toFixed(0)} `),
                new TextRun({ text: "  |  Fiziksel Tamamlanma: ", bold: true }),
                new TextRun(`%${computedReportData.yatirim.fiziksel.toFixed(0)} `),
                new TextRun({ text: "  |  Nakdi Tamamlanma: ", bold: true }),
                new TextRun(`%${computedReportData.yatirim.nakdi.toFixed(0)}`)
            ],
            spacing: { after: 400, line: 360 }
        }),

        new Paragraph({ text: "SÜREÇ ÖZETİ:", bold: true, spacing: { after: 200 } }),
        
        new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Bilgilendirme İlanı: ", bold: true }),
                new TextRun(`Toplam ${computedReportData.stats.bilgilendirme.length} birimin bilgilendirme ilanı yapılmıştır.`)
            ],
            spacing: { after: 200, line: 360 }
        }),
        new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Komisyon Çalışmaları: ", bold: true }),
                new TextRun(`Toplam ${computedReportData.stats.komisyon.length} birimin komisyon çalışmaları tamamlanmıştır.`)
            ],
            spacing: { after: 200, line: 360 }
        }),
        new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Kesin Askı İlanı: ", bold: true }),
                new TextRun(`Toplam ${computedReportData.stats.kesinAski.length} birimin kesin askı ilanı gerçekleştirilmiştir.`)
            ],
            spacing: { after: 200, line: 360 }
        }),
        new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Değerlendirme Aşaması: ", bold: true }),
                new TextRun(`Toplam ${computedReportData.stats.degerlendirme.length} birimde değerlendirme çalışmaları aktif olarak sürmektedir.`)
            ],
            spacing: { after: 50, line: 360 }
        })
    ];

    if (computedReportData.stats.degerlendirme.length > 0) {
        wordChildren.push(new Paragraph({
            children: [
                new TextRun({ text: `Değerlendirmedeki Birimler: `, bold: true }),
                new TextRun(computedReportData.stats.degerlendirme.join(', '))
            ],
            spacing: { after: 200, line: 360 }
        }));
    } else {
        wordChildren.push(new Paragraph({ spacing: { after: 200, line: 360 } }));
    }

    wordChildren.push(
        new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Firmaya Teslim: ", bold: true }),
                new TextRun(`Toplam ${computedReportData.stats.teslim.length} birim firmaya teslim edilmiş olup süreç takibindedir.`)
            ],
            spacing: { after: 200, line: 360 }
        })
    );

    if (Object.keys(computedReportData.stats.digerleri).length > 0) {
        wordChildren.push(new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Diğer Çalışma Aşamasındaki Birimler: ", bold: true }),
                new TextRun("Kalan birimlerin aşama durumları ve dağılımları aşağıda detaylandırılmıştır:")
            ],
            spacing: { after: 300, line: 360 }
        }));
        
        const priority = { 
            "ALTLIK YAPILANLAR": 1,
            "UÇUŞ YAPILANLAR": 2, 
            "UÇUŞ BEKLEYENLER": 3,
            "UÇUŞ KIYMETLENDİRME BEKLEYENLER": 4, 
            "DEĞERLENDİRMESİ BİTENLER": 5, 
            "DEĞERLENDİRME DEVAM EDENLER": 6 
        };

        const sortedKeys = Object.keys(computedReportData.stats.digerleri).sort((a, b) => {
            let valA = priority[a] || 99;
            let valB = priority[b] || 99;
            if (valA !== valB) return valA - valB;
            return a.localeCompare(b);
        });

        for (const durum of sortedKeys) {
            const birimler = computedReportData.stats.digerleri[durum];
            
            wordChildren.push(new Paragraph({
                children: [
                    new TextRun({ text: `${durum}\t\t\t\t\t\t\t\t${birimler.length} Birim`, bold: true, size: 24 })
                ],
                spacing: { after: 100, line: 360 }
            }));

            wordChildren.push(new Paragraph({
                children: [
                    new TextRun({ text: birimler.join(', '), size: 20 })
                ],
                spacing: { after: 300, line: 360 }
            }));
        }
    } else {
        wordChildren.push(new Paragraph({
            bullet: { level: 0 },
            children: [
                new TextRun({ text: "Diğer Çalışma Aşamasındaki Birimler: ", bold: true }),
                new TextRun("Bulunmamaktadır.")
            ],
            spacing: { after: 200, line: 360 }
        }));
    }

    const doc = new Document({
        sections: [{ properties: {}, children: wordChildren }]
    });

    Packer.toBlob(doc).then(blob => {
        saveAs(blob, `Mersin_Kadastro_Raporu_${new Date().toLocaleDateString('tr-TR')}.docx`);
        showToast("Başarılı", "Word Belgesi başarıyla indirildi.", "success");
    }).catch(err => {
        showToast("Hata", "Word Belgesi oluşturulamadı.", "error");
    });
}

async function exportReportToPDF() {
    if (!computedReportData || !computedReportData.totalBirim) {
        showToast("Hata", "Önce rapor oluşturmalısınız.", "error");
        return;
    }

    const container = document.getElementById('reportContentContainer');
    showToast("Hazırlanıyor...", "PDF Raporu oluşturuluyor...", "info");

    const originalHeight = container.style.height;
    const originalMaxHeight = container.style.maxHeight;
    const originalOverflow = container.style.overflow;
    
    container.style.height = 'auto';
    container.style.maxHeight = 'none';
    container.style.overflow = 'visible';

    try {
        const canvas = await html2canvas(container, {
            scale: 2, 
            useCORS: true,
            backgroundColor: '#ffffff'
        });

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = pdf.internal.pageSize.getHeight();
        const margin = 10;
        const availableWidth = pdfWidth - (margin * 2);
        const usableHeight = pdfHeight - (margin * 2);
        const pageHeightOnCanvas = Math.floor(usableHeight * canvas.width / availableWidth);
        const canvasScale = canvas.width / container.getBoundingClientRect().width;
        const containerTop = container.getBoundingClientRect().top;
        const protectedCards = Array.from(container.querySelectorAll('.report-other-status-card')).map((card) => {
            const rect = card.getBoundingClientRect();
            return {
                top: Math.round((rect.top - containerTop + container.scrollTop) * canvasScale),
                bottom: Math.round((rect.bottom - containerTop + container.scrollTop) * canvasScale)
            };
        });

        // Sayfa sonunu, mümkün olduğunda "Diğer Çalışma Aşaması" kartının üstüne taşır.
        // Böylece tek kart iki PDF sayfasına bölünmez.
        const pageSlices = [];
        let sliceTop = 0;
        while (sliceTop < canvas.height) {
            const idealBottom = Math.min(sliceTop + pageHeightOnCanvas, canvas.height);
            let sliceBottom = idealBottom;
            const crossingCard = protectedCards.find((card) => card.top < idealBottom && card.bottom > idealBottom);
            if (crossingCard && crossingCard.top - sliceTop >= 80) {
                sliceBottom = crossingCard.top;
            }
            if (sliceBottom <= sliceTop) sliceBottom = idealBottom;
            pageSlices.push({ top: sliceTop, height: sliceBottom - sliceTop });
            sliceTop = sliceBottom;
        }

        pageSlices.forEach((slice, index) => {
            if (index > 0) pdf.addPage();
            const pageCanvas = document.createElement('canvas');
            pageCanvas.width = canvas.width;
            pageCanvas.height = slice.height;
            pageCanvas.getContext('2d').drawImage(canvas, 0, slice.top, canvas.width, slice.height, 0, 0, canvas.width, slice.height);
            const sliceHeightInMm = slice.height * availableWidth / canvas.width;
            pdf.addImage(pageCanvas.toDataURL('image/jpeg', 1.0), 'JPEG', margin, margin, availableWidth, sliceHeightInMm);
        });

        pdf.save(`Mersin_Kadastro_Raporu_${new Date().toLocaleDateString('tr-TR')}.pdf`);
        showToast("Başarılı", "PDF başarıyla indirildi.", "success");
    } catch (err) {
        showToast("Hata", "PDF oluşturulamadı.", "error");
    } finally {
        container.style.height = originalHeight;
        container.style.maxHeight = originalMaxHeight;
        container.style.overflow = originalOverflow;
    }
}
// =====================================================================

// ====================== GELİŞMİŞ PDF YAZDIRMA (TABLO) ======================
function openPdfModal() { document.getElementById('pdfModal').classList.remove('hidden'); }
function closePdfModal() { document.getElementById('pdfModal').classList.add('hidden'); }

function updateSplitLabels() {
    const val = parseInt(document.getElementById('pdfSplitRow').value) || 32;
    document.getElementById('split1Lbl').innerText = val;
    document.getElementById('split2Lbl').innerText = val + 1;
}

function createPrintTable(items) {
    let html = '';
    
    const cols = [
        {n: "S.N.", w: 50}, {n: "İlçe", w: 120}, {n: "Mahalle", w: 180},
        {n: "T. Parsel", w: 80}, {n: "İDÖ", w: 60}, {n: "22-A", w: 80},
        {n: "EK-1", w: 60}, {n: "Kad. İşlem", w: 90}, {n: "İhale Parseli", w: 110},
        {n: "Görevliler (Müh. & Tek.)", w: 260}, {n: "Genel Durum", w: 220},
        {n: "Altlık Durum", w: 140}, {n: "Uçuş Tarihi", w: 130},
        {n: "Uçuş Kıymet.", w: 140}, {n: "Değerlendirme", w: 140},
        {n: "Bilgilendirme", w: 130}, {n: "Komisyon", w: 140},
        {n: "Kesin Askı", w: 130}, {n: "Notlar", w: 800}
    ];
    const totalColumnWidth = cols.reduce((total, col) => total + col.w, 0);
    html = `<style>.ihale-pdf-table th,.ihale-pdf-table td {box-sizing:border-box;overflow-wrap:anywhere;line-height:1.25}.ihale-pdf-table td {padding:5px 4px !important}.ihale-pdf-table td:last-child {line-height:1.3}.ihale-pdf-table td span {padding:4px !important}</style><table class="ihale-pdf-table" style="width:3200px; border-collapse:collapse; font-family:sans-serif; font-size:13px; background:white; table-layout:fixed;"><colgroup>${cols.map(col => `<col style="width:${col.w / totalColumnWidth * 100}%">`).join('')}</colgroup><thead><tr>`;
    
    cols.forEach(c => html += `<th style="background-color:#0f172a; color:white; padding:8px 4px; border:1px solid #64748b; text-align:center; font-weight:bold;">${c.n}</th>`);
    html += '</tr></thead><tbody>';

    const getStatusBadge = (val, isGenelDurum = false) => {
        if(!val || val === '-' || val === 'Yapılmadı' || val === 'HERHANGİ BİRŞEY YAPILMADI') return `<span style="background-color:#f1f5f9; color:#475569; padding:6px; border-radius:6px; font-weight:bold; display:block; text-align:center; border: 1px solid #cbd5e1;">${val||'Yapılmadı'}</span>`;
        if (isGenelDurum) {
            const colors = getStringColorInfo(val);
            return `<span style="background-color:${colors.bg}; color:${colors.text}; border: 1px solid ${colors.border}; padding:6px; border-radius:6px; font-weight:bold; display:block; text-align:center;">${val}</span>`;
        }
        if(val.includes('BİTTİ') || val.includes('YAPILDI') || val === 'Yapıldı') return `<span style="background-color:#d1fae5; color:#047857; border:1px solid #6ee7b7; padding:6px; border-radius:6px; font-weight:bold; display:block; text-align:center;">${val}</span>`;
        return `<span style="background-color:#fef3c7; color:#b45309; border:1px solid #fcd34d; padding:6px; border-radius:6px; font-weight:bold; display:block; text-align:center;">${val}</span>`;
    };

    const formatNotlar = (text) => {
        if (!text) return '-';
        return text.split('\n').filter(n => n.trim() !== '').map(line => `• ${line.trim()}`).join('<br>');
    };

    items.forEach(item => {
        const trDate = (val) => val ? new Date(val).toLocaleDateString('tr-TR') : '-';
        const personeller = `<div style="text-align:left;"><span style="color:#1e40af; font-weight:900;">Müh:</span> ${item.muhendis || '-'}<br><span style="color:#1e40af; font-weight:900;">Tek:</span> ${item.tekniker || '-'}</div>`;
        const getDateBadge = (val) => val ? `<span style="background-color:#e0e7ff; color:#3730a3; padding:6px; border-radius:6px; font-weight:bold; display:block; text-align:center;">${trDate(val)}</span>` : '-';
        
        html += `<tr>
            <td style="text-align:center; font-weight:bold; font-size:14px; padding:8px 4px; border:1px solid #cbd5e1;">${item.sn || ''}</td>
            <td style="font-weight:bold; font-size:13px; padding:8px 4px; border:1px solid #cbd5e1;">${item.ilce || ''}</td>
            <td style="font-weight:bold; color:#2563eb; font-size:13px; padding:8px 4px; border:1px solid #cbd5e1;">${item.mahalle || ''}</td>
            <td style="text-align:center; font-size:12px; padding:8px 4px; border:1px solid #cbd5e1;">${item.toplam_parsel || 0}</td>
            <td style="text-align:center; font-size:12px; padding:8px 4px; border:1px solid #cbd5e1;">${item.ido || 0}</td>
            <td style="text-align:center; font-size:12px; padding:8px 4px; border:1px solid #cbd5e1;">${item.yirmi_iki_a || 0}</td>
            <td style="text-align:center; font-size:12px; padding:8px 4px; border:1px solid #cbd5e1;">${item.ek_1 || 0}</td>
            <td style="text-align:center; font-size:12px; padding:8px 4px; border:1px solid #cbd5e1;">${item.kadastro_islem || 0}</td>
            <td style="text-align:center; font-weight:900; font-size:14px; color:#047857; background:#ecfdf5; padding:8px 4px; border:1px solid #cbd5e1;">${(Number(item.parsel) || 0).toLocaleString('tr-TR')}</td>
            <td style="font-size:12px; color:#334155; padding:8px 6px; border:1px solid #cbd5e1;">${personeller}</td>
            <td style="padding:8px 4px; border:1px solid #cbd5e1;">${getStatusBadge(item.genel_durum, true)}</td>
            <td style="padding:8px 4px; border:1px solid #cbd5e1;">${getStatusBadge(item.altlik_durum)}</td>
            <td style="padding:8px 4px; border:1px solid #cbd5e1;">${getDateBadge(item.ucus_tarihi)}</td>
            <td style="padding:8px 4px; border:1px solid #cbd5e1;">${getStatusBadge(item.ucus_kiymet_durum)}</td>
            <td style="padding:8px 4px; border:1px solid #cbd5e1;">${getStatusBadge(item.degerlendirme_durum)}</td>
            <td style="padding:8px 4px; border:1px solid #cbd5e1;">${getDateBadge(item.bilgilendirme_tarihi)}</td>
            <td style="padding:8px 4px; border:1px solid #cbd5e1;">${getStatusBadge(item.komisyon_durum)}</td>
            <td style="padding:8px 4px; border:1px solid #cbd5e1;">${getDateBadge(item.kesin_aski_tarihi)}</td>
            <td style="font-size:11px; padding:8px 4px; border:1px solid #cbd5e1; overflow:hidden; text-align:left;">${formatNotlar(item.notlar)}</td>
        </tr>`;
    });
    html += '</tbody></table>';
    return html;
}

async function exportToPDF(exportType) {
    const splitSn = parseInt(document.getElementById('pdfSplitRow').value) || 32;
    closePdfModal();
    
    const overlay = document.createElement('div');
    overlay.className = "fixed inset-0 bg-white z-[99998] flex flex-col items-center justify-center gap-4";
    overlay.innerHTML = '<i class="fas fa-spinner fa-spin text-6xl text-blue-600"></i><span class="text-xl font-bold text-slate-700">Yüksek Kaliteli PDF Oluşturuluyor... Lütfen Bekleyin.</span>';
    document.body.appendChild(overlay);

    const origScrollX = window.scrollX;
    const origScrollY = window.scrollY;
    window.scrollTo(0, 0);

    const wrapper = document.createElement('div');
    wrapper.style.position = 'absolute';
    wrapper.style.top = '0';
    wrapper.style.left = '0';
    wrapper.style.width = '3200px';
    wrapper.style.backgroundColor = 'white';
    wrapper.style.zIndex = '-9999'; 
    document.body.appendChild(wrapper);

    data.forEach((d, i) => d.sn = i + 1); 

    let dataToProcess = [];
    if (exportType === 'page1') dataToProcess = data.filter(d => d.sn <= splitSn);
    else if (exportType === 'page2') dataToProcess = data.filter(d => d.sn > splitSn);
    else dataToProcess = [...data];

    const chunks = [];
    if (exportType === 'all') {
        const p1 = data.filter(d => d.sn <= splitSn);
        const p2 = data.filter(d => d.sn > splitSn);
        if(p1.length > 0) chunks.push(p1);
        if(p2.length > 0) chunks.push(p2);
    } else {
        chunks.push(dataToProcess);
    }

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({orientation:'landscape', unit:'mm', format:'a3'});
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    try {
        for (let i = 0; i < chunks.length; i++) {
            if (chunks[i].length === 0) continue;
            if (i > 0) pdf.addPage('a3', 'landscape');

            wrapper.innerHTML = createPrintTable(chunks[i]);
            await new Promise(r => setTimeout(r, 600)); 
            
            const canvas = await html2canvas(wrapper, { 
                scale: 2, 
                backgroundColor: '#ffffff', 
                useCORS: true,
                scrollY: -window.scrollY, 
                width: wrapper.offsetWidth,
                height: wrapper.offsetHeight,
                windowWidth: wrapper.offsetWidth,
                windowHeight: wrapper.offsetHeight 
            });
            
            const imgData = canvas.toDataURL('image/jpeg', 1.0);
            const imgProps = pdf.getImageProperties(imgData);
            
            let margin = 5; 
            let maxPdfWidth = pdfWidth - (margin * 2);
            let maxPdfHeight = pdfHeight - (margin * 2);
            
            let scale = Math.min(maxPdfWidth / imgProps.width, maxPdfHeight / imgProps.height);
            let finalWidth = imgProps.width * scale;
            let finalHeight = imgProps.height * scale;

            let xOffset = margin + (maxPdfWidth - finalWidth) / 2;
            let yOffset = margin; 

            pdf.addImage(imgData, 'JPEG', xOffset, yOffset, finalWidth, finalHeight);
        }

        pdf.save(`Ihale_Takip_Tablo_${exportType}_${new Date().toLocaleDateString('tr-TR')}.pdf`);
        showToast("Başarılı", "PDF başarıyla oluşturuldu.", "success");
    } catch (error) {
        showToast("Hata", "PDF oluşturulamadı.", "error");
    } finally {
        document.body.removeChild(wrapper);
        document.body.removeChild(overlay);
        window.scrollTo(origScrollX, origScrollY);
    }
}
// =================================================================

function openDocsModal() { document.getElementById('docsModal').classList.remove('hidden'); fetchDocs(); }
function closeDocsModal() { document.getElementById('docsModal').classList.add('hidden'); }

async function fetchDocs() {
    try {
        const res = await fetch(`https://api.github.com/repos/${_repo}/contents/${_docsPath}?t=${new Date().getTime()}`, {
            headers: { 'Authorization': `Bearer ${_getToken()}`, 'Accept': 'application/vnd.github.v3+json' }, cache: 'no-store'
        });
        if (res.ok) renderDocs(await res.json());
        else if (res.status === 404) renderDocs([]); 
        else throw new Error('Belgeler çekilemedi');
    } catch (e) {
        document.getElementById('docsListContainer').innerHTML = `<div class="text-center text-red-500 text-xs py-4">Belgeler yüklenemedi.</div>`;
    }
}

function renderDocs(files) {
    const container = document.getElementById('docsListContainer');
    if (files.length === 0) { container.innerHTML = `<div class="text-center text-slate-400 text-xs py-4">Henüz belge yüklenmemiş.</div>`; return; }
    let html = '<div class="flex flex-col gap-2">';
    files.forEach(file => {
        if(file.name.endsWith('.pdf')) {
            html += `<div class="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition">
                <div class="flex items-center gap-3 cursor-pointer overflow-hidden flex-1" onclick="window.open('${file.download_url}', '_blank')">
                    <div class="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0"><i class="fas fa-file-pdf text-red-500 text-lg"></i></div>
                    <div class="flex flex-col min-w-0"><span class="text-sm font-bold text-slate-700 truncate">${file.name}</span><span class="text-[10px] text-slate-400 uppercase">PDF Belgesi</span></div>
                </div>
                ${isAdmin ? `<button onclick="deleteDoc('${file.path}', '${file.sha}')" class="w-8 h-8 rounded-full bg-red-50 text-red-500 hover:bg-red-100 flex items-center justify-center flex-shrink-0 transition ml-2"><i class="fas fa-trash-alt text-xs"></i></button>` : ''}
            </div>`;
        }
    });
    container.innerHTML = html + '</div>';
}

async function handleDocUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.type !== "application/pdf") return showToast("Hata", "Sadece PDF dosyaları yüklenebilir.", "error");
    showToast("Yükleniyor...", "Belge GitHub'a aktarılıyor.", "info");
    
    const reader = new FileReader();
    reader.onload = async function(e) {
        const base64Data = e.target.result.split(',')[1];
        const safeName = file.name.replace(/\s+/g, '_'); 
        try {
            const body = { message: `Belge eklendi: ${safeName}`, content: base64Data };
            const res = await fetch(`https://api.github.com/repos/${_repo}/contents/${_docsPath}/${safeName}`, {
                method: 'PUT', headers: { 'Authorization': `Bearer ${_getToken()}`, 'Accept': 'application/vnd.github.v3+json', 'Content-Type': 'application/json' }, body: JSON.stringify(body)
            });
            if (res.ok) { showToast("Başarılı", "Belge sisteme yüklendi.", "success"); fetchDocs(); }
            else throw new Error("Yükleme hatası");
        } catch(err) { showToast("Hata", "Belge yüklenemedi.", "error"); }
    };
    reader.readAsDataURL(file);
    event.target.value = ''; 
}

async function deleteDoc(path, sha) {
    if(!confirm("Bu belgeyi kalıcı olarak silmek istediğinize emin misiniz?")) return;
    showToast("Siliniyor...", "Belge kaldırılıyor.", "info");
    try {
        const body = { message: `Belge silindi: ${path}`, sha: sha };
        const res = await fetch(`https://api.github.com/repos/${_repo}/contents/${path}`, {
            method: 'DELETE', headers: { 'Authorization': `Bearer ${_getToken()}`, 'Accept': 'application/vnd.github.v3+json', 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        });
        if(res.ok) { showToast("Silindi", "Belge başarıyla kaldırıldı.", "success"); fetchDocs(); }
        else throw new Error("Silme hatası");
    } catch(err) { showToast("Hata", "Belge silinemedi.", "error"); }
}

function toggleRegion(regionId) {
    const content = document.getElementById(`content-${regionId}`);
    const isHidden = content.classList.contains('hidden');
    
    // Açık olanları kapat (Accordion özelliği)
    document.getElementById('content-region1').classList.add('hidden');
    document.getElementById('icon-region1').classList.remove('rotate-180');
    document.getElementById('content-region2').classList.add('hidden');
    document.getElementById('icon-region2').classList.remove('rotate-180');
    
    if (isHidden) {
        content.classList.remove('hidden');
        document.getElementById(`icon-${regionId}`).classList.add('rotate-180');
        if (regionId === 'region1') activeRegionFilter = ["ANAMUR", "BOZYAZI"];
        else if (regionId === 'region2') activeRegionFilter = ["SİLİFKE", "GÜLNAR", "AYDINCIK"];
    } else {
        activeRegionFilter = null;
    }
    
    updateFilterBanner();
    renderTable();
}

function updateFilterBanner() {
    let texts = [];
    if (activeRegionFilter) {
        if (activeRegionFilter.includes('ANAMUR')) texts.push('Bölge: Anamur-Bozyazı');
        else texts.push('Bölge: Silifke-Gülnar-Aydıncık');
    }
    if (activePersonFilter) texts.push(`Personel: ${activePersonFilter}`);
    if (activeCardFilter) {
        if (activeCardFilter.field === "person_status") texts.push(`Personel: ${activeCardFilter.person} — ${activeCardFilter.label}`);
        else texts.push(`${activeCardFilter.label} (${activeCardFilter.val})`);
    }
    
    const banner = document.getElementById('activeFilterBanner');
    if (texts.length > 0) {
        document.getElementById('filterNameDisplay').innerText = texts.join(' | ');
        banner.classList.remove('hidden');
    } else banner.classList.add('hidden');
}

function clearAllFilters() {
    activePersonFilter = null; activeCardFilter = null; activeRegionFilter = null;
    document.getElementById('statusFilter').value = ""; document.getElementById('globalSearch').value = "";
    
    document.getElementById('content-region1').classList.add('hidden');
    document.getElementById('icon-region1').classList.remove('rotate-180');
    document.getElementById('content-region2').classList.add('hidden');
    document.getElementById('icon-region2').classList.remove('rotate-180');
    
    updateFilterBanner(); renderTable();
}

function togglePersonFilter(personName) {
    const isSamePerson = activePersonFilter === personName && !activeCardFilter;
    activePersonFilter = isSamePerson ? null : personName;
    activeCardFilter = null;
    document.getElementById('globalSearch').value = "";
    document.getElementById('statusFilter').value = "";
    updateFilterBanner();
    renderTable();
}

function setPersonStatusFilter(personName, statusKey, label) {
    const isSame = activeCardFilter && activeCardFilter.field === "person_status" && activeCardFilter.person === personName && activeCardFilter.val === statusKey;
    activeCardFilter = isSame ? null : { field: "person_status", person: personName, label, val: statusKey };
    activePersonFilter = null;
    activeRegionFilter = null;
    document.getElementById('globalSearch').value = "";
    document.getElementById('statusFilter').value = "";
    document.getElementById('content-region1').classList.add('hidden');
    document.getElementById('icon-region1').classList.remove('rotate-180');
    document.getElementById('content-region2').classList.add('hidden');
    document.getElementById('icon-region2').classList.remove('rotate-180');
    updateFilterBanner();
    renderTable();
}

function setCardFilter(field, label, val) {
    if (activeCardFilter && activeCardFilter.field === field && activeCardFilter.val === val) activeCardFilter = null;
    else { activeCardFilter = { field, label, val }; activePersonFilter = null; document.getElementById('statusFilter').value = ""; }
    updateFilterBanner(); renderTable();
}

function toggleDropdown(sn) {
    const el = document.getElementById('pers-' + sn);
    if (el.classList.contains('hidden')) { el.classList.remove('hidden'); el.classList.add('flex'); openDropdowns.add(sn); } 
    else { el.classList.add('hidden'); el.classList.remove('flex'); openDropdowns.delete(sn); }
}

function openPersonnelModal() { renderPersonnelList(); document.getElementById('personnelModal').classList.remove('hidden'); }
function closePersonnelModal() { document.getElementById('personnelModal').classList.add('hidden'); }

function addPerson() {
    const role = document.getElementById('newPersonRole').value;
    const nameInput = document.getElementById('newPersonName');
    const name = nameInput.value.trim().toLocaleUpperCase('tr-TR');
    if (!name) return alert("Lütfen bir isim girin.");
    if (personnel[role].includes(name)) return alert("Bu personel zaten ekli.");
    personnel[role].push(name);
    localStorage.setItem('customPersonnel', JSON.stringify(personnel));
    nameInput.value = ""; renderPersonnelList(); renderTable(); showToast("Eklendi", `${name} listeye eklendi.`);
}

function removePerson(role, index) {
    if(confirm("Bu personeli listeden silmek istediğinize emin misiniz?")) {
        personnel[role].splice(index, 1);
        localStorage.setItem('customPersonnel', JSON.stringify(personnel));
        renderPersonnelList(); renderTable();
    }
}

const roleNames = { muhendis: "Mühendisler", tekniker: "Teknikerler", kadastro: "Kadastro Üyeleri", fen: "Fen Kontrol", tas: "Tas. Kontrol" };

function renderPersonnelList() {
    let html = "";
    for (const [key, list] of Object.entries(personnel)) {
        html += `<div class="mb-4"><h4 class="font-bold text-xs text-slate-500 mb-2 uppercase border-b border-slate-200 pb-1">${roleNames[key]}</h4><div class="flex flex-wrap gap-2">`;
        list.forEach((name, idx) => {
            html += `<span class="bg-white border border-slate-200 text-slate-700 text-xs font-semibold px-2.5 py-1.5 rounded shadow-sm flex items-center gap-2">${name} <i class="fas fa-times text-red-400 hover:text-red-600 cursor-pointer ml-1" onclick="removePerson('${key}', ${idx})"></i></span>`;
        });
        html += `</div></div>`;
    }
    document.getElementById('personnelListContainer').innerHTML = html;
}

function createSelect(currentValue, list, sn, field, roleLabel) {
    const roleSpan = `<span class="text-[10px] text-slate-500 font-medium ml-1 shrink-0">(${roleLabel})</span>`;
    if (!isAdmin) return `<div class="flex items-center justify-between py-1 border-b border-slate-100 last:border-0 hover:bg-slate-50/50 rounded px-1"><span class="font-bold text-slate-700 text-[11px] truncate">${currentValue || '-'}</span> ${roleSpan}</div>`;
    let options = `<option value="">- Atanmadı -</option>` + list.map(name => `<option value="${name}" ${name === currentValue ? 'selected' : ''}>${name}</option>`).join('');
    return `<div class="flex items-center justify-between py-0.5 border-b border-slate-100 last:border-0 hover:bg-white rounded px-1 group"><select onchange="updateValue(${sn}, '${field}', this.value)" class="w-full font-bold text-[11px] outline-none bg-transparent cursor-pointer text-blue-700 group-hover:text-blue-800">${options}</select><div class="flex items-center flex-shrink-0">${currentValue ? `<i class="fas fa-times text-red-400 hover:text-red-600 cursor-pointer mx-1" onclick="updateValue(${sn}, '${field}', '')" title="Personeli Kaldır"></i>` : ''}${roleSpan}</div></div>`;
}

function createStatusSelect(val, sn, field) {
    const opts = ["Yapılmadı", "Devam Ediyor", "Yapıldı"];
    val = val || "Yapılmadı";
    let colorClass = "text-slate-600 bg-slate-100";
    if(val === "Devam Ediyor") colorClass = "text-amber-700 bg-amber-100 border border-amber-200";
    if(val === "Yapıldı") colorClass = "text-emerald-700 bg-emerald-100 border border-emerald-200";

    let options = opts.map(o => `<option value="${o}" ${o===val?'selected':''}>${o}</option>`).join('');
    return `<select onchange="updateValue(${sn}, '${field}', this.value)" class="w-full text-[11px] font-bold ${colorClass} outline-none cursor-pointer p-1.5 rounded-md hover:opacity-90 text-center transition-colors shadow-sm">${options}</select>`;
}

function createGenelDurumSelect(val, sn, field) {
    val = (val || "HERHANGİ BİRŞEY YAPILMADI").trim();
    const colors = getStringColorInfo(val);

    let mevcutDurumlar = [...durumListesi];
    if(val && val !== "HERHANGİ BİRŞEY YAPILMADI" && !mevcutDurumlar.includes(val)){
        mevcutDurumlar.unshift(val);
    }

    let options = mevcutDurumlar.map(o => `<option value="${o}" ${o.trim() === val ? 'selected' : ''}>${o}</option>`).join('');
    return `<select onchange="updateValue(${sn}, '${field}', this.value)" class="w-full text-[10px] font-bold outline-none cursor-pointer p-1.5 rounded-md hover:opacity-90 text-center transition-colors whitespace-normal h-full shadow-sm leading-tight" style="background-color:${colors.bg}; color:${colors.text}; border: 1px solid ${colors.border};">${options}</select>`;
}

function createDateInput(val, sn, field) {
    val = val || "";
    let colorClass = val ? "text-indigo-800 bg-indigo-200 border border-indigo-300" : "text-slate-600 bg-slate-50";
    return `<input type="date" value="${val}" onchange="updateValue(${sn}, '${field}', this.value)" class="w-full text-[11px] font-bold ${colorClass} outline-none cursor-pointer p-1.5 rounded-md hover:opacity-90 text-center transition-colors shadow-sm">`;
}

function reorderData(fromSn, toSn) {
    const fromIndex = data.findIndex(d => d.sn === fromSn);
    const toIndex = data.findIndex(d => d.sn === toSn);
    const [movedItem] = data.splice(fromIndex, 1);
    data.splice(toIndex, 0, movedItem);
    
    data.forEach((d, i) => d.sn = i + 1);
    localStorage.setItem('ihaleData', JSON.stringify(data));
    setUnsavedState(true); renderTable();
}

function renderTable() {
    const searchText = document.getElementById('globalSearch').value.toLowerCase();
    const statusText = document.getElementById('statusFilter').value;
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = "";

    const filtered = data.filter(item => {
        const matchesSearch = (item.ilce || '').toLowerCase().includes(searchText) || (item.mahalle || '').toLowerCase().includes(searchText);
        const matchesPerson = !activePersonFilter || [item.muhendis, item.tekniker, item.kadastro, item.fen, item.tas].includes(activePersonFilter);
        const matchesStatus = !statusText || (item.genel_durum || "HERHANGİ BİRŞEY YAPILMADI").trim() === statusText.trim();
        const matchesRegion = !activeRegionFilter || activeRegionFilter.includes(item.ilce);
        
        let matchesCard = true;
        if (activeCardFilter) {
            const f = activeCardFilter.field;
            const v = activeCardFilter.val;
            if (f === "person_status") {
                const statusByKey = {
                    degerlendirmede: "DEĞERLENDİRMEDE",
                    firmaTeslim: "FİRMAYA TESLİM EDİLDİ",
                    biten: "TESCİLİ BİTTİ"
                };
                matchesCard = [item.muhendis, item.tekniker].includes(activeCardFilter.person)
                    && (v === 'bilgilendirme' ? !!item.bilgilendirme_tarihi
                        : v === 'kesinAski' ? !!item.kesin_aski_tarihi
                        : v === 'kalan' ? !item.bilgilendirme_tarihi
                        : String(item.genel_durum || "").trim().toLocaleUpperCase("tr-TR") === statusByKey[v]);
            } else if (f === 'firma_delivery') {
                matchesCard = getFirmaDeliveryStage(item) === v;
            } else if (f === 'ucus_tarihi' || f === 'bilgilendirme_tarihi' || f === 'kesin_aski_tarihi') {
                const isDone = !!item[f];
                matchesCard = (v === 'Yapıldı' && isDone) || (v === 'Yapılmadı' && !isDone);
            } else {
                const currentVal = item[f] || "Yapılmadı";
                matchesCard = (currentVal === v);
            }
        }
        return matchesSearch && matchesPerson && matchesStatus && matchesCard && matchesRegion;
    });
    
    currentFilteredData = filtered;
    renderDeadlineWarnings(filtered);

    const editableClass = isAdmin ? "editable-cell cursor-text hover:bg-slate-100" : "";
    const editableAttr = isAdmin ? 'contenteditable="true"' : '';
    const canDrag = isAdmin && !searchText && !statusText && !activePersonFilter && !activeCardFilter && !activeRegionFilter;

    filtered.forEach(item => {
        const row = document.createElement('tr');
        row.className = `district-row district-${item.ilce} hover:bg-slate-50/80 transition-colors group`;
        
        if (canDrag) {
            row.draggable = true;
            row.addEventListener('dragstart', (e) => {
                draggedSn = item.sn;
                e.dataTransfer.effectAllowed = 'move';
                row.classList.add('opacity-50', 'bg-slate-100');
            });
            row.addEventListener('dragover', (e) => { e.preventDefault(); row.classList.add('border-t-2', 'border-blue-500'); });
            row.addEventListener('dragleave', () => { row.classList.remove('border-t-2', 'border-blue-500'); });
            row.addEventListener('drop', (e) => {
                e.preventDefault();
                row.classList.remove('border-t-2', 'border-blue-500');
                if(draggedSn && draggedSn !== item.sn) reorderData(draggedSn, item.sn);
            });
            row.addEventListener('dragend', () => { row.classList.remove('opacity-50', 'bg-slate-100'); draggedSn = null; });
        }

        const parselNum = Number(item.parsel) || 0;
        const hasNote = (item.notlar || '').trim() !== '';
        const noteLineCount = getNoteLines(item.notlar).length;
        const allNotesComplete = hasNote && getNoteCompletionStates(item, noteLineCount).every(Boolean);
        
        row.innerHTML = `
            <td class="p-3 text-slate-400 font-medium text-center">${canDrag ? '<i class="fas fa-grip-vertical drag-handle mr-2" title="Sıralamayı değiştirmek için sürükle"></i>' : ''}${item.sn}</td>
            <td class="p-3 font-bold text-slate-700">${item.ilce || ''}</td>
            <td class="p-3 font-semibold text-blue-600">
                <div class="flex items-center gap-2" title="${item.mahalle || ''}">
                    <span class="truncate max-w-[130px]">${item.mahalle || ''}</span>
                    <a href="https://maps.google.com/?q=${encodeURIComponent((item.mahalle || '') + ' Mahallesi, ' + (item.ilce || '') + ', Mersin')}&t=k" target="_blank" class="text-slate-400 hover:text-red-500 transition-colors"><i class="fas fa-map-marker-alt"></i></a>
                </div>
                ${item.plan_personel_hedef || item.plan_kesin_hedef ? `<div class="text-[9px] font-normal text-slate-500 mt-1 leading-relaxed">${item.plan_personel_hedef ? `Personel: ${formatPlanningDate(item.plan_personel_hedef)}` : ''}${item.plan_personel_hedef && item.plan_kesin_hedef ? '<br>' : ''}${item.plan_kesin_hedef ? `<span class="text-indigo-700 font-bold">Kesin: ${formatPlanningDate(item.plan_kesin_hedef)}</span>` : ''}</div>` : ''}
            </td>
            
            <td class="p-3 text-center text-slate-600 font-medium ${editableClass}" ${editableAttr} onblur="updateValue(${item.sn}, 'toplam_parsel', this.innerText)">${item.toplam_parsel || 0}</td>
            <td class="p-3 text-center text-slate-600 font-medium ${editableClass}" ${editableAttr} onblur="updateValue(${item.sn}, 'ido', this.innerText)">${item.ido || 0}</td>
            <td class="p-3 text-center text-slate-600 font-medium ${editableClass}" ${editableAttr} onblur="updateValue(${item.sn}, 'yirmi_iki_a', this.innerText)">${item.yirmi_iki_a || 0}</td>
            <td class="p-3 text-center text-slate-600 font-medium ${editableClass}" ${editableAttr} onblur="updateValue(${item.sn}, 'ek_1', this.innerText)">${item.ek_1 || 0}</td>
            <td class="p-3 text-center text-slate-600 font-medium ${editableClass}" ${editableAttr} onblur="updateValue(${item.sn}, 'kadastro_islem', this.innerText)">${item.kadastro_islem || 0}</td>
            <td class="p-4 text-center font-black text-slate-800 bg-emerald-50 ${editableClass}" ${editableAttr} onblur="updateValue(${item.sn}, 'parsel', this.innerText)">${parselNum.toLocaleString('tr-TR')}</td>
            
            <td class="p-2 align-top bg-slate-50/40 min-w-[240px]">
                <div class="flex items-start gap-1">
                    <div class="flex-1">
                        <button onclick="toggleDropdown(${item.sn})" class="w-full text-left px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded flex justify-between items-center text-[10px] font-bold text-slate-600 transition-colors shadow-sm">
                            <span class="truncate mr-2"><i class="fas fa-users text-blue-500 mr-1.5"></i> ${item.muhendis || 'Atanmadı'} & ${item.tekniker || 'Atanmadı'}</span><i class="fas fa-chevron-down text-slate-400"></i>
                        </button>
                        <div id="pers-${item.sn}" class="${openDropdowns.has(item.sn) ? 'flex' : 'hidden'} flex-col gap-1 mt-2 bg-white p-2 rounded-lg border border-slate-100 shadow-sm">
                            ${createSelect(item.muhendis, personnel.muhendis, item.sn, 'muhendis', 'Mühendis')}
                            ${createSelect(item.tekniker, personnel.tekniker, item.sn, 'tekniker', 'Tekniker')}
                            ${createSelect(item.kadastro, personnel.kadastro, item.sn, 'kadastro', 'Kad. Üyesi')}
                            ${createSelect(item.fen, personnel.fen, item.sn, 'fen', 'Fen Kon.')}
                            ${createSelect(item.tas, personnel.tas, item.sn, 'tas', 'Tas. Kon.')}
                        </div>
                    </div>
                    <button onclick="openNoteModal(${item.sn})" class="flex-shrink-0 w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm ${hasNote ? 'bg-amber-100 text-amber-600 border-amber-300 hover:bg-amber-200' : 'bg-white text-slate-400 border-slate-200 hover:bg-slate-50'}" title="Notlar">
                        <i class="fas fa-comment-dots"></i>
                    </button>
                    <button onclick="openNoteModal(${item.sn})" ${hasNote ? '' : 'disabled'} class="flex-shrink-0 w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shadow-sm ${allNotesComplete ? 'bg-emerald-100 text-emerald-600 border-emerald-300 hover:bg-emerald-200' : hasNote ? 'bg-white text-slate-400 border-slate-200 hover:bg-emerald-50 hover:text-emerald-600' : 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed'}" title="Not satırlarını tek tek tamamla">
                        <i class="fas fa-check"></i>
                    </button>
                </div>
            </td>

            <td class="p-2 border-l border-slate-200 bg-slate-50 min-w-[180px]">${createGenelDurumSelect(item.genel_durum, item.sn, 'genel_durum')}</td>
            <td class="p-2 border-l border-slate-100 text-center bg-white/50">${createStatusSelect(item.altlik_durum, item.sn, 'altlik_durum')}</td>
            <td class="p-2 text-center bg-white/50">${createDateInput(item.ucus_tarihi, item.sn, 'ucus_tarihi')}</td>
            <td class="p-2 text-center bg-slate-50/50">${createStatusSelect(item.ucus_kiymet_durum, item.sn, 'ucus_kiymet_durum')}</td>
            <td class="p-2 text-center bg-slate-50/50">${createStatusSelect(item.degerlendirme_durum, item.sn, 'degerlendirme_durum')}</td>
            <td class="p-2 text-center bg-white/50">${createDateInput(item.bilgilendirme_tarihi, item.sn, 'bilgilendirme_tarihi')}</td>
            <td class="p-2 text-center bg-slate-50/50">${createStatusSelect(item.komisyon_durum, item.sn, 'komisyon_durum')}</td>
            <td class="p-2 text-center bg-white/50">${createDateInput(item.kesin_aski_tarihi, item.sn, 'kesin_aski_tarihi')}</td>
        `;
        tableBody.appendChild(row);
    });

    calculateStats(); calculateProgressStats();
    renderPlanningModal();
    refreshManagerNotesReport();
}

function renderDeadlineWarnings(items) {
    const container = document.getElementById('deadlineWarnings');
    if (!container) return;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const getDeadline = (value, dayCount) => {
        if (!value) return null;
        const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
        if (Number.isNaN(date.getTime())) return null;
        date.setDate(date.getDate() + dayCount);
        return date;
    };
    const formatDate = (value) => new Date(`${String(value).slice(0, 10)}T00:00:00`).toLocaleDateString('tr-TR');
    const unitName = (item) => escapeNoteHtml(`${item.ilce || 'İlçe bilgisi yok'} - ${item.mahalle || 'Mahalle bilgisi yok'}`);
    const komisyonBekleyenler = items.filter((item) => {
        const deadline = getDeadline(item.bilgilendirme_tarihi, 15);
        return deadline && today >= deadline && item.komisyon_durum !== 'Yapıldı';
    });
    const devirBekleyenler = items.filter((item) => {
        const deadline = getDeadline(item.kesin_aski_tarihi, 30);
        return deadline && today >= deadline && String(item.genel_durum || '').trim() !== 'DEVİR YAPILDI';
    });
    // Kesin teslim hedefi içinde bulunulan aya düşen birimler; teslim edilmiş / ileri aşamadakiler yeşil tik ile gösterilir
    const monthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const todayKey = `${monthKey}-${String(today.getDate()).padStart(2, '0')}`;
    const monthName = today.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
    // Firmaya teslim ve sonrasındaki tüm durumlar (ilan aşamaları hasPlanningAnnouncement ile kapsanır)
    const isTeslimEdildi = isPlanningDelivered;
    const buAyTeslimHedefleri = items
        .filter((item) => {
            const target = String(item.plan_kesin_hedef || '').slice(0, 7);
            // Bu ayın tüm hedefleri + geçmiş aylardan kalıp hâlâ teslim edilmemiş olanlar
            return target === monthKey || (target && target < monthKey && !isTeslimEdildi(item));
        })
        .sort((a, b) => Number(isTeslimEdildi(a)) - Number(isTeslimEdildi(b)) || String(a.plan_kesin_hedef).localeCompare(String(b.plan_kesin_hedef)));
    const makeTeslimWarning = (itemsToShow) => {
        if (!itemsToShow.length) return '';
        const doneCount = itemsToShow.filter(isTeslimEdildi).length;
        const waitingCount = itemsToShow.length - doneCount;
        const unitTags = itemsToShow.map((item) => {
            const date = formatDate(item.plan_kesin_hedef);
            const engineer = `<span class="text-slate-400 font-medium">· ${escapeNoteHtml(item.muhendis || 'Atanmadı')}</span>`;
            if (isTeslimEdildi(item)) {
                const status = escapeNoteHtml(String(item.genel_durum || 'FİRMAYA TESLİM EDİLDİ').trim());
                return `<span class="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-300 px-2 py-1 text-[10px] font-bold text-slate-700"><i class="fas fa-check-circle text-emerald-600"></i>${unitName(item)} <span class="text-emerald-700">(${date} · ${status})</span>${engineer}</span>`;
            }
            const late = String(item.plan_kesin_hedef).slice(0, 10) < todayKey;
            return `<span class="inline-flex items-center gap-1 rounded-md bg-white/80 border ${late ? 'border-red-300' : 'border-sky-200'} px-2 py-1 text-[10px] font-bold text-slate-700"><i class="fas fa-map-marker-alt ${late ? 'text-red-500' : 'text-sky-500'}"></i>${unitName(item)} <span class="${late ? 'text-red-600' : 'text-slate-400'}">(${date}${late ? ' · gecikti' : ''})</span>${engineer}</span>`;
        }).join('');
        return `<div class="${waitingCount ? 'animate-soft-blink ' : ''}border border-sky-300 bg-sky-50 rounded-xl px-4 py-3 shadow-sm"><div class="flex flex-col md:flex-row md:items-start gap-2"><div class="flex items-center gap-2 flex-shrink-0 text-sky-800 font-extrabold text-sm"><i class="fas fa-truck text-sky-600"></i>Bu Ay Teslim Bekleyenler<span class="rounded-full bg-sky-200 text-sky-900 px-2 py-0.5 text-[10px]">${waitingCount} bekliyor</span>${doneCount ? `<span class="rounded-full bg-emerald-200 text-emerald-900 px-2 py-0.5 text-[10px]"><i class="fas fa-check"></i> ${doneCount} teslim edildi</span>` : ''}</div><div class="text-[11px] text-sky-800 font-medium">Personel Teslim Planı'nda kesin teslim hedefi ${escapeNoteHtml(monthName)} olan birimler ile geçmiş aylardan kalıp henüz teslim edilmeyenler. Firmaya teslim edilen veya ileri aşamaya geçenler yeşil tik ile durumuyla gösterilir.</div></div><div class="flex flex-wrap gap-1.5 mt-2">${unitTags}</div></div>`;
    };
    const makeWarning = (itemsToShow, type) => {
        if (!itemsToShow.length) return '';
        const isKomisyon = type === 'komisyon';
        const title = isKomisyon ? 'Komisyon Bekliyor' : 'Kesin Askıdan İndi. Beklemede';
        const detail = isKomisyon ? 'Bilgilendirme ilanı 15 günlük süresini tamamladı. Komisyon durumundan “Yapıldı” seçilene kadar uyarı devam eder.' : 'Kesin askı ilanı 30 günlük süresini tamamladı. Genel durumdan “DEVİR YAPILDI” seçilene kadar uyarı devam eder.';
        const icon = isKomisyon ? 'fa-gavel' : 'fa-sign-out-alt';
        const theme = isKomisyon
            ? { outer: 'border-amber-300 bg-amber-50', title: 'text-amber-800', icon: 'text-amber-600', badge: 'bg-amber-200 text-amber-900', text: 'text-amber-800', tag: 'border-amber-200', pin: 'text-amber-500' }
            : { outer: 'border-violet-300 bg-violet-50', title: 'text-violet-800', icon: 'text-violet-600', badge: 'bg-violet-200 text-violet-900', text: 'text-violet-800', tag: 'border-violet-200', pin: 'text-violet-500' };
        const dateField = isKomisyon ? 'bilgilendirme_tarihi' : 'kesin_aski_tarihi';
        const unitTags = itemsToShow.map((item) => `<span class="inline-flex items-center gap-1 rounded-md bg-white/80 border ${theme.tag} px-2 py-1 text-[10px] font-bold text-slate-700"><i class="fas fa-map-marker-alt ${theme.pin}"></i>${unitName(item)} <span class="text-slate-400">(${formatDate(item[dateField])})</span></span>`).join('');
        return `<div class="animate-soft-blink border ${theme.outer} rounded-xl px-4 py-3 shadow-sm"><div class="flex flex-col md:flex-row md:items-start gap-2"><div class="flex items-center gap-2 flex-shrink-0 ${theme.title} font-extrabold text-sm"><i class="fas ${icon} ${theme.icon}"></i>${title}<span class="rounded-full ${theme.badge} px-2 py-0.5 text-[10px]">${itemsToShow.length} birim</span></div><div class="text-[11px] ${theme.text} font-medium">${detail}</div></div><div class="flex flex-wrap gap-1.5 mt-2">${unitTags}</div></div>`;
    };
    container.innerHTML = makeTeslimWarning(buAyTeslimHedefleri) + makeWarning(komisyonBekleyenler, 'komisyon') + makeWarning(devirBekleyenler, 'devir');
}

function calculateStats() {
    const region1Districts = ["ANAMUR", "BOZYAZI"];
    const region2Districts = ["SİLİFKE", "GÜLNAR", "AYDINCIK"];
    const r1Eng = {}, r1Tech = {}, r2Eng = {}, r2Tech = {};

    const normalizeStatus = (value) => String(value || "").trim().toLocaleUpperCase("tr-TR");
    const statusDefinitions = [
        { key: "degerlendirmede", label: "Değerlendirmede", match: item => normalizeStatus(item.genel_durum) === "DEĞERLENDİRMEDE", color: "text-amber-700 bg-amber-50 border-amber-200" },
        { key: "firmaTeslim", label: "Firmaya teslim", match: item => normalizeStatus(item.genel_durum) === "FİRMAYA TESLİM EDİLDİ", color: "text-sky-700 bg-sky-50 border-sky-200" },
        { key: "bilgilendirme", label: "Bilgilendirme ilanı", match: item => !!item.bilgilendirme_tarihi, color: "text-violet-700 bg-violet-50 border-violet-200" },
        { key: "kesinAski", label: "Kesin askı ilanı", match: item => !!item.kesin_aski_tarihi, color: "text-rose-700 bg-rose-50 border-rose-200" },
        { key: "biten", label: "Biten", match: item => normalizeStatus(item.genel_durum) === "TESCİLİ BİTTİ", color: "text-emerald-700 bg-emerald-50 border-emerald-200" },
        { key: "kalan", label: "Kalan (bilgilendirmeye çıkmayan)", match: item => !item.bilgilendirme_tarihi, color: "text-slate-700 bg-slate-50 border-slate-200" }
    ];

    const updateMap = (map, person, item) => {
        if (!person) return;
        if (!map[person]) map[person] = { total: 0, details: {}, statuses: Object.fromEntries(statusDefinitions.map(s => [s.key, 0])) };
        const entry = map[person];
        entry.total += parseInt(item.parsel) || 0;
        const dist = item.ilce || "BİLMEYEN";
        if (!entry.details[dist]) entry.details[dist] = { parsel: 0, count: 0 };
        entry.details[dist].parsel += parseInt(item.parsel) || 0;
        entry.details[dist].count += 1;
        statusDefinitions.forEach(status => { if (status.match(item)) entry.statuses[status.key]++; });
    };

    data.forEach(item => {
        const dist = String(item.ilce || "BİLMEYEN").trim().toLocaleUpperCase("tr-TR");
        if (region1Districts.includes(dist)) { updateMap(r1Eng, item.muhendis, item); updateMap(r1Tech, item.tekniker, item); }
        else if (region2Districts.includes(dist)) { updateMap(r2Eng, item.muhendis, item); updateMap(r2Tech, item.tekniker, item); }
    });

    const buildCards = (mapContainer, domId) => {
        const html = Object.entries(mapContainer).sort((a, b) => b[1].total - a[1].total).map(([name, statData]) => {
            const isActive = activePersonFilter === name;
            const isEscaped = String(name).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
            const detailsHtml = Object.entries(statData.details).sort((a, b) => b[1].parsel - a[1].parsel).map(([ilce, stats]) => `
                <div class="flex justify-between items-center text-[10px] py-0.5 border-b border-slate-100 last:border-0" title="${stats.count} adet mahalle/iş birimi">
                    <span class="text-slate-500 font-medium">${ilce} <span class="text-slate-400 font-normal">(${stats.count} Birim)</span></span>
                    <span class="font-bold text-indigo-600">${stats.parsel.toLocaleString('tr-TR')}</span>
                </div>`).join('');
            const statusHtml = statusDefinitions.map(status => {
                const filterLabel = `Personel: ${name} — ${status.label}`;
                const activeClass = activeCardFilter && activeCardFilter.field === "person_status" && activeCardFilter.person === name && activeCardFilter.val === status.key ? "ring-2 ring-indigo-400" : "";
                return `<button type="button" onclick="event.stopPropagation(); setPersonStatusFilter('${isEscaped}', '${status.key}', '${status.label}')" class="w-full flex justify-between items-center gap-2 rounded-md border px-2 py-1 text-[10px] font-semibold ${status.color} ${activeClass} hover:brightness-95 transition" title="${filterLabel}">
                    <span class="truncate">${status.label}</span><span class="font-black">${statData.statuses[status.key]}</span>
                </button>`;
            }).join('');
            return `<div class="stat-card p-3 shadow-sm ${isActive ? 'active-filter' : ''}" onclick="togglePersonFilter('${isEscaped}')">
                <div class="text-[11px] font-bold text-slate-500 uppercase mb-0.5">${name}</div>
                <div class="text-lg font-black text-slate-800 mb-2">${statData.total.toLocaleString('tr-TR')} <span class="text-[10px] font-normal text-slate-400 italic">parsel</span></div>
                <div class="bg-slate-50 rounded-md p-1.5 border border-slate-100 mb-2">${detailsHtml}</div>
                <div class="grid grid-cols-1 gap-1" aria-label="Personel ihale durum sayıları">${statusHtml}</div>
            </div>`;
        }).join('');
        document.getElementById(domId).innerHTML = html;
    };

    buildCards(r1Eng, 'reg1-engStats'); buildCards(r1Tech, 'reg1-techStats');
    buildCards(r2Eng, 'reg2-engStats'); buildCards(r2Tech, 'reg2-techStats');
}
function getFirmaDeliveryStage(item) {
    const status = String(item.genel_durum || '').trim().toLocaleUpperCase('tr-TR');
    if (status === 'ASKI İLANINA HAZIRLANIYOR') return 'preparing';
    if (status === 'FİRMAYA TESLİM EDİLDİ') return 'delivered';
    const laterStatuses = ['BİLGİLENDİRME İLANINDA', 'KOMİSYON AŞAMASINDA', 'KOMİSYON YAPILDI', 'KESİN ASKIDA', 'KESİN ASKIDAN İNDİ. BEKLEMEDE', 'DEVİR YAPILDI', 'TESCİL AŞAMASINDA', 'TESCİLİ BİTTİ', 'İHALEDEN/PROGRAMDAN ÇIKARILDI'];
    if (laterStatuses.includes(status) || item.bilgilendirme_tarihi || item.kesin_aski_tarihi) return null;
    const lines = getNoteLines(item.notlar);
    const completed = getNoteCompletionStates(item, lines.length);
    return lines.some((line, index) => !completed[index] && String(line).replace(/^\[\d{2}\.\d{2}\.\d{4}\]\s*/, '').trim().toLocaleUpperCase('tr-TR') === 'FİRMAYA TESLİM EDİLECEK') ? 'todo' : null;
}

function calculateProgressStats() {
    const statsData = getRegionFilteredData();
    const stats = {
        altlik: { yapildi: 0, devam: 0, yapilmadi: 0, label: "Altlık Durumu", icon: "fa-map", field: "altlik_durum" },
        ucusTarihi: { yapildi: 0, yapilmadi: 0, label: "UÇUŞ DURUM", icon: "fa-calendar-alt", field: "ucus_tarihi" },
        ucus: { yapildi: 0, devam: 0, yapilmadi: 0, label: "Uçuş Kıymet.", icon: "fa-plane", field: "ucus_kiymet_durum" },
        degerlendirme: { yapildi: 0, devam: 0, yapilmadi: 0, label: "Değerlendirme", icon: "fa-tasks", field: "degerlendirme_durum" },
        firmaDelivery: { todo: 0, delivered: 0, preparing: 0, label: "Firmaya Teslim", field: "firma_delivery" },
        bilgilendirmeTarihi: { yapildi: 0, yapilmadi: 0, label: "BİLGİLENDİRME DURUM", icon: "fa-bullhorn", field: "bilgilendirme_tarihi" },
        komisyon: { yapildi: 0, devam: 0, yapilmadi: 0, label: "Komisyon", icon: "fa-users", field: "komisyon_durum" },
        kesinAskiTarihi: { yapildi: 0, yapilmadi: 0, label: "KESİN ASKI DURUM", icon: "fa-thumbtack", field: "kesin_aski_tarihi" }
    };

    let bitenIsler = 0;

    statsData.forEach(item => {
        const getCat = (val) => val === 'Yapıldı' ? 'yapildi' : (val === 'Devam Ediyor' ? 'devam' : 'yapilmadi');
        stats.altlik[getCat(item.altlik_durum)]++;
        stats.ucus[getCat(item.ucus_kiymet_durum)]++;
        stats.degerlendirme[getCat(item.degerlendirme_durum)]++;
        const deliveryStage = getFirmaDeliveryStage(item);
        if (deliveryStage) stats.firmaDelivery[deliveryStage]++;
        stats.komisyon[getCat(item.komisyon_durum)]++;

        if(item.ucus_tarihi) stats.ucusTarihi.yapildi++; else stats.ucusTarihi.yapilmadi++;
        if(item.bilgilendirme_tarihi) stats.bilgilendirmeTarihi.yapildi++; else stats.bilgilendirmeTarihi.yapilmadi++;
        if(item.kesin_aski_tarihi) stats.kesinAskiTarihi.yapildi++; else stats.kesinAskiTarihi.yapilmadi++;

        if (item.genel_durum === "TESCİLİ BİTTİ") bitenIsler++;
    });

    const createCard = (title, icon, s, field) => {
        const getActiveClass = (val) => activeCardFilter && activeCardFilter.field === field && activeCardFilter.val === val ? 'bg-blue-100 ring-1 ring-blue-400' : '';
        return `
        <div class="progress-card shadow-sm border border-slate-200 p-3 w-[220px] flex-shrink-0">
            <div class="flex items-center gap-2 mb-3 border-b border-slate-100 pb-2">
                <i class="fas ${icon} text-blue-500"></i><h4 class="font-bold text-[11px] text-slate-700 uppercase whitespace-nowrap">${title}</h4>
            </div>
            <div onclick="setCardFilter('${field}', '${title}', 'Yapıldı')" class="cursor-pointer flex justify-between items-center text-[11px] mb-1.5 p-1 rounded hover:bg-slate-50 transition ${getActiveClass('Yapıldı')}">
                <span class="text-emerald-600 font-semibold"><i class="fas fa-check-circle mr-1"></i>Yapıldı</span><span class="font-bold bg-emerald-50 px-2 py-0.5 rounded text-emerald-700">${s.yapildi}</span>
            </div>
            ${s.devam !== undefined ? `<div onclick="setCardFilter('${field}', '${title}', 'Devam Ediyor')" class="cursor-pointer flex justify-between items-center text-[11px] mb-1.5 p-1 rounded hover:bg-slate-50 transition ${getActiveClass('Devam Ediyor')}">
                <span class="text-amber-500 font-semibold"><i class="fas fa-spinner mr-1"></i>Devam Ediyor</span><span class="font-bold bg-amber-50 px-2 py-0.5 rounded text-amber-600">${s.devam}</span>
            </div>` : ''}
            <div onclick="setCardFilter('${field}', '${title}', 'Yapılmadı')" class="cursor-pointer flex justify-between items-center text-[11px] p-1 rounded hover:bg-slate-50 transition ${getActiveClass('Yapılmadı')}">
                <span class="text-slate-400 font-semibold"><i class="fas fa-minus-circle mr-1"></i>Yapılmadı</span><span class="font-bold bg-slate-50 px-2 py-0.5 rounded text-slate-500">${s.yapilmadi}</span>
            </div>
        </div>`;
    };

    const createFirmaDeliveryCard = () => {
        const s = stats.firmaDelivery;
        const row = (stage, label, color) => `<button type="button" onclick="setCardFilter('firma_delivery', 'Firmaya Teslim', '${stage}')" class="w-full flex justify-between items-center text-[11px] mb-1 rounded p-1.5 hover:bg-slate-50 transition ${activeCardFilter?.field === 'firma_delivery' && activeCardFilter.val === stage ? 'bg-blue-100 ring-1 ring-blue-400' : ''}"><span class="${color} font-semibold">${label}</span><span class="font-bold px-2 py-0.5 rounded bg-slate-50 text-slate-700">${s[stage]}</span></button>`;
        return `<div class="progress-card shadow-sm border border-slate-200 p-3 w-[220px] flex-shrink-0"><div class="flex items-center gap-2 mb-3 border-b border-slate-100 pb-2"><i class="fas fa-truck-loading text-blue-500"></i><h4 class="font-bold text-[11px] text-slate-700 uppercase">Firmaya Teslim</h4></div>${row('todo', 'Teslim Edilecek', 'text-amber-600')}${row('delivered', 'Teslim Edildi', 'text-sky-700')}${row('preparing', 'Askıya Hazırlanıyor', 'text-violet-700')}</div>`;
    };

    document.getElementById('progressSummary').innerHTML = `
        ${createCard(stats.altlik.label, stats.altlik.icon, stats.altlik, stats.altlik.field)}
        ${createCard(stats.ucusTarihi.label, stats.ucusTarihi.icon, stats.ucusTarihi, stats.ucusTarihi.field)}
        ${createCard(stats.ucus.label, stats.ucus.icon, stats.ucus, stats.ucus.field)}
        ${createCard(stats.degerlendirme.label, stats.degerlendirme.icon, stats.degerlendirme, stats.degerlendirme.field)}
        ${createFirmaDeliveryCard()}
        ${createCard(stats.bilgilendirmeTarihi.label, stats.bilgilendirmeTarihi.icon, stats.bilgilendirmeTarihi, stats.bilgilendirmeTarihi.field)}
        ${createCard(stats.komisyon.label, stats.komisyon.icon, stats.komisyon, stats.komisyon.field)}
        ${createCard(stats.kesinAskiTarihi.label, stats.kesinAskiTarihi.icon, stats.kesinAskiTarihi, stats.kesinAskiTarihi.field)}
        <div class="progress-card shadow-sm border border-indigo-200 bg-indigo-50/50 flex flex-col justify-center items-center text-center p-3 w-[180px] flex-shrink-0">
            <i class="fas fa-flag-checkered text-indigo-500 text-2xl mb-2"></i>
            <h4 class="font-bold text-xs text-indigo-900 uppercase mb-1">Tescili Biten İşler</h4>
            <div class="text-3xl font-black text-indigo-600">${bitenIsler}<span class="text-sm text-indigo-400 font-normal"> / ${statsData.length}</span></div>
        </div>
    `;
}

function updateValue(sn, field, newValue) {
    const adminOnlyFields = ['toplam_parsel', 'ido', 'yirmi_iki_a', 'ek_1', 'kadastro_islem', 'parsel', 'muhendis', 'tekniker', 'kadastro', 'fen', 'tas'];
    if (!isAdmin && adminOnlyFields.includes(field)) return;

    const item = data.find(d => d.sn === sn);
    if (item) {
        if (adminOnlyFields.includes(field) && !['muhendis', 'tekniker', 'kadastro', 'fen', 'tas'].includes(field)) {
            item[field] = parseInt(newValue.toString().replace(/[^0-9]/g, '')) || 0;
        } else item[field] = newValue.trim();
        
        localStorage.setItem('ihaleData', JSON.stringify(data));
        setUnsavedState(true);
        
        if (!adminOnlyFields.includes(field)) { renderTable(); } 
        else { calculateStats(); }
        calculateProgressStats();
        if (adminOnlyFields.includes(field)) renderPlanningModal();
    }
}

function resetData() {
    if (confirm("Tüm yerel değişiklikler silinecek ve sistem sıfırlanacak. Onaylıyor musunuz?")) {
        localStorage.removeItem('ihaleData'); fetchFromGithub(false);
    }
}

function exportToExcel() {
    let csv = "S.N;İlçe;Mahalle;Toplam Parsel;İDÖ;22-A;EK-1;Kadastro İşlem;İhale Parseli;Mühendis;Tekniker;Kadastro Üyesi;Fen Kontrol;Tas. Kontrol;Genel Durum;Altlık Durum;Uçuş Tarihi;Uçuş Kıymetlendirme Durum;Değerlendirme Durum;Bilgilendirme İlanı Tarihi;Komisyon Durum;Kesin Askı Tarihi\n";
    data.forEach(r => {
        const trDate = (val) => val ? new Date(val).toLocaleDateString('tr-TR') : '';
        csv += `${r.sn || ''};${r.ilce || ''};${r.mahalle || ''};${r.toplam_parsel || 0};${r.ido || 0};${r.yirmi_iki_a || 0};${r.ek_1 || 0};${r.kadastro_islem || 0};${r.parsel || 0};${r.muhendis || ''};${r.tekniker || ''};${r.kadastro || ''};${r.fen || ''};${r.tas || ''};${r.genel_durum || 'HERHANGİ BİRŞEY YAPILMADI'};${r.altlik_durum || 'Yapılmadı'};${trDate(r.ucus_tarihi)};${r.ucus_kiymet_durum || 'Yapılmadı'};${r.degerlendirme_durum || 'Yapılmadı'};${trDate(r.bilgilendirme_tarihi)};${r.komisyon_durum || 'Yapılmadı'};${trDate(r.kesin_aski_tarihi)}\n`;
    });
    const blob = new Blob(["\ufeff" + csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Ihale_Takip_${new Date().toLocaleDateString('tr-TR')}.csv`;
    a.click();
}

document.getElementById('globalSearch').addEventListener('input', () => renderTable());

function restoreLogin() {
    const isLogged = localStorage.getItem('isLoggedIn');
    if (isLogged === 'true') {
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('appContainer').classList.remove('hidden');
        fetchFromGithub(true);
    }
}
restoreLogin();
