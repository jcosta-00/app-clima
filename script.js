const weatherInfo = (code) => {
    if (code === 0 || code === 1) return {label: 'ENSOLARADO', icon: '/IMG/SOL.svg'};
    if (code <= 3) return { label: 'NUBLADO',icon:'/IMG/NUBLADO.svg'};
    return { label: 'CHUVA',icon: '/IMG/CHUVA.svg'};
};

const dias = ['DOM','SEG','TER','QUA','QUI','SEX','SAB'];
const nomeDia = (dateStr) => dias[new Date(dateStr + 'T12:00:00').getDay()];

async function buscarCidades(nome) {
    const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nome)}&count=10&language=pt&format=json`
    );
    const data = await res.json();
    const resultados = data.results || [];

    const vistas = new Set();
    return resultados.filter(c => {
        if (vistas.has(c.name)) return false;
        vistas.add(c.name);
        return true;
    });
}

async function buscarClima(lat, lon) {
    const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&temperature_unit=celsius&timezone=America/Sao_Paulo`
    );
    return res.json();
}

function mostrarResultados(cidades) {
    const container = document.querySelector('.resultados');
    container.innerHTML = '';

    if (cidades.length === 0) {
        container.innerHTML = '<p class="sem-resultado">Nenhuma cidade encontrada.</p>';
        return;
    }

    cidades.forEach((cidade, i) => {
        const div = document.createElement('div');
        div.className = 'resultado-item';
        div.dataset.index = i;
        div.innerHTML = `
            <span class="resultado-cidade">${cidade.name.toUpperCase()}</span>
            <span class="resultado-temp">--</span>
            <span style="width:28px"></span>
            <span class="resultado-atual">--°</span>
        `;
        container.appendChild(div);

        buscarClima(cidade.latitude, cidade.longitude).then(w => {
            const item = container.querySelector(`[data-index="${i}"]`);
            if (!item) return;
            const info  = weatherInfo(w.current.weather_code);
            const min   = Math.round(w.daily.temperature_2m_min[0]);
            const max   = Math.round(w.daily.temperature_2m_max[0]);
            const atual = Math.round(w.current.temperature_2m);
            item.innerHTML = `
                <span class="resultado-cidade">${cidade.name.toUpperCase()}</span>
                <span class="resultado-temp">MÍN: ${min}° MÁX: ${max}°</span>
                <img src="${info.icon}" alt="${info.label}" class="resultado-icone">
                <span class="resultado-atual">ATUAL: ${atual}°</span>
            `;
            item.addEventListener('click', () => mostrarDetalhe(cidade, w));
        });
    });
}

function mostrarDetalhe(cidade, weather) {
    const info = weatherInfo(weather.current.weather_code);
    const atual = Math.round(weather.current.temperature_2m);
    const min = Math.round(weather.daily.temperature_2m_min[0]);
    const max = Math.round(weather.daily.temperature_2m_max[0]);

    const proxDias = [0, 1, 2].map(i => ({
        dia: i === 0 ? 'HOJE' : nomeDia(weather.daily.time[i]),
        min: Math.round(weather.daily.temperature_2m_min[i]),
        max: Math.round(weather.daily.temperature_2m_max[i]),
        icon: weatherInfo(weather.daily.weather_code[i]).icon,
    }));

    const card = document.querySelector('.detalhe-cidade');
    card.innerHTML = `
        <button class="btn-fechar">
            <img src="/IMG/FECHAR JANELA.svg" alt="fechar">
        </button>
        <h2 class="detalhe-nome">${cidade.name.toUpperCase()}</h2>
        <div class="detalhe-atual">
            <img src="${info.icon}" alt="${info.label}" class="detalhe-icone">
            <span class="detalhe-temp">${atual}°</span>
            <span class="detalhe-condicao">${info.label}</span>
        </div>
        <p class="detalhe-minmax">MÍN: ${min}° MÁX: ${max}°</p>
        <div class="detalhe-dias">
            ${proxDias.map(d => `
                <div class="dia-card">
                    <img src="${d.icon}" alt="">
                    <span class="dia-nome">${d.dia}</span>
                    <span class="dia-temp">MÍN ${d.min}° MÁX ${d.max}°</span>
                </div>
            `).join('')}
        </div>
    `;

    const overlay = document.querySelector('.overlay');
    card.classList.add('visivel');
    overlay.classList.add('ativo');

    const fechar = () => {
        card.classList.remove('visivel');
        overlay.classList.remove('ativo');
    };
    card.querySelector('.btn-fechar').addEventListener('click', fechar);
    overlay.addEventListener('click', fechar, { once: true });
}

let debounceTimer;
document.querySelector('.input-cidade').addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    const nome = e.target.value.trim();
    if (nome.length < 2) {
        document.querySelector('.resultados').innerHTML = '';
        return;
    }
    debounceTimer = setTimeout(async () => {
        const cidades = await buscarCidades(nome);
        mostrarResultados(cidades);
    }, 400);
});

document.querySelector('.pesquisa').addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = document.querySelector('.input-cidade').value.trim();
    if (!nome) return;
    const cidades = await buscarCidades(nome);
    mostrarResultados(cidades);
});
