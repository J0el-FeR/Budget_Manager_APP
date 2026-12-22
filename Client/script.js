// ---------- Open dialogs ----------
document.querySelectorAll('[data-open-dialog]').forEach((button) => {
	button.addEventListener('click', () => {
		const dialog = document.getElementById(button.dataset.openDialog)
		dialog?.showModal() // ignore buttons whose dialog doesn't exist yet
	})
})

// ---------- Close when clicking outside (all except search) ----------
document.querySelectorAll('.app-dialog:not(#search-dialog)').forEach((dialog) => {
	dialog.addEventListener('click', (event) => {
		if (event.target === dialog) dialog.close()
	})
})

// ---------- "Close" buttons ----------
document.querySelectorAll('.button-close-dialog, .button-cancel').forEach((button) => {
	button.addEventListener('click', () => button.closest('dialog').close())
})

// ---------- Game card ----------
const formatCurrency = (value, currency) =>
	new Intl.NumberFormat('pt-PT', { style: 'currency', currency }).format(value)

let wishlist = JSON.parse(localStorage.getItem('wishlist') ?? '[]')

function createGameCard(game) {
	const li = document.createElement('li')
	li.className = 'search-result'
	li.dataset.id = game.id

	const img = document.createElement('img')
	img.className = 'game-cover'
	img.alt = ''
	img.src = `https://cdn.akamai.steamstatic.com/steam/apps/${game.id}/library_600x900.jpg`
	img.addEventListener('error', () => { img.src = game.cover; }, { once: true }); // fallback

	const info = document.createElement('div')
	info.className = 'game-info'

	const title = document.createElement('h3')
	title.className = 'game-title'
	title.textContent = game.name

	const pricing = document.createElement('p')
	pricing.className = 'game-pricing'
	const label = document.createElement('span')
	label.className = 'price-label'
	label.textContent = 'Actual price: '
	const price = document.createElement('strong')
	price.className = 'game-price'
	price.textContent = game.price === null ? 'Free / without price' : formatCurrency(game.price, game.currency);
	pricing.append(label, price)

	const button = document.createElement('button')
	button.type = 'button'
	button.className = 'button-add-wishlist-game'
	button.title = 'Add to wishlist'
	button.setAttribute('aria-label', `Add ${game.name} to wishlist`)
	button.innerHTML = '<svg class="icon" aria-hidden="true" width="20" height="20"><use href="#icon-heart"/></svg>'

	const inWishlist = wishlist.some((g) => g.id === game.id)
	button.classList.toggle('is-active', inWishlist)
	button.setAttribute('aria-pressed', String(inWishlist))
	button.title = inWishlist ? 'Remove from wishlist' : 'Add to wishlist'

	button.addEventListener('click', (e) => {
		e.stopPropagation()

		const isActive = button.classList.toggle('is-active')
		button.setAttribute('aria-pressed', String(isActive))
		button.title = isActive ? 'Remove from wishlist' : 'Add to wishlist'

		if (isActive) {
			wishlist.push(game)
		} else {
			wishlist = wishlist.filter((g) => g.id !== game.id)
		}
		localStorage.setItem('wishlist', JSON.stringify(wishlist))
	})

	const header = document.createElement('div')
	header.className = 'game-header'
	header.append(title, button)

	info.append(header, pricing)
	li.append(img, info)
	return li
}

// ---------- Search ----------
const searchDialog = document.getElementById('search-dialog')
const searchInput = searchDialog.querySelector('.search-input')
const searchResults = searchDialog.querySelector('.search-results')
const searchStatus = searchDialog.querySelector('.search-status')

function showStatus(text) {
	searchStatus.textContent = text
	searchStatus.hidden = !text
}

function clearSearch() {
	searchResults.replaceChildren()
	searchResults.hidden = true
	showStatus('')
}

let timer;
let lastQuery = ''

searchInput.addEventListener('input', () => {
	clearTimeout(timer)
	const query = searchInput.value.trim()
	lastQuery = query

	if (!query) {
		clearSearch()
		return
	}

	timer = setTimeout(async () => {
		try {
			const games = await window.steam.search(query)
			if (query !== lastQuery) return // outdated response, ignore

			searchResults.replaceChildren(...games.map(createGameCard))
			searchResults.hidden = games.length === 0
			showStatus(games.length === 0 ? 'No games found.' : '')
		} catch (err) {
			if (query !== lastQuery) return
			searchResults.hidden = true
			showStatus('Could not complete the search. Please try again.')
			console.error(err)
		}
	}, 300)
})

// Close when clicking outside the search bar and results
searchDialog.addEventListener('click', (e) => {
	if (!e.target.closest('.search-box, .search-results, .search-status')) searchDialog.close()
})

// Clear everything on close
searchDialog.addEventListener('close', () => {
	clearTimeout(timer)
	lastQuery = ''
	searchInput.value = ''
	clearSearch()
})

const addBudgetDialog = document.getElementById('add-budget-dialog')
const addBudgetForm = addBudgetDialog.querySelector('form')
const addBudgetMessage = document.getElementById('add-budget-message')
const transactionList = document.querySelector('.user-transactions')
const removeTransactionDialog = document.getElementById('remove-transaction-dialog')
const removeTransactionMessage = document.getElementById('remove-transaction-message')
const confirmRemoveTransactionButton = document.querySelector('.button-confirm-remove-transaction')
let transactionToRemove = null

function appendTransaction(id, name, date, value) {
	const transaction = document.createElement('li')
	transaction.className = 'transaction'
	transaction.dataset.transactionId = id

	const details = document.createElement('div')
	details.className = 'transaction-details'

	const type = document.createElement('span')
	type.className = 'type-transaction'
	type.textContent = 'Purchase'

	const transactionName = document.createElement('strong')
	transactionName.className = 'name-transaction'
	transactionName.textContent = name

	const transactionDate = document.createElement('time')
	transactionDate.className = 'date-transaction'
	transactionDate.dateTime = date
	const [year, month, day] = date.split('-')
	transactionDate.textContent = `${day}/${month}/${year}`

	const transactionValue = document.createElement('span')
	transactionValue.className = 'value-transaction'
	transactionValue.textContent = `-${Number(value).toLocaleString('en-US', {
		maximumFractionDigits: 2
	})}$`

	const removeButton = document.createElement('button')
	removeButton.type = 'button'
	removeButton.className = 'button-remove-transaction'
	removeButton.setAttribute('aria-label', 'Remove transaction')
	removeButton.title = 'Remove transaction'
	removeButton.innerHTML = '<svg class="icon" aria-hidden="true" width="20" height="20"><use href="#icon-minus"/></svg>'

	details.append(type, transactionName, transactionDate, transactionValue, removeButton)
	transaction.append(details)
	transactionList.prepend(transaction)
}

transactionList.addEventListener('click', (event) => {
	const removeButton = event.target.closest('.button-remove-transaction')
	if (!removeButton) return

	transactionToRemove = removeButton.closest('.transaction')
	removeTransactionMessage.textContent = ''
	removeTransactionDialog.showModal()
})

confirmRemoveTransactionButton.addEventListener('click', async () => {
	if (!transactionToRemove) return

	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) {
		removeTransactionMessage.textContent = 'Please log in to remove a transaction.'
		return
	}

	confirmRemoveTransactionButton.disabled = true

	try {
		const response = await fetch('http://10.17.0.219:3000/budget/remove', {
			method: 'POST',
			headers: {
				'content-type': 'application/json'
			},
			body: JSON.stringify({
				token: sessionToken,
				transactionId: transactionToRemove.dataset.transactionId
			})
		})

		const data = await response.json()
		if (!response.ok) {
			removeTransactionMessage.textContent = data.message
			return
		}

		transactionToRemove.remove()
		removeTransactionDialog.close()
	} catch (error) {
		console.error('Error removing budget transaction:', error)
		removeTransactionMessage.textContent = 'Could not remove the transaction. Please try again.'
	} finally {
		confirmRemoveTransactionButton.disabled = false
	}
})

removeTransactionDialog.addEventListener('close', () => {
	transactionToRemove = null
	removeTransactionMessage.textContent = ''
})

addBudgetForm.addEventListener('submit', async (event) => {
	event.preventDefault()

	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) {
		addBudgetMessage.textContent = 'Please log in to add a transaction.'
		return
	}

	const formData = new FormData(addBudgetForm)

	try {
		const response = await fetch('http://10.17.0.219:3000/budget', {
			method: 'POST',
			headers: {
				'content-type': 'application/json'
			},
			body: JSON.stringify({
				token: sessionToken,
				to: formData.get('to'),
				name: String(formData.get('name')).trim(),
				date: formData.get('date'),
				value: Number(formData.get('value'))
			})
		})

		const data = await response.json()
		if (!response.ok) {
			addBudgetMessage.textContent = data.message
			return
		}

		appendTransaction(
			data.transactionId,
			String(formData.get('name')).trim(),
			String(formData.get('date')),
			Number(formData.get('value'))
		)
		addBudgetDialog.close()
	} catch (error) {
		console.error('Error saving budget transaction:', error)
		addBudgetMessage.textContent = 'Could not save the transaction. Please try again.'
	}
})

addBudgetDialog.addEventListener('close', () => {
	addBudgetForm.reset()
	addBudgetMessage.textContent = ''
})

// Objectives
document.querySelectorAll('#remove-objective-dialog, #add-objective-dialog').forEach((dialog) => {
	const form = dialog.querySelector('form')

	form.addEventListener('submit', (e) => {
		e.preventDefault() // prevent page reload
		dialog.close()
	});

	dialog.addEventListener('close', () => form.reset())
})

// ---------- Conta e sessão ----------
const registerForm = document.getElementById('register')
const checkMessage = document.getElementById('checkMessage')

const loginForm = document.getElementById('login')
const loginMessage = document.getElementById('loginMessage')

const authView = document.getElementById('authView')
const appView = document.getElementById('appView')
const loginSection = document.getElementById('loginSection')
const registerSection = document.getElementById('registerSection')

document.querySelectorAll('[data-show]').forEach((link) => {
    link.addEventListener('click', (event) => {
        event.preventDefault()
        const showSignup = link.dataset.show === 'signup'
        loginSection.hidden = showSignup
        registerSection.hidden = !showSignup
    })
})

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
    loginSection.hidden = false
    registerSection.hidden = true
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