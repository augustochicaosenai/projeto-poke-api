// Tipo usado caso a página não informe o atributo data-tipo
const TIPO_PADRAO = "water";

/**
 * Lê o tipo elementar definido na página via atributo HTML `data-tipo`
 * (ex.: data-tipo="fire", "water", "electric", "grass").
 */
function obterTipoDaPagina() {
    const main = document.querySelector(".cards-interno-container");
    const tipoAttr = main?.dataset?.tipo || document.body?.dataset?.tipo;
    return (tipoAttr || TIPO_PADRAO).toLowerCase().trim();
}

/**
 * Converte um valor numérico em porcentagem (entre 5% e 100%) para preencher visualmente as barras de estatísticas.
 */
function calcularPorcentagem(valor, maximo) {
    const pct = (valor / maximo) * 100;
    return Math.min(Math.max(pct, 5), 100);
}

/**
 * Busca na lista `stats` retornada pela PokéAPI o valor base de um atributo específico (ex.: "hp", "attack", "defense").
 */
function pegarStat(stats, nomeStat) {
    const encontrado = stats.find((item) => item.stat.name === nomeStat);
    return encontrado ? encontrado.base_stat : 0;
}

/**
 * Formata nomes vindos da API com hífen (ex.: "mr-mime" ou "rotom-wash") deixando cada palavra com a primeira letra maiúscula. */
function formatarNome(nome) {
    return nome
        .split("-")
        .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
        .join(" ");
}

/**
 * Embaralha uma cópia do array usando o algoritmo Fisher-Yates
 * para garantir sorteio aleatório sem repetir dentro da mesma seleção.
 */
// function embaralhar(lista) {
//     const copia = [...lista];
//     for (let i = copia.length - 1; i > 0; i--) {
//         const j = Math.floor(Math.random() * (i + 1));
//         [copia[i], copia[j]] = [copia[j], copia[i]];
//     }
//     return copia;
// }
function embaralhar(lista) {
    const copia = [...lista];
    const resultado = [];

    while (copia.length > 0) {
        const indiceAleatorio = Math.floor(Math.random() * copia.length);
        const itemSorteado = copia.splice(indiceAleatorio, 1)[0];
        resultado.push(itemSorteado);
    }

    return resultado;
}

/**
 * Consulta o endpoint de tipo da PokéAPI e retorna apenas os nomes
 * de todos os Pokémon associados àquele tipo.
 */
async function buscarPoolPorTipo(tipo) {
    const resposta = await fetch(`https://pokeapi.co/api/v2/type/${tipo}`);
    if (!resposta.ok) {
        throw new Error(`Erro ao buscar tipo "${tipo}": ${resposta.status}`);
    }

    const dados = await resposta.json();
    return dados.pokemon.map((item) => item.pokemon.name);
}

/**
 * Busca os detalhes completos de um Pokémon na PokéAPI e preenche
 * título, imagem, textos de estatísticas e largura das barras no card.
 */
async function preencherCardComPokemon(card, nomeOuId) {
    const resposta = await fetch(`https://pokeapi.co/api/v2/pokemon/${nomeOuId}`);
    if (!resposta.ok) {
        throw new Error(`Erro ao buscar Pokémon "${nomeOuId}": ${resposta.status}`);
    }

    const dados = await resposta.json();

    // Formata ID com 3 dígitos (ex.: 007), nome, altura em metros e peso em kg
    const idFormatado = String(dados.id).padStart(3, "0");
    const nomeFormatado = formatarNome(dados.name);
    const alturaMetros = (dados.height / 10).toFixed(1);
    const pesoKg = (dados.weight / 10).toFixed(1);

    // Extrai os status base usados no card
    const hp = pegarStat(dados.stats, "hp");
    const ataque = pegarStat(dados.stats, "attack");
    const defesa = pegarStat(dados.stats, "defense");

    // Prioriza a arte oficial; se não existir, usa o sprite frontal padrão
    const imagemUrl =
        dados.sprites.other?.["official-artwork"]?.front_default ||
        dados.sprites.front_default;

    // Atualiza título e imagem
    const tituloEl = card.querySelector(".poke-titulo");
    if (tituloEl) {
        tituloEl.textContent = `ID: #${idFormatado} ${nomeFormatado}`;
    }

    const imgEl = card.querySelector(".poke-img");
    if (imgEl && imagemUrl) {
        imgEl.src = imagemUrl;
        imgEl.alt = nomeFormatado;
    }

    // Atualiza os valores numéricos exibidos nas estatísticas
    const alturaEl = card.querySelector(".poke-altura");
    if (alturaEl) alturaEl.textContent = `${alturaMetros} m`;

    const pesoEl = card.querySelector(".poke-peso");
    if (pesoEl) pesoEl.textContent = `${pesoKg} kg`;

    const hpEl = card.querySelector(".poke-hp");
    if (hpEl) hpEl.textContent = hp;

    const ataqueEl = card.querySelector(".poke-ataque");
    if (ataqueEl) ataqueEl.textContent = ataque;

    const defesaEl = card.querySelector(".poke-defesa");
    if (defesaEl) defesaEl.textContent = defesa;

    // Atualiza a largura das barras visuais de acordo com cada stat
    const barraAltura = card.querySelector(".barra-altura");
    if (barraAltura) {
        barraAltura.style.width = `${calcularPorcentagem(dados.height / 10, 5)}%`;
    }

    const barraPeso = card.querySelector(".barra-peso");
    if (barraPeso) {
        barraPeso.style.width = `${calcularPorcentagem(dados.weight / 10, 150)}%`;
    }

    const barraHp = card.querySelector(".barra-hp");
    if (barraHp) {
        barraHp.style.width = `${calcularPorcentagem(hp, 150)}%`;
    }

    const barraAtaque = card.querySelector(".barra-ataque");
    if (barraAtaque) {
        barraAtaque.style.width = `${calcularPorcentagem(ataque, 150)}%`;
    }

    const barraDefesa = card.querySelector(".barra-defesa");
    if (barraDefesa) {
        barraDefesa.style.width = `${calcularPorcentagem(defesa, 150)}%`;
    }
}

/**
 * Orquestra o carregamento de todos os cards da página atual:
 * descobre o tipo, exibe estado de carregamento, sorteia Pokémon e preenche em paralelo.
 */
async function carregarTipoAleatorio() {
    const tipo = obterTipoDaPagina();
    const cards = Array.from(document.querySelectorAll(".card"));

    // Feedback inicial enquanto aguarda a resposta da API
    cards.forEach((card) => {
        const titulo = card.querySelector(".poke-titulo");
        if (titulo) titulo.textContent = "ID: #000 Carregando...";
    });

    try {
        const pool = await buscarPoolPorTipo(tipo);
        const sorteados = embaralhar(pool).slice(0, cards.length);

        await Promise.all(
            cards.map((card, index) => {
                const pokemonEscolhido = sorteados[index];
                if (!pokemonEscolhido) return Promise.resolve();
                return preencherCardComPokemon(card, pokemonEscolhido);
            })
        );
    } catch (erro) {
        // Em caso de falha de rede ou API, registra no console e avisa nos cards
        console.error(erro);
        cards.forEach((card) => {
            const titulo = card.querySelector(".poke-titulo");
            if (titulo) titulo.textContent = `Erro ao carregar ${formatarNome(tipo)}`;
        });
    }
}

// Dispara o carregamento assim que o DOM da página estiver pronto
document.addEventListener("DOMContentLoaded", () => {
    carregarTipoAleatorio();
});