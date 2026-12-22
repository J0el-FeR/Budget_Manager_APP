// ---------- Abrir dialogs ----------
document.querySelectorAll('[data-open-dialog]').forEach((button) => {
	button.addEventListener('click', () => {
		const dialog = document.getElementById(button.dataset.openDialog);
		dialog.showModal();
	});
});

// ---------- Fechar ao clicar fora (todos menos a pesquisa) ----------
document.querySelectorAll('.app-dialog:not(#search-dialog)').forEach((dialog) => {
	dialog.addEventListener('click', (event) => {
		if (event.target === dialog) dialog.close();
	});
});

// ---------- Botões "Fechar" ----------
document.querySelectorAll('.button-close-dialog').forEach((button) => {
	button.addEventListener('click', () => button.closest('dialog').close());
});

// ---------- Logout (placeholder) ----------
const logoutDialog = document.getElementById('logout-dialog');
const confirmLogout = document.querySelector('.button-confirm-logout');

confirmLogout.addEventListener('click', () => {
	console.log('logout'); // substituir pela lógica real mais tarde
	logoutDialog.close();
});

// ---------- Card de jogo ----------
const formatar = (valor, moeda) =>
	new Intl.NumberFormat('pt-PT', { style: 'currency', currency: moeda }).format(valor);

let wishlist = JSON.parse(localStorage.getItem('wishlist') ?? '[]');

function criarCardJogo(jogo) {
	const li = document.createElement('li');
	li.className = 'search-result';
	li.dataset.id = jogo.id;

	const img = document.createElement('img');
	img.className = 'game-cover';
	img.alt = '';
	img.src = `https://cdn.akamai.steamstatic.com/steam/apps/${jogo.id}/library_600x900.jpg`;
	img.addEventListener('error', () => { img.src = jogo.capa; }, { once: true }); // fallback

	const info = document.createElement('div');
	info.className = 'game-info';

	const titulo = document.createElement('h3');
	titulo.className = 'game-title';
	titulo.textContent = jogo.nome;

	const pricing = document.createElement('p');
	pricing.className = 'game-pricing';
	const label = document.createElement('span');
	label.className = 'price-label';
	label.textContent = 'Actual price: ';
	const preco = document.createElement('strong');
	preco.className = 'game-price';
	preco.textContent = jogo.preco === null ? 'Free / without price' : formatar(jogo.preco, jogo.moeda);
	pricing.append(label, preco);

	const botao = document.createElement('button');
	botao.type = 'button';
	botao.className = 'button-add-wishlist-game';
	botao.title = 'Adicionar à wishlist';
	botao.setAttribute('aria-label', `Adicionar ${jogo.nome} à wishlist`);
	botao.innerHTML = '<svg class="icon" aria-hidden="true" width="20" height="20"><use href="#icon-heart"/></svg>';

	const naWishlist = wishlist.some((j) => j.id === jogo.id);
	botao.classList.toggle('is-active', naWishlist);
	botao.setAttribute('aria-pressed', String(naWishlist));
	botao.title = naWishlist ? 'Remover da wishlist' : 'Adicionar à wishlist';

	botao.addEventListener('click', (e) => {
		e.stopPropagation();

		const ativo = botao.classList.toggle('is-active');
		botao.setAttribute('aria-pressed', String(ativo));
		botao.title = ativo ? 'Remover da wishlist' : 'Adicionar à wishlist';

		if (ativo) {
			wishlist.push(jogo);
		} else {
			wishlist = wishlist.filter((j) => j.id !== jogo.id);
		}
		localStorage.setItem('wishlist', JSON.stringify(wishlist));
	});

	const header = document.createElement('div');
	header.className = 'game-header';
	header.append(titulo, botao);

	info.append(header, pricing);
	li.append(img, info);
	return li;
}

// ---------- Pesquisa ----------
const searchDialog = document.getElementById('search-dialog');
const searchInput = searchDialog.querySelector('.search-input');
const searchResults = searchDialog.querySelector('.search-results');
const searchStatus = searchDialog.querySelector('.search-status');

function mostrarEstado(texto) {
	searchStatus.textContent = texto;
	searchStatus.hidden = !texto;
}

function limpar() {
	searchResults.replaceChildren();
	searchResults.hidden = true;
	mostrarEstado('');
}

let timer;
let lastQuery = '';

searchInput.addEventListener('input', () => {
	clearTimeout(timer);
	const query = searchInput.value.trim();
	lastQuery = query;

	if (!query) {
		limpar();
		return;
	}

	timer = setTimeout(async () => {
		try {
			const jogos = await window.steam.pesquisar(query);
			if (query !== lastQuery) return; // resposta antiga, ignora

			searchResults.replaceChildren(...jogos.map(criarCardJogo));
			searchResults.hidden = jogos.length === 0;
			mostrarEstado(jogos.length === 0 ? 'Nenhum jogo encontrado.' : '');
		} catch (err) {
			if (query !== lastQuery) return;
			searchResults.hidden = true;
			mostrarEstado('Não foi possível pesquisar. Tenta novamente.');
			console.error(err);
		}
	}, 300);
});

// Fechar ao clicar fora da barra e dos resultados
searchDialog.addEventListener('click', (e) => {
	if (!e.target.closest('.search-box, .search-results, .search-status')) searchDialog.close();
});

// Limpar tudo ao fechar
searchDialog.addEventListener('close', () => {
	clearTimeout(timer);
	lastQuery = '';
	searchInput.value = '';
	limpar();
});

// ---------- Add budget ----------
const addBudgetDialog = document.getElementById('add-budget-dialog');
const addBudgetForm = addBudgetDialog.querySelector('form');
const budgetTotal = document.querySelector('.budget-amount');
const listaTransacoes = document.querySelector('.user-transactions');

let saldo = 0; // em cêntimos
budgetTotal.textContent = formatarDolares(saldo);

function formatarDolares(centimos) {
	return `${(centimos / 100).toFixed(2)}$`;
}

function criarTransacao(tipo, nome, data, centimos) {
	const li = document.createElement('li');
	li.className = 'transaction';
	const detalhes = document.createElement('div');
	detalhes.className = 'transaction-details';

	const campos = [
		['span', 'type-transaction', tipo],
		['strong', 'name-transaction', nome],
		['time', 'date-transaction', data.split('-').reverse().join('/')],
		['span', 'value-transaction', `${centimos > 0 ? '+' : ''}${formatarDolares(centimos)}`],
	];

	for (const [tag, classe, texto] of campos) {
		const elemento = document.createElement(tag);
		elemento.className = classe;
		elemento.textContent = texto;
		if (tag === 'time') elemento.dateTime = data;
		detalhes.append(elemento);
	}

	li.append(detalhes);
	return li;
}

// Ao abrir: limpa o formulário e põe a data de hoje
document.querySelector('[data-open-dialog="add-budget-dialog"]').addEventListener('click', () => {
	addBudgetForm.reset();
	addBudgetForm.elements.data.value = new Date().toLocaleDateString('sv-SE');
});

addBudgetForm.addEventListener('submit', (e) => {
	e.preventDefault();

	const { tipo, nome, data, valor } = addBudgetForm.elements;
	const centimos = Math.round(Number(valor.value) * 100);

	saldo += centimos;
	budgetTotal.textContent = formatarDolares(saldo);
	listaTransacoes.prepend(criarTransacao(tipo.value, nome.value.trim(), data.value, centimos));
	addBudgetDialog.close();
});