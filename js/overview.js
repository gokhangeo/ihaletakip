const overviewMonth = document.getElementById('overviewMonth');
const overviewSearch = document.getElementById('overviewSearch');

function openOverview() {
    normalizeFirmaNoteData();
    overviewSearch.value = '';
    const { months, currentMonth } = summarizeMonthlyTargets(getRegionFilteredData());
    const keys = [...new Set([currentMonth, ...months.map(m => m.key)])].sort();
    overviewMonth.replaceChildren(...keys.map(key => new Option(
        new Date(key + '-01T12:00:00').toLocaleDateString('tr-TR', {month:'long', year:'numeric'}), key
    )));
    overviewMonth.value = currentMonth;
    renderOverview();
    document.getElementById('overview').showModal();
}

function renderOverview() {
    const query = overviewSearch.value.trim().toLocaleLowerCase('tr-TR');
    const units = getRegionFilteredData().filter(item =>
        [item.ilce, item.mahalle, item.muhendis, item.tekniker].join(' ').toLocaleLowerCase('tr-TR').includes(query));
    const { months, stateOf } = summarizeMonthlyTargets(units);
    const late = months.flatMap(m => m.items).filter(item => stateOf(item) === 'late');
    const month = months.find(m => m.key === overviewMonth.value);
    const due = (month?.items || []).filter(item => !isPlanningDelivered(item));
    const esc = escapeNoteHtml;
    const title = item => esc([item.ilce, item.mahalle].filter(Boolean).join(' · '));
    const notes = [];
    const latest = new Map();
    for (const note of [...yatirimData.firmaNotKayitlari].sort((a,b) =>
        String(a.createdAt || '').localeCompare(String(b.createdAt || '')))) {
        if (note.text?.trim()) latest.set(note.tur === 'birim' ? String(note.birimSn) : 'general', note);
    }
    function addNote(item, source, text, createdAt) {
        if (!text) return;
        const match = text.match(/^\s*\[?(\d{1,2})\.(\d{1,2})\.(\d{4})/);
        const date = createdAt || (match ? `${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}` : '');
        notes.push({item, source, text, date});
    }
    const general = latest.get('general');
    if (!query) addNote(null, 'Firma genel', general?.text, general?.createdAt);
    for (const item of units) {
        const firm = latest.get(String(item.sn));
        addNote(item, 'Firma', firm?.text, firm?.createdAt);
        addNote(item, 'Birim', getNoteLines(item.notlar).at(-1));
    }
    notes.sort((a,b) => b.date.localeCompare(a.date));
    const noteText = n => `<p class="mt-2 whitespace-pre-wrap break-words"><b class="text-teal-700">${n.source}</b> · ${esc(n.text)}</p>`;
    const task = item => `<article class="p-4 border-b">
        <strong>${title(item)}</strong>
        <p class="my-1 font-semibold text-slate-600">Hedef · ${formatPlanningDate(item.plan_kesin_hedef)}</p>
        <p class="text-xs text-slate-500">${esc([item.muhendis,item.tekniker].filter(Boolean).join(' / '))}</p>
        ${notes.filter(n => n.item === item).map(noteText).join('')}
    </article>`;
    function column(label, subtitle, color, rows, empty) {
        return `<section class="rounded-xl bg-white border text-sm">
            <header class="sticky top-0 p-4 rounded-t-xl ${color}">
                <h3 class="font-bold text-base flex justify-between">${label}<span>${rows.length}</span></h3>
                <p class="text-xs mt-1">${subtitle}</p>
            </header>
            ${rows.join('') || `<p class="p-5 text-slate-500">${empty}</p>`}
        </section>`;
    }
    document.getElementById('overviewBody').innerHTML =
        column('Geride kalan işler', 'Tüm aylar · Kesin hedefi geçmiş', 'bg-rose-100 text-rose-900', late.map(task), 'Geciken teslim yok.') +
        column('Kalan teslimler', overviewMonth.selectedOptions[0].text + ' · ' + (month?.done || 0) + ' teslim edildi', 'bg-amber-100 text-amber-900', due.map(task), 'Bu ay için kalan teslim yok.') +
        column('Son notlar', 'Her birim ve not türü için son kayıt', 'bg-teal-100 text-teal-900',
            notes.map(n => `<article class="p-4 border-b"><strong>${n.item ? title(n.item) : 'Genel'}</strong>${noteText(n)}</article>`), 'Gösterilecek not yok.');
}
overviewMonth.onchange = renderOverview;
overviewSearch.oninput = renderOverview;
