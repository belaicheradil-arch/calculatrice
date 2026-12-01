
(() => {
    const expressionEl = document.getElementById('expression');
    const resultEl = document.getElementById('result');
    const statusEl = document.getElementById('status');
    const keys = document.getElementById('keys');
    const angleBtn = document.getElementById('angleMode');
    const historyPanel = document.getElementById('historyPanel');

    let expression = '';
    let answer = 0;
    let isDegree = true;
    let justEvaluated = false;
    const history = [];

    function update() {
        expressionEl.textContent = expression || '0';
        resultEl.classList.remove('error');

        if (!expression) resultEl.textContent = '0';

        statusEl.textContent = justEvaluated
            ? 'Résultat obtenu'
            : 'Prête à calculer';
    }

    function insert(value) {
        if (justEvaluated && /[0-9.πe(]/.test(value)) {
            expression = '';
        }

        justEvaluated = false;

        if (value === '±') {
            if (!expression) expression = '−';
            else if (/[0-9.)]$/.test(expression))
                expression = `−(${expression})`;
            else expression += '−';
        } else {
            expression += value;
        }

        update();
    }

    function factorial(n) {
        if (!Number.isInteger(n) || n < 0 || n > 170)
            throw Error('Factorielle invalide');

        let r = 1;

        for (let i = 2; i <= n; i++) {
            r *= i;
        }

        return r;
    }

    function calculate(raw) {
        let s = raw
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/−/g, '-')
            .replace(/π/g, 'PI')
            .replace(/\bAns\b/g, 'ANS');

        s = s.replace(/(\d+(?:\.\d+)?|\))!/g, 'fact($1)');
        s = s.replace(/(\d+(?:\.\d+)?|\))%/g, '($1/100)');
        s = s.replace(/\^2/g, '**2').replace(/\^/g, '**');

        s = s.replace(
            /(\d|\)|PI|E|ANS)(?=(PI|E|ANS|sqrt|sin|cos|tan|asin|acos|atan|log|ln|\())/g,
            '$1*'
        );

        s = s.replace(/(PI|E|ANS)(?=\d)/g, '$1*');

        const toRad = x =>
            isDegree ? x * Math.PI / 180 : x;

        const fromRad = x =>
            isDegree ? x * 180 / Math.PI : x;

        const funcs = {
            PI: Math.PI,
            E: Math.E,
            ANS: answer,

            sin: x => Math.sin(toRad(x)),
            cos: x => Math.cos(toRad(x)),

            tan: x => {
                if (Math.abs(Math.cos(toRad(x))) < 1e-12)
                    throw Error('Valeur non définie');

                return Math.tan(toRad(x));
            },

            asin: x => fromRad(Math.asin(x)),
            acos: x => fromRad(Math.acos(x)),
            atan: x => fromRad(Math.atan(x)),

            sqrt: x => Math.sqrt(x),
            log: x => Math.log10(x),
            ln: x => Math.log(x),

            fact: factorial
        };

        if (!s.trim()) return 0;

        if (!/^[0-9+\-*/().,\sA-Z_a-z]*$/.test(s))
            throw Error('Expression invalide');

        const names = Object.keys(funcs);

        const fn = new Function(
            ...names,
            `"use strict"; return (${s});`
        );

        const value = fn(...names.map(k => funcs[k]));

        if (typeof value !== 'number' || !Number.isFinite(value))
            throw Error('Résultat non défini');

        return value;
    }

    function evaluate() {
        try {
            const value = calculate(expression);
            const formatted = Number(value.toPrecision(12));

            history.unshift({
                exp: expression || '0',
                value: formatted
            });

            if (history.length > 8) history.pop();

            answer = formatted;

            resultEl.textContent = formatted.toLocaleString(
                'fr-FR',
                { maximumFractionDigits: 10 }
            );

            expressionEl.textContent = expression + ' =';

            expression = String(formatted);
            justEvaluated = true;

            statusEl.textContent = 'Résultat obtenu';

            renderHistory();

        } catch (err) {
            resultEl.textContent = err.message || 'Erreur';
            resultEl.classList.add('error');

            statusEl.textContent = 'Vérifiez votre expression';
        }
    }

    function renderHistory() {
        historyPanel.innerHTML = history.length
            ? history.map(h =>
                `<div class="history-item">
                    <span>${escapeHtml(h.exp)} =</span>
                    <strong>${escapeHtml(String(h.value))}</strong>
                </div>`
            ).join('')
            : '<div>Aucun calcul pour le moment.</div>';
    }

    function escapeHtml(str) {
        return str.replace(/[&<>"']/g, c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c]));
    }

    keys.addEventListener('click', e => {
        const btn = e.target.closest('button');

        if (!btn) return;

        const action = btn.dataset.action;
        const value = btn.dataset.value;

        if (action === 'clear') {
            expression = '';
            justEvaluated = false;
            update();
            resultEl.textContent = '0';
        }

        else if (action === 'delete') {
            expression = expression.slice(0, -1);
            justEvaluated = false;
            update();
        }

        else if (action === 'equals') {
            evaluate();
        }

        else if (value) {
            insert(value);
        }
    });

    angleBtn.addEventListener('click', () => {
        isDegree = !isDegree;

        angleBtn.textContent = isDegree ? 'DEG' : 'RAD';

        statusEl.textContent = isDegree
            ? 'Mode degrés'
            : 'Mode radians';
    });

    document.getElementById('historyToggle')
        .addEventListener('click', () => {
            historyPanel.classList.toggle('show');
        });

    document.addEventListener('keydown', e => {
        if (/^[0-9.]$/.test(e.key)) insert(e.key);
        else if (e.key === '+') insert('+');
        else if (e.key === '-') insert('−');
        else if (e.key === '*') insert('×');

        else if (e.key === '/') {
            e.preventDefault();
            insert('÷');
        }

        else if (e.key === '(' || e.key === ')')
            insert(e.key);

        else if (e.key === 'Enter' || e.key === '=') {
            e.preventDefault();
            evaluate();
        }

        else if (e.key === 'Backspace') {
            expression = expression.slice(0, -1);
            update();
        }

        else if (e.key === 'Escape') {
            expression = '';
            update();
            resultEl.textContent = '0';
        }

        else if (e.key === '^') insert('^');
    });

    update();

})();
