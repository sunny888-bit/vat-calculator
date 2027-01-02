document.addEventListener('DOMContentLoaded', function () {
    const $ = function (id) { return document.getElementById(id); };
    const rowsBox = $('rows');
    const priceMode = $('priceMode');

    // Сегодняшняя дата по местному времени
    const now = new Date();
    const pad = function (n) { return String(n).padStart(2, '0'); };
    $('date').value = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());


    // --- words:start (сумма прописью)
    const ONES_M = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
    const ONES_F = ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
    const TEENS = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать',
        'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
    const TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
    const HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];

    function plural(n, forms) {
        const a = n % 100, b = n % 10;
        if (a > 10 && a < 20) return forms[2];
        if (b > 1 && b < 5) return forms[1];
        if (b === 1) return forms[0];
        return forms[2];
    }

    function triplet(n, female) {
        const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), o = n % 10;
        const w = [];
        if (h) w.push(HUNDREDS[h]);
        if (t === 1) {
            w.push(TEENS[o]);
        } else {
            if (t) w.push(TENS[t]);
            if (o) w.push((female ? ONES_F : ONES_M)[o]);
        }
        return w.join(' ');
    }

    function amountWords(total) {
        let rub = Math.floor(total);
        let kop = Math.round((total - rub) * 100);
        if (kop === 100) { rub += 1; kop = 0; }

        const groups = [
            { div: 1000000000, forms: ['миллиард', 'миллиарда', 'миллиардов'], female: false },
            { div: 1000000, forms: ['миллион', 'миллиона', 'миллионов'], female: false },
            { div: 1000, forms: ['тысяча', 'тысячи', 'тысяч'], female: true }
        ];
        const parts = [];
        let rest = rub;
        groups.forEach(function (g) {
            const chunk = Math.floor(rest / g.div) % 1000;
            if (chunk) parts.push(triplet(chunk, g.female) + ' ' + plural(chunk, g.forms));
        });
        const last = rest % 1000;
        if (last) parts.push(triplet(last, false));
        if (parts.length === 0) parts.push('ноль');

        let text = parts.join(' ') + ' ' + plural(rub, ['рубль', 'рубля', 'рублей']) +
            ' ' + pad(kop) + ' ' + plural(kop, ['копейка', 'копейки', 'копеек']);
        return text.charAt(0).toUpperCase() + text.slice(1);
    }
    // --- words:end

    function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

    function num(v) {
        const n = Number(String(v).trim().replace(',', '.'));
        return Number.isFinite(n) && n > 0 ? n : 0;
    }

    function fmt(n) {
        return n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₽';
    }

    function addRow() {
        const row = document.createElement('div');
        row.className = 'row';
        row.innerHTML =
            '<input class="name" placeholder="Наименование">' +
            '<input class="qty" inputmode="decimal" placeholder="Кол-во" value="1">' +
            '<input class="price" inputmode="decimal" placeholder="Цена, ₽">' +
            '<select class="rate"><option value="22">НДС 22%</option><option value="10">НДС 10%</option><option value="0">НДС 0%</option></select>' +
            '<div class="line">0,00 ₽</div>' +
            '<button type="button" class="del" title="Удалить">✕</button>';
        row.querySelector('.del').addEventListener('click', function () {
            row.remove();
            calc();
        });
        rowsBox.appendChild(row);
    }

    function calc() {
        const mode = priceMode.value;
        let net = 0, vat = 0, gross = 0;
        const items = [];

        rowsBox.querySelectorAll('.row').forEach(function (row) {
            const qty = num(row.querySelector('.qty').value);
            const price = num(row.querySelector('.price').value);
            const rate = parseInt(row.querySelector('.rate').value, 10);
            const sum = round2(qty * price);
            let n, v, g;

            if (mode === 'net') {
                n = sum;
                v = round2(n * rate / 100);
                g = round2(n + v);
            } else {
                g = sum;
                v = round2(g * rate / (100 + rate));
                n = round2(g - v);
            }

            row.querySelector('.line').textContent = fmt(g);
            net += n; vat += v; gross += g;

            if (sum > 0) {
                items.push({
                    name: row.querySelector('.name').value.trim(),
                    qty: qty, price: price, rate: rate, net: n, vat: v, gross: g
                });
            }
        });

        net = round2(net); vat = round2(vat); gross = round2(gross);
        $('tNet').textContent = fmt(net);
        $('tVat').textContent = fmt(vat);
        $('tGross').textContent = fmt(gross);
        $('tWords').textContent = gross > 0 ? amountWords(gross) : '';
        return { items: items, net: net, vat: vat, gross: gross };
    }

    // ---------- Excel (CSV) ----------
    function cell(v) {
        let s = String(v);
        if (/^[=+\-@]/.test(s)) s = "'" + s; // защита от формул в Excel
        return '"' + s.replace(/"/g, '""') + '"';
    }

    function money(n) { return String(n.toFixed(2)).replace('.', ','); }

    function ruDate(iso) {
        const p = iso.split('-');
        return p.length === 3 ? p[2] + '.' + p[1] + '.' + p[0] : iso;
    }

    function buildCsv(d) {
        const lines = [];
        lines.push([cell('Счёт №'), cell($('number').value), cell('от'), cell(ruDate($('date').value))].join(';'));
        lines.push([cell('Продавец'), cell($('seller').value)].join(';'));
        lines.push([cell('Покупатель'), cell($('buyer').value)].join(';'));
        lines.push('');
        lines.push(['№', 'Наименование', 'Кол-во', 'Цена', 'Ставка НДС, %', 'Сумма без НДС', 'НДС', 'Всего'].map(cell).join(';'));
        d.items.forEach(function (it, i) {
            lines.push([i + 1, it.name, String(it.qty).replace('.', ','), money(it.price), it.rate,
                money(it.net), money(it.vat), money(it.gross)].map(cell).join(';'));
        });
        lines.push(['', 'ИТОГО', '', '', '', money(d.net), money(d.vat), money(d.gross)].map(cell).join(';'));
        lines.push([cell('Сумма прописью'), cell(amountWords(d.gross))].join(';'));
        return '\uFEFF' + lines.join('\r\n'); // BOM, чтобы Excel правильно показал кириллицу
    }

    async function saveFile(name, blob) {
        const file = new File([blob], name, { type: blob.type });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({ files: [file], title: name });
                return;
            } catch (e) {
                if (e.name === 'AbortError') return;
            }
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }

    $('btnCsv').addEventListener('click', function () {
        const d = calc();
        if (d.items.length === 0) {
            alert('Добавьте хотя бы одну позицию с ценой.');
            return;
        }
        const name = 'schet-' + ($('number').value || '1').replace(/[^\w-]+/g, '_') + '.csv';
        saveFile(name, new Blob([buildCsv(d)], { type: 'text/csv;charset=utf-8' }));
    });

    // ---------- PDF: через печать (на телефоне выберите «Сохранить в Файлы / PDF») ----------
    $('btnPdf').addEventListener('click', function () {
        calc();
        window.print();
    });

    $('addRow').addEventListener('click', addRow);
    rowsBox.addEventListener('input', calc);
    rowsBox.addEventListener('change', calc);
    priceMode.addEventListener('change', calc);


    // ---------- Запоминаем продавца на этом устройстве ----------
    try {
        const saved = localStorage.getItem('invoiceSeller');
        if (saved) $('seller').value = saved;
    } catch (e) {}
    $('seller').addEventListener('input', function () {
        try { localStorage.setItem('invoiceSeller', $('seller').value); } catch (e) {}
    });

    addRow();
    calc();
});
