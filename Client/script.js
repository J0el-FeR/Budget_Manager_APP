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

// Confirmar logout
//const confirmLogout = document.querySelector('.button-confirm-logout');
//confirmLogout.addEventListener('click', async () => {
	// Exemplo: chamar o teu endpoint de logout
	//await fetch('/logout', { method: 'POST' });
	//window.location.href = '/login';
//});