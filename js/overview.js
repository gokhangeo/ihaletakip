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
    const { months, stateOf } = summarizeMonthlyTargets(units);
    const late = months.flatMap(month => month.items).filter(item => stateOf(item) === 'late');
    const selected = months.find(month => month.key === overviewMonth.value);
    const due = (selected?.items || []).filter(item => !isPlanningDelivered(item));
    const total = selected?.items.length || 0;
    const done = selected?.done || 0;
    const percent = total ? Math.round(100 * done / total) : 0;
    const monthName = overviewMonth.selectedOptions[0].text;
    const esc = escapeNoteHtml;
    const row = item => {
        const unit = unitNotes.find(group => group.item === item);
        const line = unit?.rows.filter(entry => !hideCompleted || !entry.done).at(-1)?.line;
        const firm = firmNotes.filter(note => String(note.birimSn) === String(item.sn)).at(-1);
        const delayed = stateOf(item) === 'late';
        const days = Math.round((Date.parse(new Date().toLocaleDateString('sv-SE')) - Date.parse(item.plan_kesin_hedef.slice(0,10))) / 86400000);
        return `<article class="delivery-row manager-notes-pdf-card">
            <div><strong>${esc(item.mahalle)}</strong> · ${esc(item.ilce)}
                <small>${esc([item.muhendis,item.tekniker].filter(Boolean).join(' / '))}</small></div>
            <div class="${delayed ? 'text-rose-700' : 'text-amber-800'} font-bold">${formatPlanningDate(item.plan_kesin_hedef)}
                <small>${delayed ? days + ' gün gecikti' : days === 0 ? 'Bugün' : -days + ' gün kaldı'}</small></div>
            <div>${line ? '<p><b class="text-indigo-700">Birim · </b>' + esc(line) + '</p>' : ''}
                ${firm ? '<p><b class="text-teal-700">Firma · </b>' + esc(firm.text) + '</p>' : ''}
                ${!line && !firm ? esc(item.genel_durum) : ''}</div>
        </article>`;
    };
    function section(label, items, color, empty) {
        return `<section class="manager-notes-section mb-5 rounded-xl overflow-hidden border">
            <h3 class="px-4 py-3 font-black ${color}">${label} · ${items.length}</h3>
            ${items.map(row).join('') || `<p class="manager-notes-pdf-card p-3 text-sm bg-white">${empty}</p>`}
        </section>`;
    }
    return `<div class="manager-notes-pdf-card rounded-xl bg-slate-900 text-white p-5 mb-5">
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
    </div>
    ${section('Geride kalan işler · Tüm aylar', late, 'bg-rose-100', 'Geciken teslim yok.')}
    ${section(monthName + ' · Kalan teslimler', due, 'bg-amber-100', 'Bu ay için kalan teslim yok.')}`;
}
