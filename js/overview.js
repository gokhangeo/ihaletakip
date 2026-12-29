const overviewMonth = document.getElementById('overviewMonth');
const overviewSearch = document.getElementById('overviewSearch');

const overviewRegion = document.getElementById('overviewRegion');
const overviewWithNotes = document.getElementById('overviewWithNotes');
const transferStages = new Set([...planningDeliveredStatuses, 'BİLGİLENDİRME İLANINDA', 'KOMİSYON AŞAMASINDA', 'KOMİSYON YAPILDI']);
for (const [key, region] of Object.entries(planningRegions)) {
    overviewRegion.add(new Option(region.label, key));
}

function overviewUnits() {
    const region = planningRegions[overviewRegion.value];
    if (!region) return data;
    return data.filter(item => region.districts.includes(String(item.ilce || '').trim().toLocaleUpperCase('tr-TR')));
}

function prepareOverview() {
    document.getElementById('managerHideCompleted').checked = true;
    overviewWithNotes.checked = true;
    overviewRegion.value = Object.keys(planningRegions).find(key =>
        activeRegionFilter?.includes(planningRegions[key].districts[0])) || '';
    overviewSearch.value = '';
    const { months, currentMonth } = summarizeMonthlyTargets(data);
    const keys = [...new Set([currentMonth, ...months.map(m => m.key)])].sort();
    overviewMonth.replaceChildren(...keys.map(key => new Option(
        new Date(key + '-01T12:00:00').toLocaleDateString('tr-TR', {month:'long', year:'numeric'}), key
    )));
    overviewMonth.value = currentMonth;
    document.getElementById('managerNotesReportPrintable').scrollTop = 0;
}

function overviewWaitingStage(item, today) {
    const status = String(item.genel_durum || '').trim().toLocaleUpperCase('tr-TR');
    if (['DEVİR YAPILDI', 'TESCİL AŞAMASINDA', 'TESCİLİ BİTTİ', 'İHALEDEN/PROGRAMDAN ÇIKARILDI'].includes(status)) return null;
    const finalWait = status === 'KESİN ASKIDAN İNDİ. BEKLEMEDE';
    const finalStage = finalWait || item.kesin_aski_tarihi || status === 'KESİN ASKIDA';
    if (!finalStage && (item.komisyon_durum === 'Yapıldı' || status === 'KOMİSYON YAPILDI')) return null;
    const start = finalStage ? item.kesin_aski_tarihi : item.bilgilendirme_tarihi;
    const end = Date.parse(String(start || '').slice(0, 10)) + (finalStage ? 30 : 15) * 86400000;
    const explicit = finalWait || (!finalStage && status.includes('KOMİSYON BEKLİYOR'));
    if (!explicit && !(end <= today)) return null;
    const days = (today - end) / 86400000;
    return {
        type: finalStage ? 'final' : 'commission',
        start: formatPlanningDate(String(start || "").slice(0, 10)),
        detail: end <= today ? `İlan bitişi · ${formatPlanningDate(new Date(end).toISOString().slice(0,10))} · ${days ? days + ' gündür bekliyor' : 'Bugün sona erdi'}` : ''
    };
}

function renderDeliveryOverview(units, scope, date, unitNotes, firmNotes, hideCompleted) {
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
    const waiting = new Map();
    for (const item of units) {
        const stage = overviewWaitingStage(item, today);
        if (stage) waiting.set(item, stage);
    }
    if (overviewWithNotes.checked) {
        units = units.filter(item => waiting.has(item) || notes.has(String(item.sn)));
    }
    const transfers = new Set(units.filter(item => !item.kesin_aski_tarihi &&
        transferStages.has(String(item.genel_durum || '').trim().toLocaleUpperCase('tr-TR'))));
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
    const grouped = new Map();
    const seen = new Set();
    for (const item of [...carried, ...late, ...due, ...transfers, ...undated, ...waiting.keys()]) {
        const key = String(item.sn);
        if (seen.has(key)) continue;
        const target = formatPlanningDate(item.plan_kesin_hedef);
        seen.add(key);
        const district = String(item.ilce || '').trim().toLocaleUpperCase('tr-TR');
        const region = Object.values(planningRegions).find(r => r.districts.includes(district))?.label || 'Diğer';
        if (!grouped.has(region)) grouped.set(region, {regular: [], final: [], commission: []});
        const stage = waiting.get(item);
        const type = stage?.type || 'regular';
        const colorClass = stage ? 'wait-' + type : transfers.has(item) ? 'in-transfer' : '';
        const state = stateOf(item);
        const days = Math.round((today - Date.parse(item.plan_kesin_hedef)) / 86400000);
        let status = item.genel_durum || '';
        if (state === 'late') status = days + ' gün gecikti';
        if (state === 'waiting') status = days === 0 ? 'Bugün' : -days + ' gün kaldı';
        if (state === 'done') status = item.genel_durum || 'Teslim edildi';
        const location = stage
            ? `<div class="wait-place"><i class="fas fa-map-marker-alt"></i> ${esc(item.ilce)} – ${esc(item.mahalle)}
                ${stage.start ? `<span title="İlan başlangıcı">(${stage.start})</span>` : ''}</div>
                <div><small>${esc(stage.detail)}</small>
                    <small>${esc([item.muhendis, item.tekniker].filter(Boolean).join(' / '))} · 22-A · ${esc(String(item.yirmi_iki_a || 0))}</small>
                    ${target ? `<small>Teslim hedefi · ${target}</small>` : ''}</div>`
            : `            <div><strong>${esc(item.mahalle)}</strong> · ${esc(item.ilce)}
                <small>${esc([item.muhendis,item.tekniker].filter(Boolean).join(' / '))}</small>
                <small>22-A · ${esc(String(item.yirmi_iki_a || 0))}</small></div>
            <div class="${state === 'late' ? 'text-rose-700' : 'text-slate-700'} font-bold">${target || 'Planlama yok'}
                <small>${esc(status)}</small>
                ${carried.has(item) ? '<small style="color:#be123c">Önceki aylardan kalan</small>' : ''}</div>`;
        const row = `<article data-unit="${esc(key)}" class="delivery-row manager-notes-pdf-card ${colorClass}">
            ${location}
            <div>${stage && hideCompleted ? '' : (notes.get(key) || []).join('')}
                <button class="manager-note-controls text-xs font-bold text-blue-600" onclick="openManagerNoteForm('birim', ${esc(JSON.stringify(key))})">+ Birim notu ekle</button>
            </div>
        </article>`;
        grouped.get(region)[type].push(row);
    }
    function warningPanel(rows, type) {
        if (!rows.length) return '';
        const final = type === 'final';
        const title = final ? 'Kesin Askıdan İndi. Beklemede' : 'Bilgilendirme İlanından İndi · Komisyon Bekliyor';
        const detail = final
            ? '30 günlük askı süresi doldu. Devir yapılması bekleniyor.'
            : '15 günlük bilgilendirme süresi doldu. Komisyon kararı bekleniyor.';
        return `<div class="wait-panel wait-${type} manager-notes-pdf-card">
            <div class="wait-title"><i class="fas ${final ? 'fa-sign-out-alt' : 'fa-gavel'}"></i>
                <h4>${title}</h4><b>${rows.length} birim</b><span>${detail}</span>
            </div>
            <div class="wait-list">${rows.join('')}</div>
        </div>`;
    }
    const regions = [...grouped].sort(([a],[b]) => a.localeCompare(b,'tr')).map(([name, rows]) =>
        `<section class="manager-notes-section mb-5 rounded-xl overflow-hidden border">
            <h3 class="px-4 py-3 font-black bg-indigo-50">${name} · ${rows.regular.length + rows.final.length + rows.commission.length} birim</h3>
            ${rows.regular.join('')}
            ${warningPanel(rows.final, 'final')}
            ${warningPanel(rows.commission, 'commission')}
        </section>`).join('');
    const header = `<div class="manager-notes-pdf-card rounded-xl bg-slate-900 text-white p-5 mb-5">
        <div class="flex flex-wrap justify-between gap-2 text-xs text-teal-200 font-bold">
            <span class="manager-report-title">YÖNETİCİ ÖZETİ · MERSİN KADASTRO GÜNCELLEME</span><span>${scope} · ${date}</span>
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
    return {header, regions: regions || '<p class="text-center p-4">Seçilen filtrelere uygun birim bulunamadı.</p>'};
}

function exportOverviewExcel() {
    if (!window.XLSX) return showToast('Excel', 'Excel kütüphanesi yüklenemedi. Lütfen tekrar deneyin.', 'error');
    const report = document.getElementById('managerNotesReportPrintable');
    const workbook = XLSX.utils.book_new();
    const summary = report.querySelector('.manager-notes-pdf-card').innerText.split('\n').map(line => [line]);
    const info = XLSX.utils.aoa_to_sheet(summary);
    info['!cols'] = [{wch: 85}];
    XLSX.utils.book_append_sheet(workbook, info, 'Özet');
    const records = new Map(data.map(item => [String(item.sn), item]));
    const columns = ['Bölge','İlçe','Mahalle','Mühendis','Tekniker','22-A','Teslim hedefi','Genel durum','Takip','Notlar'];
    const rows = [...report.querySelectorAll('.delivery-row')];
    const values = rows.map(row => {
        const item = records.get(row.dataset.unit);
        const region = row.closest('section').querySelector('h3').textContent.split(' · ')[0];
        const notes = [...row.querySelectorAll('p')].map(p =>
            (p.classList.contains('line-through') ? '✓ ' : '') + p.textContent).join('\n');
        const alert = row.closest('.wait-panel');
        const tracking = alert ? [alert.querySelector('h4').textContent, row.querySelector('.wait-place span')?.textContent, row.children[1].firstElementChild.textContent].filter(Boolean).join(' · ') : [...row.children[1].querySelectorAll('small')].map(el => el.textContent).join(' · ');
        return [region, item.ilce, item.mahalle, item.muhendis, item.tekniker, item.yirmi_iki_a ?? 0,
            formatPlanningDate(item.plan_kesin_hedef) || 'Planlama yok', item.genel_durum,
            tracking === item.genel_durum ? '' : tracking, notes].map(value => value ?? '');
    });
    const sheet = XLSX.utils.aoa_to_sheet([columns, ...values]);
    sheet['!cols'] = [26,16,24,24,24,9,19,32,32,70].map(wch => ({wch}));
    sheet['!autofilter'] = {ref: sheet['!ref']};
    for (let r = 0; r <= rows.length; r++) {
        const classes = rows[r-1]?.classList;
        const green = classes?.contains('in-transfer');
        const waitingColor = classes?.contains('wait-final') ? 'EDE9FE' : classes?.contains('wait-commission') ? 'FEF3C7' : 'FFFFFF';
        const background = r === 0 ? '172554' : green ? 'DCFCE7' : waitingColor;
        columns.forEach((name, c) => {
            sheet[XLSX.utils.encode_cell({r,c})].s = {
                fill: {patternType:'solid', fgColor:{rgb:background}},
                font: {bold:r === 0, color:{rgb:r === 0 ? 'FFFFFF' : green ? '065F46' : '1E293B'}},
                alignment: {wrapText:true, vertical:'center'}
            };
        });
    }
    XLSX.utils.book_append_sheet(workbook, sheet, 'Birimler');
    XLSX.writeFile(workbook, `Yonetici_Ozeti_${overviewMonth.value}.xlsx`);
}
