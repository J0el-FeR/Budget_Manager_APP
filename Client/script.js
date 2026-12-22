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

let wishlist = []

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

	const inWishlist = wishlist.some((entry) => String(entry.id) === String(game.id))
	button.classList.toggle('is-active', inWishlist)
	button.setAttribute('aria-pressed', String(inWishlist))
	button.title = inWishlist
		? 'Added to wishlist - click to remove'
		: 'Add to wishlist'
	button.setAttribute(
		'aria-label',
		`${inWishlist ? 'Remove' : 'Add'} ${game.name} ${inWishlist ? 'from' : 'to'} wishlist`
	)

	button.addEventListener('click', async (e) => {
		e.stopPropagation()

		const existingEntry = wishlist.find(
			(entry) => String(entry.id) === String(game.id)
		)
		button.disabled = true

		try {
			if (existingEntry) {
				await removeWishlistItem(existingEntry.wishlistId)
			} else {
				await addWishlistGame(game)
			}
			showStatus('')
		} catch (error) {
			console.error('Error updating wishlist:', error)
			showStatus(error.message)
		} finally {
			button.disabled = false
		}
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
const wishlistGrid = document.querySelector('.wishlist-grid')
const wishlistStatus = document.getElementById('wishlist-status')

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

async function wishlistRequest(path, payload) {
	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) {
		throw new Error('Please log in to update your wishlist.')
	}

	const response = await fetch(`http://10.17.0.219:3000${path}`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json'
		},
		body: JSON.stringify({
			token: sessionToken,
			...payload
		})
	})
	const data = await response.json()

	if (!response.ok) {
		throw new Error(data.message || 'The wishlist request failed.')
	}

	return data
}

function createWishlistCard(game) {
	const item = document.createElement('li')
	item.className = 'game-card'
	item.dataset.wishlistId = game.wishlistId

	const img = document.createElement('img')
	img.className = 'game-cover'
	img.alt = ''
	img.src = `https://cdn.akamai.steamstatic.com/steam/apps/${game.id}/library_600x900.jpg`
	img.addEventListener('error', () => {
		img.src = game.cover
	}, { once: true })

	const info = document.createElement('div')
	info.className = 'game-info'

	const title = document.createElement('h3')
	title.className = 'game-title'
	title.textContent = game.name

	const priceRow = document.createElement('div')
	priceRow.className = 'price-row'

	const priceLabel = document.createElement('span')
	priceLabel.className = 'price-label'
	priceLabel.textContent = 'Current price'

	const price = document.createElement('strong')
	price.className = 'game-price'
	price.textContent = game.price === null
		? 'Free / without price'
		: formatCurrency(game.price, game.currency)

	const wishlistButton = document.createElement('button')
	wishlistButton.type = 'button'
	wishlistButton.className = 'button-add-wishlist-game is-active'
	wishlistButton.setAttribute('aria-label', `Added ${game.name} to wishlist. Click to remove`)
	wishlistButton.setAttribute('aria-pressed', 'true')
	wishlistButton.title = 'Added to wishlist - click to remove'
	wishlistButton.innerHTML = '<svg class="icon" aria-hidden="true" width="20" height="20"><use href="#icon-heart"/></svg>'

	const purchasedButton = document.createElement('button')
	purchasedButton.type = 'button'
	purchasedButton.className = 'button-purchased-game'
	purchasedButton.textContent = 'Purchased'
	purchasedButton.setAttribute('aria-label', `Record purchase of ${game.name}`)
	purchasedButton.disabled = !Number.isFinite(game.price) || game.price <= 0
	if (purchasedButton.disabled) {
		purchasedButton.title = 'A purchase price is not available'
	}

	priceRow.append(priceLabel, price)
	info.append(title)
	item.append(img, info, priceRow, wishlistButton, purchasedButton)
	return item
}

function renderWishlist() {
	wishlistGrid.replaceChildren(...wishlist.map(createWishlistCard))
}

function refreshSearchWishlistButtons() {
	searchResults.querySelectorAll('.search-result').forEach((result) => {
		const button = result.querySelector('.button-add-wishlist-game')
		const inWishlist = wishlist.some(
			(entry) => String(entry.id) === result.dataset.id
		)
		button.classList.toggle('is-active', inWishlist)
		button.setAttribute('aria-pressed', String(inWishlist))
		button.title = inWishlist
			? 'Added to wishlist - click to remove'
			: 'Add to wishlist'
		button.setAttribute(
			'aria-label',
			`${inWishlist ? 'Remove' : 'Add'} ${result.querySelector('.game-title').textContent} ${inWishlist ? 'from' : 'to'} wishlist`
		)
	})
}

async function loadWishlist() {
	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) return

	wishlistStatus.textContent = ''
	try {
		const data = await wishlistRequest('/wishlist/list', {})
		if (localStorage.getItem('sessionToken') !== sessionToken) return

		wishlist = data.games
		renderWishlist()
		refreshSearchWishlistButtons()
	} catch (error) {
		if (localStorage.getItem('sessionToken') !== sessionToken) return

		console.error('Error loading wishlist:', error)
		wishlistStatus.textContent = 'Could not load your wishlist. Please try again.'
	}
}

async function addWishlistGame(game) {
	const data = await wishlistRequest('/wishlist', {
		gameId: String(game.id),
		name: game.name,
		cover: game.cover,
		price: game.price,
		currency: game.currency
	})

	wishlist = [
		data.game,
		...wishlist.filter((entry) => String(entry.id) !== String(game.id))
	]
	renderWishlist()
	refreshSearchWishlistButtons()
}

async function removeWishlistItem(wishlistId) {
	await wishlistRequest('/wishlist/remove', { wishlistId: wishlistId })
	wishlist = wishlist.filter((entry) => entry.wishlistId !== wishlistId)
	renderWishlist()
	refreshSearchWishlistButtons()
}

async function addPurchasedTransaction(game) {
	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) {
		throw new Error('Please log in to record a purchase.')
	}

	if (!Number.isFinite(game.price) || game.price <= 0) {
		throw new Error('A purchase price is not available for this game.')
	}

	const today = new Date()
	const date = [
		today.getFullYear(),
		String(today.getMonth() + 1).padStart(2, '0'),
		String(today.getDate()).padStart(2, '0')
	].join('-')

	const response = await fetch('http://10.17.0.219:3000/budget', {
		method: 'POST',
		headers: {
			'content-type': 'application/json'
		},
		body: JSON.stringify({
			token: sessionToken,
			type: 'purchase',
			action: null,
			name: game.name,
			date: date,
			value: game.price
		})
	})
	const data = await response.json()
	if (!response.ok) {
		throw new Error(data.message || 'Could not record this purchase.')
	}

	renderBudgetTransactions([data.transaction, ...budgetTransactions])
}

wishlistGrid.addEventListener('click', async (event) => {
	const actionButton = event.target.closest(
		'.button-add-wishlist-game, .button-purchased-game'
	)
	if (!actionButton) return

	const item = actionButton.closest('.game-card')
	const game = wishlist.find((entry) => entry.wishlistId === item.dataset.wishlistId)
	actionButton.disabled = true
	wishlistStatus.textContent = ''

	try {
		if (actionButton.matches('.button-add-wishlist-game')) {
			await removeWishlistItem(item.dataset.wishlistId)
		} else if (game) {
			await addPurchasedTransaction(game)
		} else {
			throw new Error('Wishlist game not found.')
		}
	} catch (error) {
		console.error('Error processing wishlist action:', error)
		wishlistStatus.textContent = error.message
	} finally {
		actionButton.disabled = false
	}
})

const addBudgetDialog = document.getElementById('add-budget-dialog')
const addBudgetForm = addBudgetDialog.querySelector('form')
const addBudgetMessage = document.getElementById('add-budget-message')
const transactionList = document.querySelector('.user-transactions')
const budgetAmountDisplay = document.querySelector('.budget-amount')
const budgetStatus = document.getElementById('budget-status')
const transactionTypeSelect = document.getElementById('budget-transaction-type')
const budgetActionField = document.getElementById('budget-action-field')
const budgetActionSelect = budgetActionField.querySelector('select')
const removeTransactionDialog = document.getElementById('remove-transaction-dialog')
const removeTransactionMessage = document.getElementById('remove-transaction-message')
const removeTransactionTitle = document.getElementById('remove-transaction-title')
const removeTransactionPrompt = document.getElementById('remove-transaction-prompt')
const confirmRemoveTransactionButton = document.querySelector('.button-confirm-remove-transaction')
let budgetTransactions = []
let pendingRemoval = null

function getTransactionChangeInCents(transaction) {
	const valueInCents = Math.round(Number(transaction.value) * 100)
	return transaction.type === 'budget' && transaction.action === 'add'
		? valueInCents
		: -valueInCents
}

function formatDollars(valueInCents) {
	const sign = valueInCents < 0 ? '-' : '+'
	return `${sign}${(Math.abs(valueInCents) / 100).toLocaleString('en-US', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})}$`
}

function createTransactionElement(transaction) {
	const item = document.createElement('li')
	item.className = 'transaction'
	item.dataset.transactionId = transaction.transactionId

	const details = document.createElement('div')
	details.className = 'transaction-details'

	const type = document.createElement('span')
	type.className = 'type-transaction'
	type.textContent = transaction.type === 'purchase'
		? 'Purchase'
		: transaction.type === 'objective'
			? 'Budget to'
			: 'Budget'

	const transactionName = document.createElement('strong')
	transactionName.className = 'name-transaction'
	transactionName.textContent = transaction.name

	const transactionDate = document.createElement('time')
	transactionDate.className = 'date-transaction'
	transactionDate.dateTime = transaction.date
	const [year, month, day] = transaction.date.split('-')
	transactionDate.textContent = `${day}/${month}/${year}`

	const changeInCents = getTransactionChangeInCents(transaction)
	const transactionValue = document.createElement('span')
	transactionValue.className = 'value-transaction'
	transactionValue.textContent = formatDollars(changeInCents)

	const removeButton = document.createElement('button')
	removeButton.type = 'button'
	removeButton.className = 'button-remove-transaction'
	removeButton.setAttribute('aria-label', 'Remove transaction')
	removeButton.title = 'Remove transaction'
	removeButton.innerHTML = '<svg class="icon" aria-hidden="true" width="20" height="20"><use href="#icon-minus"/></svg>'

	details.append(type, transactionName, transactionDate, transactionValue, removeButton)
	item.append(details)
	return item
}

function renderBudgetTransactions(transactions) {
	budgetTransactions = transactions
	transactionList.replaceChildren(
		...budgetTransactions.map(createTransactionElement)
	)

	const budgetInCents = budgetTransactions.reduce(
		(total, transaction) => total + getTransactionChangeInCents(transaction),
		0
	)
	budgetAmountDisplay.textContent = formatDollars(budgetInCents)
}

transactionList.addEventListener('click', (event) => {
	const removeButton = event.target.closest('.button-remove-transaction')
	if (!removeButton) return

	pendingRemoval = {
		type: 'transaction',
		item: removeButton.closest('.transaction')
	}
	removeTransactionTitle.textContent = 'Remove transaction'
	removeTransactionPrompt.textContent = 'Are you sure?'
	removeTransactionMessage.textContent = ''
	removeTransactionDialog.showModal()
})

confirmRemoveTransactionButton.addEventListener('click', async () => {
	if (!pendingRemoval) return
	const removal = pendingRemoval

	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) {
		removeTransactionMessage.textContent = 'Please log in to remove this item.'
		return
	}

	confirmRemoveTransactionButton.disabled = true

	try {
		const isObjective = removal.type === 'objective'
		const response = await fetch(
			isObjective
				? 'http://10.17.0.219:3000/objectives/remove'
				: 'http://10.17.0.219:3000/budget/remove',
			{
			method: 'POST',
			headers: {
				'content-type': 'application/json'
			},
				body: JSON.stringify(isObjective
					? {
						token: sessionToken,
						objectiveId: removal.objective.objectiveId
					}
					: {
						token: sessionToken,
						transactionId: removal.item.dataset.transactionId
					})
			}
		)

		const data = await response.json()
		if (!response.ok) {
			removeTransactionMessage.textContent = data.message
			return
		}

		removeTransactionDialog.close()
		if (isObjective) {
			const objectiveId = removal.objective.objectiveId
			renderObjectives(objectives.filter((objective) => {
				return objective.objectiveId !== objectiveId
			}))
			renderBudgetTransactions(budgetTransactions.filter((transaction) => {
				return transaction.objectiveId !== objectiveId
			}))
			manageObjectiveDialog.close()
		} else {
			const transactionId = removal.item.dataset.transactionId
			renderBudgetTransactions(
				budgetTransactions.filter((transaction) => {
					return transaction.transactionId !== transactionId
				})
			)
			await loadObjectives()
		}
	} catch (error) {
		console.error('Error removing budget item:', error)
		removeTransactionMessage.textContent = 'Could not remove this item. Please try again.'
	} finally {
		confirmRemoveTransactionButton.disabled = false
	}
})

removeTransactionDialog.addEventListener('close', () => {
	pendingRemoval = null
	removeTransactionMessage.textContent = ''
	removeTransactionTitle.textContent = 'Remove transaction'
	removeTransactionPrompt.textContent = 'Are you sure?'
})

async function loadBudgetTransactions() {
	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) return

	budgetStatus.textContent = ''
	try {
		const response = await fetch('http://10.17.0.219:3000/budget/list', {
			method: 'POST',
			headers: {
				'content-type': 'application/json'
			},
			body: JSON.stringify({
				token: sessionToken
			})
		})

		const data = await response.json()
		if (!response.ok) {
			budgetStatus.textContent = data.message
			return
		}

		renderBudgetTransactions(data.transactions)
	} catch (error) {
		console.error('Error loading budget transactions:', error)
		budgetStatus.textContent = 'Could not load transactions. Please try again.'
	}
}

function updateBudgetActionVisibility() {
	const isBudget = transactionTypeSelect.value === 'budget'
	budgetActionField.hidden = !isBudget
	budgetActionSelect.disabled = !isBudget
}

transactionTypeSelect.addEventListener('change', updateBudgetActionVisibility)
updateBudgetActionVisibility()

addBudgetForm.addEventListener('submit', async (event) => {
	event.preventDefault()

	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) {
		addBudgetMessage.textContent = 'Please log in to add a transaction.'
		return
	}

	const formData = new FormData(addBudgetForm)
	const type = String(formData.get('type'))
	const transaction = {
		type: type,
		action: type === 'budget' ? formData.get('action') : null,
		name: String(formData.get('name')).trim(),
		date: String(formData.get('date')),
		value: Number(formData.get('value'))
	}

	try {
		const response = await fetch('http://10.17.0.219:3000/budget', {
			method: 'POST',
			headers: {
				'content-type': 'application/json'
			},
			body: JSON.stringify({
				token: sessionToken,
				...transaction
			})
		})

		const data = await response.json()
		if (!response.ok) {
			addBudgetMessage.textContent = data.message
			return
		}

		renderBudgetTransactions([data.transaction, ...budgetTransactions])
		addBudgetDialog.close()
	} catch (error) {
		console.error('Error saving budget transaction:', error)
		addBudgetMessage.textContent = 'Could not save the transaction. Please try again.'
	}
})

addBudgetDialog.addEventListener('close', () => {
	addBudgetForm.reset()
	addBudgetMessage.textContent = ''
	updateBudgetActionVisibility()
})

// Objectives
const objectiveList = document.querySelector('.user-objectives')
const objectivesStatus = document.getElementById('objectives-status')
const addObjectiveDialog = document.getElementById('add-objective-dialog')
const addObjectiveForm = addObjectiveDialog.querySelector('form')
const addObjectiveMessage = document.getElementById('add-objective-message')
const manageObjectiveDialog = document.getElementById('manage-objective-dialog')
const manageObjectiveForm = manageObjectiveDialog.querySelector('form')
const manageObjectiveTitle = document.getElementById('manage-objective-title')
const manageObjectiveTarget = document.getElementById('manage-objective-target')
const manageObjectiveCurrent = document.getElementById('manage-objective-current')
const manageObjectiveMessage = document.getElementById('manage-objective-message')
const removeObjectiveButton = manageObjectiveForm.querySelector('.button-remove-objective')
let objectives = []
let objectiveToManage = null

function formatObjectiveAmount(value) {
	return `${Number(value).toLocaleString('en-US', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2
	})}$`
}

function createObjectiveElement(objective) {
	const item = document.createElement('li')
	item.className = 'objective'
	item.dataset.objectiveId = objective.objectiveId

	const name = document.createElement('span')
	name.className = 'name-objective'
	name.textContent = objective.name

	const target = document.createElement('strong')
	target.className = 'value-objective'
	target.textContent = `Objective: ${formatObjectiveAmount(objective.targetValue)}`

	const bottom = document.createElement('div')
	bottom.className = 'objective-bottom'

	const current = document.createElement('strong')
	current.className = 'value-current'
	current.textContent = `Current: ${formatObjectiveAmount(objective.currentValue)}`

	const actions = document.createElement('div')
	actions.className = 'objective-actions'

	const manageButton = document.createElement('button')
	manageButton.type = 'button'
	manageButton.className = 'button-edit-objective'
	manageButton.setAttribute('aria-label', 'Manage objective')
	manageButton.title = 'Manage objective'
	manageButton.innerHTML = '<svg class="icon" aria-hidden="true" width="20" height="20"><use href="#icon-edit"/></svg>'

	actions.append(manageButton)
	bottom.append(current, actions)
	item.append(name, target, bottom)
	return item
}

function renderObjectives(nextObjectives) {
	objectives = nextObjectives
	objectiveList.replaceChildren(...objectives.map(createObjectiveElement))
}

async function loadObjectives() {
	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) return

	objectivesStatus.textContent = ''
	try {
		const response = await fetch('http://10.17.0.219:3000/objectives/list', {
			method: 'POST',
			headers: {
				'content-type': 'application/json'
			},
			body: JSON.stringify({ token: sessionToken })
		})

		const data = await response.json()
		if (!response.ok) {
			objectivesStatus.textContent = data.message
			return
		}

		renderObjectives(data.objectives)
	} catch (error) {
		console.error('Error loading objectives:', error)
		objectivesStatus.textContent = 'Could not load objectives. Please try again.'
	}
}

objectiveList.addEventListener('click', (event) => {
	const manageButton = event.target.closest('.button-edit-objective')
	if (!manageButton) return

	const objectiveItem = manageButton.closest('.objective')
	objectiveToManage = objectives.find(function (objective) {
		return objective.objectiveId === objectiveItem.dataset.objectiveId
	})
	if (!objectiveToManage) return

	manageObjectiveTitle.textContent = `Manage ${objectiveToManage.name}`
	manageObjectiveTarget.textContent =
		`Objective: ${formatObjectiveAmount(objectiveToManage.targetValue)}`
	manageObjectiveCurrent.textContent =
		`Current: ${formatObjectiveAmount(objectiveToManage.currentValue)}`
	manageObjectiveMessage.textContent = ''
	manageObjectiveDialog.showModal()
})

removeObjectiveButton.addEventListener('click', () => {
	if (!objectiveToManage) return

	pendingRemoval = {
		type: 'objective',
		objective: objectiveToManage
	}
	removeTransactionTitle.textContent = 'Remove objective'
	removeTransactionPrompt.textContent =
		'Are you sure? Its contributions will be refunded to your budget.'
	removeTransactionMessage.textContent = ''
	removeTransactionDialog.showModal()
})

addObjectiveForm.addEventListener('submit', async (event) => {
	event.preventDefault()

	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) {
		addObjectiveMessage.textContent = 'Please log in to add an objective.'
		return
	}

	const formData = new FormData(addObjectiveForm)
	try {
		const response = await fetch('http://10.17.0.219:3000/objectives', {
			method: 'POST',
			headers: {
				'content-type': 'application/json'
			},
			body: JSON.stringify({
				token: sessionToken,
				name: String(formData.get('name')).trim(),
				targetValue: Number(formData.get('value'))
			})
		})

		const data = await response.json()
		if (!response.ok) {
			addObjectiveMessage.textContent = data.message
			return
		}

		renderObjectives([data.objective, ...objectives])
		addObjectiveDialog.close()
	} catch (error) {
		console.error('Error creating objective:', error)
		addObjectiveMessage.textContent = 'Could not save the objective. Please try again.'
	}
})

addObjectiveDialog.addEventListener('close', () => {
	addObjectiveForm.reset()
	addObjectiveMessage.textContent = ''
})

manageObjectiveForm.addEventListener('submit', async (event) => {
	event.preventDefault()
	if (!objectiveToManage) return

	const sessionToken = localStorage.getItem('sessionToken')
	if (!sessionToken) {
		manageObjectiveMessage.textContent = 'Please log in to update this objective.'
		return
	}

	const formData = new FormData(manageObjectiveForm)
	try {
		const response = await fetch('http://10.17.0.219:3000/objectives/add', {
			method: 'POST',
			headers: {
				'content-type': 'application/json'
			},
			body: JSON.stringify({
				token: sessionToken,
				objectiveId: objectiveToManage.objectiveId,
				value: Number(formData.get('value'))
			})
		})

		const data = await response.json()
		if (!response.ok) {
			manageObjectiveMessage.textContent = data.message
			return
		}

		renderObjectives(objectives.map(function (objective) {
			return objective.objectiveId === data.objective.objectiveId
				? data.objective
				: objective
		}))
		renderBudgetTransactions([data.transaction, ...budgetTransactions])
		manageObjectiveDialog.close()
	} catch (error) {
		console.error('Error adding funds to objective:', error)
		manageObjectiveMessage.textContent = 'Could not update the objective. Please try again.'
	}
})

manageObjectiveDialog.addEventListener('close', () => {
	manageObjectiveForm.reset()
	manageObjectiveMessage.textContent = ''
	objectiveToManage = null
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
    loadBudgetTransactions()
	loadObjectives()
	loadWishlist()
}

function showLogin() {
    document.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close())
    appView.hidden = true
	authView.hidden = false
    loginSection.hidden = false
    registerSection.hidden = true
    renderBudgetTransactions([])
    budgetStatus.textContent = ''
    renderObjectives([])
    objectivesStatus.textContent = ''
	wishlist = []
	renderWishlist()
	wishlistStatus.textContent = ''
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