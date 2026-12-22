// ---------- Abrir dialogs ----------
document.querySelectorAll('[data-open-dialog]').forEach((button) => {
	button.addEventListener('click', () => {
		const dialog = document.getElementById(button.dataset.openDialog);
		dialog?.showModal(); // ignora botões cujo dialog ainda não existe
	});
});

// ---------- Fechar ao clicar fora (todos menos a pesquisa) ----------
document.querySelectorAll('.app-dialog:not(#search-dialog)').forEach((dialog) => {
	dialog.addEventListener('click', (event) => {
		if (event.target === dialog) dialog.close();
	});
});

// ---------- Botões "Fechar" ----------
document.querySelectorAll('.button-close-dialog, .button-cancel').forEach((button) => {
	button.addEventListener('click', () => button.closest('dialog').close());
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

//Add and Remove Budget
document.querySelectorAll('#add-budget-dialog, #remove-budget-dialog').forEach((dialog) => {
	const form = dialog.querySelector('form');

	form.addEventListener('submit', (e) => {
		e.preventDefault(); // evita que a página recarregue
		dialog.close();
	});

	dialog.addEventListener('close', () => form.reset());
});

//Objectives
document.querySelectorAll('#remove-objective-dialog, #add-objective-dialog').forEach((dialog) => {
	const form = dialog.querySelector('form');

	form.addEventListener('submit', (e) => {
		e.preventDefault(); // evita que a página recarregue
		dialog.close();
	});

	dialog.addEventListener('close', () => form.reset());
});

// ---------- Conta e sessão ----------
const registerForm = document.getElementById('register')
const checkMessage = document.getElementById('checkMessage')

const loginForm = document.getElementById('login')
const loginMessage = document.getElementById('loginMessage')

const authView = document.getElementById('authView')
const appView = document.getElementById('appView')

function showApp(username) {
    document.querySelector('.user-name').textContent = username
    loginMessage.textContent = ''
    checkMessage.textContent = ''
    authView.hidden = true
    appView.hidden = false
}

function showLogin() {
    document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close())
    appView.hidden = true
    authView.hidden = false
}

registerForm.addEventListener('submit', async function (event) {

    event.preventDefault()

    const username = document.getElementById('username').value
    const email = document.getElementById('email').value
    const password = document.getElementById('password').value

    try {
        const response = await fetch('http://10.17.0.219:3000/users', {
            method: 'POST',

            headers: {
                'content-type': 'application/json'
            }, body: JSON.stringify({
                username: username,
                email: email,
                password: password
            })
        })

        const data = await response.json()

        checkMessage.textContent = data.message

        if (response.ok) {
            registerForm.reset()
        } else {
            checkMessage.textContent = 'Registration failed'
        }
    } catch (error) {

        console.error('Error:', error)
        checkMessage.textContent = 'It didnt connect to the server'

    }
})


loginForm.addEventListener('submit', async function (event) {

    event.preventDefault()

    const username = document.getElementById('loginUsername').value
    const password = document.getElementById('loginPassword').value

    try {
        const response = await fetch('http://10.17.0.219:3000/login', {
            method: 'POST',

            headers: {
                'content-type': 'application/json'
            },

            body: JSON.stringify({
                username: username, password: password
            })
        })

        const data = await response.json()

        loginMessage.textContent = data.message

        if (response.ok) {

            // Save the session token
            localStorage.setItem('sessionToken', data.token)

            // Display the app
            showApp(data.username)

            loginForm.reset()
        }
    } catch (error) {

        console.error('Error:', error)
        loginMessage.textContent = 'It didnt connect to the server'

    }
})

// CHECK SESSION
async function checkSession() {

    const sessionToken = localStorage.getItem('sessionToken')

    if (!sessionToken) {
        return
    }

    try {
        const response = await fetch('http://10.17.0.219:3000/session', {
            method: 'POST',

            headers: {
                'content-type': 'application/json'
            },

            body: JSON.stringify({
                token: sessionToken
            })
        })

        const data = await response.json()

        if (response.ok) {

            showApp(data.username)

        } else {

            localStorage.removeItem('sessionToken')

        }

    } catch (error) {

        console.error('Session error:', error)

    }
}

// LOGOUT
document.querySelector('.button-confirm-logout').addEventListener('click', async function () {

    const sessionToken = localStorage.getItem('sessionToken')

    // Sai sempre neste computador, mesmo que o servidor falhe
    localStorage.removeItem('sessionToken')
    showLogin()

    try {
        const response = await fetch('http://10.17.0.219:3000/logout', {
            method: 'POST',

            headers: {
                'content-type': 'application/json'
            },

            body: JSON.stringify({
                token: sessionToken
            })
        })

        const data = await response.json()

        loginMessage.textContent = data.message

    } catch (error) {

        console.error('Logout error:', error)
        loginMessage.textContent = 'Could not connect to the server'

    }
})


// Run the session check when the application starts
checkSession()