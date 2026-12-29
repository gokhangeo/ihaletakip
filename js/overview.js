const overviewMonth = document.getElementById('overviewMonth');
const overviewSearch = document.getElementById('overviewSearch');

function prepareOverview() {
    overviewSearch.value = '';
    const { months, currentMonth } = summarizeMonthlyTargets(getRegionFilteredData());
    const keys = [...new Set([currentMonth, ...months.map(m => m.key)])].sort();
    overviewMonth.replaceChildren(...keys.map(key => new Option(
        new Date(key + '-01T12:00:00').toLocaleDateString('tr-TR', {month:'long', year:'numeric'}), key
    )));
    overviewMonth.value = currentMonth;
    document.getElementById('managerNotesReportPrintable').scrollTop = 0;
}

function renderDeliveryOverview(units, scope, date, unitNotes, firmNotes, hideCompleted) {
    const { months, stateOf, undated } = summarizeMonthlyTargets(units);
    const late = months.flatMap(month => month.items).filter(item => stateOf(item) === 'late');
    const carried = new Set(months.filter(month => month.key < overviewMonth.value)
        .flatMap(month => month.items).filter(item => !isPlanningDelivered(item)));
    const selected = months.find(month => month.key === overviewMonth.value);
    const due = (selected?.items || []).filter(item => !isPlanningDelivered(item));
    const total = selected?.items.length || 0;
    const done = selected?.done || 0;
    const percent = total ? Math.round(100 * done / total) : 0;
    const monthName = overviewMonth.selectedOptions[0].text;
    const esc = escapeNoteHtml;
    const notes = new Map();
    function addNote(sn, source, text, done, id) {
        const key = String(sn);
        if (!notes.has(key)) notes.set(key, []);
        notes.get(key).push(`<div class="flex items-start justify-between gap-2 mb-1">
            <p class="whitespace-pre-wrap ${done ? 'text-slate-500 line-through' : ''}"><b class="text-indigo-700">${source} · </b>${esc(text)}</p>
            ${renderManagerNoteActions(id)}</div>`);
    }
    for (const { item, rows } of unitNotes) {
        for (const {line, index, done} of rows) {
            if (!hideCompleted || !done) addNote(item.sn, 'Birim', line, done, `unit-line-${item.sn}-${index}`);
        }
    }
    for (const note of firmNotes) addNote(note.birimSn, 'Firma', note.text, note.tamamlandi, note.id);

    const today = Date.parse(new Date().toLocaleDateString('sv-SE'));
    const grouped = new Map();
    const seen = new Set();
    for (const item of [...carried, ...late, ...due, ...undated, ...units]) {
        const key = String(item.sn);
        if (seen.has(key)) continue;
        const target = formatPlanningDate(item.plan_kesin_hedef);
        if (target && !carried.has(item) && !late.includes(item) && !due.includes(item) && !notes.has(key)) continue;
        seen.add(key);
        const district = String(item.ilce || '').trim().toLocaleUpperCase('tr-TR');
        const region = Object.values(planningRegions).find(r => r.districts.includes(district))?.label || 'Diğer';
        if (!grouped.has(region)) grouped.set(region, []);
        const state = stateOf(item);
        const days = Math.round((today - Date.parse(item.plan_kesin_hedef)) / 86400000);
        let status = item.genel_durum || '';
        if (state === 'late') status = days + ' gün gecikti';
        if (state === 'waiting') status = days === 0 ? 'Bugün' : -days + ' gün kaldı';
        if (state === 'done') status = 'Teslim edildi';
        grouped.get(region).push(`<article data-unit="${esc(key)}" class="delivery-row manager-notes-pdf-card">
            <div><strong>${esc(item.mahalle)}</strong> · ${esc(item.ilce)}
                <small>${esc([item.muhendis,item.tekniker].filter(Boolean).join(' / '))}</small>
                <small>22-A · ${esc(String(item.yirmi_iki_a || 0))}</small></div>
            <div class="${state === 'late' ? 'text-rose-700' : 'text-slate-700'} font-bold">${target || 'Planlama yok'}
                <small>${esc(status)}</small>
                ${carried.has(item) ? '<small style="color:#be123c">Önceki aylardan kalan</small>' : ''}</div>
            <div>${(notes.get(key) || []).join('')}
                <button class="manager-note-controls text-xs font-bold text-blue-600" onclick="openManagerNoteForm('birim', ${esc(JSON.stringify(key))})">+ Birim notu ekle</button>
            </div>
        </article>`);
    }
    const regions = [...grouped].sort(([a],[b]) => a.localeCompare(b,'tr')).map(([name, rows]) =>
        `<section class="manager-notes-section mb-5 rounded-xl overflow-hidden border">
            <h3 class="px-4 py-3 font-black bg-indigo-50">${name} · ${rows.length} birim</h3>
            ${rows.join('')}
        </section>`).join('');
    const header = `<div class="manager-notes-pdf-card rounded-xl bg-slate-900 text-white p-5 mb-5">
        <div class="flex flex-wrap justify-between gap-2 text-xs text-teal-200 font-bold">
            <span>YÖNETİCİ ÖZETİ · MERSİN KADASTRO GÜNCELLEME</span><span>${scope} · ${date}</span>
        </div>
        <h2 class="text-xl font-black mt-3">${monthName} teslim durumu</h2>
        <div class="flex flex-wrap justify-between gap-2 mt-2 text-sm">
            <span>${total ? `${total} hedef · ${done} teslim edildi · ${due.length} kaldı` : 'Bu ay için hedef girilmemiş'}</span>
            <strong>${total ? '%' + percent : ''}</strong>
        </div>
        <div class="mt-3 rounded-full bg-slate-700 overflow-hidden"><div class="h-2 bg-teal-400" style="width:${percent}%"></div></div>
        ${overviewSearch.value.trim() ? '<p class="mt-2 text-xs">Arama · ' + esc(overviewSearch.value) + '</p>' : ''}
        <p class="mt-3 text-xs text-teal-200">Önceki aylardan kalan · ${carried.size}</p>
        <p class="mt-2 text-xs text-teal-200">Tüm aylar · ${late.length} geciken · ${undated.length} planlaması olmayan birim</p>
    </div>`;
    return {header, regions};
}
