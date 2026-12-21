document.querySelectorAll('[data-open-dialog]').forEach((button) => {
	button.addEventListener('click', () => {
		const dialog = document.getElementById(button.dataset.openDialog);
		dialog.showModal();
	});
});

document.querySelectorAll('.app-dialog').forEach((dialog) => {
	dialog.addEventListener('click', (event) => {
		if (event.target === dialog) dialog.close();
	});
});

document.querySelectorAll('.button-close-dialog').forEach((button) => {
	button.addEventListener('click', () => button.closest('dialog').close());
});

const searchDialog = document.getElementById('search-dialog');
const searchForm = searchDialog.querySelector('.search-form');
const searchResults = searchDialog.querySelector('.search-results');

searchForm.addEventListener('submit', async (event) => {
	event.preventDefault(); // evita recarregar a página
	const query = new FormData(searchForm).get('query').trim();
	if (!query) return;

	// Exemplo: chamar o teu backend
	const response = await fetch(`/api/games?search=${encodeURIComponent(query)}`);
	const games = await response.json();

	searchResults.replaceChildren(
		...games.map((game) => {
			const li = document.createElement('li');
			li.textContent = game.name; // textContent evita injeção de HTML
			return li;
		})
	);
});

searchDialog.addEventListener('close', () => {
	searchForm.reset();
	searchResults.replaceChildren();
});

// Confirmar logout
//const confirmLogout = document.querySelector('.button-confirm-logout');
//confirmLogout.addEventListener('click', async () => {
	// Exemplo: chamar o teu endpoint de logout
	//await fetch('/logout', { method: 'POST' });
	//window.location.href = '/login';
//});