document.addEventListener('DOMContentLoaded', function () {
    const sumInput = document.getElementById('sumInput');
    const rateRadios = document.querySelectorAll('input[name="rate"]');
    const modeRadios = document.querySelectorAll('input[name="mode"]');
    const calcBtn = document.getElementById('calcBtn');
    const vatAmount = document.getElementById('vatAmount');
    const totalAmount = document.getElementById('totalAmount');
    const historyList = document.getElementById('historyList');

    let history = loadHistory();
    updateHistory();

    function getChecked(radios, fallback) {
        const checked = Array.from(radios).find(r => r.checked);
        return checked ? checked.value : fallback;
    }

    function round2(n) {
        return Math.round((n + Number.EPSILON) * 100) / 100;
    }

    function showError(message) {
        vatAmount.textContent = message;
        totalAmount.textContent = '';
    }

    function calculateVat() {
        const sumText = sumInput.value.trim().replace(',', '.');
        if (sumText === '') {
            showError('Введите сумму!');
            return;
        }

        const sum = Number(sumText);
        if (!Number.isFinite(sum) || sum <= 0) {
            showError('Введите корректную сумму больше нуля!');
            return;
        }

        const rate = parseInt(getChecked(rateRadios, '22'), 10);
        const mode = getChecked(modeRadios, 'add');

        let vat, net, gross;

        if (mode === 'add') {
            net = sum;
            vat = round2(net * rate / 100);
            gross = round2(net + vat);
            vatAmount.textContent = `НДС (${rate}%): ${vat.toFixed(2)} ₽`;
            totalAmount.textContent = `Итого с НДС: ${gross.toFixed(2)} ₽`;
        } else {
            gross = sum;
            vat = round2(gross * rate / (100 + rate));
            net = round2(gross - vat);
            vatAmount.textContent = `В том числе НДС (${rate}%): ${vat.toFixed(2)} ₽`;
            totalAmount.textContent = `Сумма без НДС: ${net.toFixed(2)} ₽`;
        }

        history.push({
            sum: sum,
            rate: rate,
            mode: mode,
            vat: vat,
            net: net,
            gross: gross,
            time: new Date().toLocaleString('ru-RU')
        });
        saveHistory();
        updateHistory();
    }

    function updateHistory() {
        historyList.innerHTML = '';
        const recent = history.slice(-10).reverse();
        recent.forEach(item => {
            const li = document.createElement('li');
            const action = item.mode === 'add' ? 'начислен' : 'выделен';
            li.textContent =
                `${item.time} — ${item.sum.toFixed(2)} ₽, ${item.rate}%: ` +
                `НДС ${action} ${item.vat.toFixed(2)} ₽ ` +
                `(без НДС ${item.net.toFixed(2)} ₽, с НДС ${item.gross.toFixed(2)} ₽)`;
            historyList.appendChild(li);
        });
    }

    function saveHistory() {
        try {
            localStorage.setItem('vatHistory', JSON.stringify(history.slice(-50)));
        } catch (e) {}
    }

    function loadHistory() {
        try {
            const saved = localStorage.getItem('vatHistory');
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            return [];
        }
    }

    calcBtn.addEventListener('click', calculateVat);

    sumInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            calculateVat();
        }
    });
});