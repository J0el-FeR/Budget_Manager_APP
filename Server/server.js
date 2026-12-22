
const http = require('http')
const crypto = require('crypto')
const { ObjectId } = require('mongodb')
const { databaseConnection } = require('./database')

// Store active login sessions
const sessions = new Map()


function sendJson(response, statusCode, data) {
    response.writeHead(statusCode, {
        'Content-Type': 'application/json'
    })

    response.end(JSON.stringify(data))
}

function readRequestBody(request) {
    return new Promise(function (resolve, reject) {
        let body = ''

        request.on('data', function (chunk) {
            body += chunk
        })

        request.on('end', function () {
            try {
                resolve(JSON.parse(body))
            } catch (error) {
                reject(error)
            }
        })

        request.on('error', reject)
    })
}

async function startServer() {
    const database = await databaseConnection()
    const users = database.collection('users')
    const wishlist = database.collection('wishlist')
    const budget = database.collection('budget')
    const objectives = database.collection('objectives')
    await wishlist.createIndex({ userId: 1, gameId: 1 }, { unique: true })

    const server = http.createServer(
        async function (request, response) {

            try {
                // REGISTER
                if (request.url === '/users' && request.method === 'POST') {

                    const user = await readRequestBody(request)

                    const username = user.username.trim()
                    const email = user.email.trim().toLowerCase()
                    const password = user.password

                    if (!username || !email || !password) {
                        sendJson(response, 400, {
                            message: 'Please fill in all fields!'
                        })
                        return
                    }

                    const existingUser = await users.findOne({
                        $or: [
                            { username: username },
                            { email: email }
                        ]
                    })

                    if (existingUser) {
                        sendJson(response, 409, {
                            message: 'Username or email already exists!'
                        })
                        return
                    }

                    await users.insertOne({
                        username: username,
                        email: email,
                        password: password
                    })

                    sendJson(response, 201, {
                        message: 'User registered successfully!'
                    })

                    return
                }

                // LIST WISHLIST
                if (request.url === '/wishlist/list' && request.method === 'POST') {

                    const data = await readRequestBody(request)
                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    const games = await wishlist.find({
                        userId: session.userId
                    }).sort({
                        createdAt: -1,
                        _id: -1
                    }).toArray()

                    sendJson(response, 200, {
                        games: games.map(function (game) {
                            return {
                                wishlistId: game._id.toString(),
                                id: game.gameId,
                                name: game.name,
                                cover: game.cover,
                                price: game.price,
                                currency: game.currency
                            }
                        })
                    })

                    return
                }

                // ADD GAME TO WISHLIST
                if (request.url === '/wishlist' && request.method === 'POST') {

                    const data = await readRequestBody(request)
                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    const gameId = typeof data.gameId === 'string'
                        ? data.gameId.trim()
                        : ''
                    const name = typeof data.name === 'string'
                        ? data.name.trim()
                        : ''
                    const cover = typeof data.cover === 'string'
                        ? data.cover.trim()
                        : ''
                    const currency = typeof data.currency === 'string'
                        ? data.currency.trim()
                        : ''
                    const price = data.price

                    if (
                        !/^\d+$/.test(gameId) ||
                        !name ||
                        name.length > 200 ||
                        !cover.startsWith('https://') ||
                        !currency ||
                        (price !== null && (
                            typeof price !== 'number' ||
                            !Number.isFinite(price) ||
                            price < 0
                        ))
                    ) {
                        sendJson(response, 400, {
                            message: 'Invalid game details!'
                        })
                        return
                    }

                    const gameFilter = {
                        userId: session.userId,
                        gameId: gameId
                    }
                    const existingGame = await wishlist.findOne(gameFilter)

                    if (existingGame) {
                        sendJson(response, 200, {
                            game: {
                                wishlistId: existingGame._id.toString(),
                                id: existingGame.gameId,
                                name: existingGame.name,
                                cover: existingGame.cover,
                                price: existingGame.price,
                                currency: existingGame.currency
                            }
                        })
                        return
                    }

                    const savedGame = {
                        ...gameFilter,
                        name: name,
                        cover: cover,
                        price: price,
                        currency: currency,
                        createdAt: new Date()
                    }

                    try {
                        const result = await wishlist.insertOne(savedGame)
                        sendJson(response, 201, {
                            game: {
                                wishlistId: result.insertedId.toString(),
                                id: gameId,
                                name: name,
                                cover: cover,
                                price: price,
                                currency: currency
                            }
                        })
                    } catch (error) {
                        if (error.code !== 11000) throw error

                        const duplicateGame = await wishlist.findOne(gameFilter)
                        if (!duplicateGame) throw error

                        sendJson(response, 200, {
                            game: {
                                wishlistId: duplicateGame._id.toString(),
                                id: duplicateGame.gameId,
                                name: duplicateGame.name,
                                cover: duplicateGame.cover,
                                price: duplicateGame.price,
                                currency: duplicateGame.currency
                            }
                        })
                    }

                    return
                }

                // REMOVE GAME FROM WISHLIST
                if (request.url === '/wishlist/remove' && request.method === 'POST') {

                    const data = await readRequestBody(request)
                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    if (
                        typeof data.wishlistId !== 'string' ||
                        !ObjectId.isValid(data.wishlistId)
                    ) {
                        sendJson(response, 400, {
                            message: 'Invalid wishlist item!'
                        })
                        return
                    }

                    const result = await wishlist.deleteOne({
                        _id: new ObjectId(data.wishlistId),
                        userId: session.userId
                    })

                    if (result.deletedCount === 0) {
                        sendJson(response, 404, {
                            message: 'Wishlist item not found!'
                        })
                        return
                    }

                    sendJson(response, 200, {
                        message: 'Game removed from wishlist!'
                    })

                    return
                }

                // LIST OBJECTIVES
                if (request.url === '/objectives/list' && request.method === 'POST') {

                    const data = await readRequestBody(request)
                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    const userObjectives = await objectives.find({
                        userId: session.userId
                    }).sort({
                        createdAt: 1,
                        _id: 1
                    }).toArray()

                    sendJson(response, 200, {
                        objectives: userObjectives.map(function (objective) {
                            return {
                                objectiveId: objective._id.toString(),
                                name: objective.name,
                                targetValue: objective.targetValue,
                                currentValue: objective.currentValue
                            }
                        })
                    })

                    return
                }

                // CREATE OBJECTIVE
                if (request.url === '/objectives' && request.method === 'POST') {

                    const data = await readRequestBody(request)
                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    const name = typeof data.name === 'string' ? data.name.trim() : ''
                    const targetValue = Number(data.targetValue)

                    if (!name || !Number.isFinite(targetValue) || targetValue <= 0) {
                        sendJson(response, 400, {
                            message: 'Please provide a name and a valid target value!'
                        })
                        return
                    }

                    const objective = {
                        userId: session.userId,
                        name: name,
                        targetValue: targetValue,
                        currentValue: 0,
                        createdAt: new Date()
                    }
                    const result = await objectives.insertOne(objective)

                    sendJson(response, 201, {
                        message: 'Objective created successfully!',
                        objective: {
                            objectiveId: result.insertedId.toString(),
                            name: objective.name,
                            targetValue: objective.targetValue,
                            currentValue: objective.currentValue
                        }
                    })

                    return
                }

                // ADD FUNDS TO OBJECTIVE
                if (request.url === '/objectives/add' && request.method === 'POST') {

                    const data = await readRequestBody(request)
                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    const value = Number(data.value)
                    if (
                        typeof data.objectiveId !== 'string'
                        || !ObjectId.isValid(data.objectiveId)
                        || !Number.isFinite(value)
                        || value <= 0
                    ) {
                        sendJson(response, 400, {
                            message: 'Please provide a valid amount!'
                        })
                        return
                    }

                    const objectiveFilter = {
                        _id: new ObjectId(data.objectiveId),
                        userId: session.userId
                    }
                    const objective = await objectives.findOne(objectiveFilter)

                    if (!objective) {
                        sendJson(response, 404, {
                            message: 'Objective not found!'
                        })
                        return
                    }

                    const updateResult = await objectives.updateOne(
                        objectiveFilter,
                        {
                            $inc: {currentValue: value},
                            $set: {updatedAt: new Date()}
                        }
                    )

                    if (updateResult.matchedCount === 0) {
                        sendJson(response, 404, {
                            message: 'Objective not found!'
                        })
                        return
                    }

                    const updatedObjective = await objectives.findOne(objectiveFilter)
                    const createdAt = new Date()
                    const transaction = {
                        type: 'objective',
                        action: null,
                        name: objective.name,
                        date: createdAt.toISOString().slice(0, 10),
                        value: value
                    }
                    let transactionResult

                    try {
                        transactionResult = await budget.insertOne({
                            userId: session.userId,
                            objectiveId: objective._id,
                            ...transaction,
                            createdAt: createdAt
                        })
                    } catch (error) {
                        await objectives.updateOne(
                            objectiveFilter,
                            {$inc: {currentValue: -value}}
                        )
                        throw error
                    }

                    sendJson(response, 200, {
                        message: 'Objective updated successfully!',
                        objective: {
                            objectiveId: updatedObjective._id.toString(),
                            name: updatedObjective.name,
                            targetValue: updatedObjective.targetValue,
                            currentValue: updatedObjective.currentValue
                        },
                        transaction: {
                            transactionId: transactionResult.insertedId.toString(),
                            objectiveId: objective._id.toString(),
                            ...transaction
                        }
                    })

                    return
                }

                // REMOVE OBJECTIVE AND REFUND ITS TRANSACTIONS
                if (request.url === '/objectives/remove' && request.method === 'POST') {

                    const data = await readRequestBody(request)
                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    if (
                        typeof data.objectiveId !== 'string'
                        || !ObjectId.isValid(data.objectiveId)
                    ) {
                        sendJson(response, 400, {
                            message: 'Invalid objective!'
                        })
                        return
                    }

                    const objectiveFilter = {
                        _id: new ObjectId(data.objectiveId),
                        userId: session.userId
                    }
                    const objective = await objectives.findOne(objectiveFilter)

                    if (!objective) {
                        sendJson(response, 404, {
                            message: 'Objective not found!'
                        })
                        return
                    }

                    const transactionFilter = {
                        userId: session.userId,
                        objectiveId: objective._id,
                        type: 'objective'
                    }
                    const objectiveTransactions = await budget.find(
                        transactionFilter
                    ).toArray()
                    const transactionDeleteResult = await budget.deleteMany(
                        transactionFilter
                    )
                    let objectiveDeleteResult

                    try {
                        objectiveDeleteResult = await objectives.deleteOne(
                            objectiveFilter
                        )
                    } catch (error) {
                        if (transactionDeleteResult.deletedCount > 0) {
                            await budget.insertMany(objectiveTransactions)
                        }
                        throw error
                    }

                    if (objectiveDeleteResult.deletedCount === 0) {
                        if (transactionDeleteResult.deletedCount > 0) {
                            await budget.insertMany(objectiveTransactions)
                        }

                        sendJson(response, 404, {
                            message: 'Objective not found!'
                        })
                        return
                    }

                    sendJson(response, 200, {
                        message: 'Objective removed successfully!',
                        refundedTransactions: transactionDeleteResult.deletedCount
                    })

                    return
                }

                // LIST BUDGET TRANSACTIONS
                if (request.url === '/budget/list' && request.method === 'POST') {

                    const data = await readRequestBody(request)
                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    const transactions = await budget.find({
                        userId: session.userId
                    }).sort({
                        createdAt: -1,
                        _id: -1
                    }).toArray()

                    sendJson(response, 200, {
                        transactions: transactions.map(function (transaction) {
                            return {
                                transactionId: transaction._id.toString(),
                                objectiveId: transaction.objectiveId
                                    ? transaction.objectiveId.toString()
                                    : null,
                                type: transaction.type,
                                action: transaction.action,
                                name: transaction.name,
                                date: transaction.date,
                                value: transaction.value
                            }
                        })
                    })

                    return
                }

                // ADD BUDGET TRANSACTION
                if (request.url === '/budget' && request.method === 'POST') {

                    const transaction = await readRequestBody(request)
                    const session = sessions.get(transaction.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    const name = typeof transaction.name === 'string'
                        ? transaction.name.trim()
                        : ''
                    const date = typeof transaction.date === 'string'
                        ? transaction.date
                        : ''
                    const dateValue = new Date(date + 'T00:00:00.000Z')
                    const value = Number(transaction.value)
                    const type = transaction.type
                    const action = transaction.action
                    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
                        && !Number.isNaN(dateValue.getTime())
                        && dateValue.toISOString().slice(0, 10) === date

                    if (
                        !name
                        || !validDate
                        || !Number.isFinite(value)
                        || value <= 0
                        || !['budget', 'purchase'].includes(type)
                        || (
                            type === 'budget'
                            && !['add', 'remove'].includes(action)
                        )
                    ) {
                        sendJson(response, 400, {
                            message: 'Please provide valid transaction details!'
                        })
                        return
                    }

                    const savedTransaction = {
                        type: type,
                        action: type === 'budget' ? action : null,
                        name: name,
                        date: date,
                        value: value
                    }

                    const result = await budget.insertOne({
                        userId: session.userId,
                        ...savedTransaction,
                        createdAt: new Date()
                    })

                    sendJson(response, 201, {
                        message: 'Transaction added successfully!',
                        transaction: {
                            transactionId: result.insertedId.toString(),
                            ...savedTransaction
                        }
                    })

                    return
                }

                // REMOVE BUDGET TRANSACTION
                if (request.url === '/budget/remove' && request.method === 'POST') {

                    const transaction = await readRequestBody(request)
                    const session = sessions.get(transaction.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    if (
                        typeof transaction.transactionId !== 'string'
                        || !ObjectId.isValid(transaction.transactionId)
                    ) {
                        sendJson(response, 400, {
                            message: 'Invalid transaction!'
                        })
                        return
                    }

                    const transactionFilter = {
                        _id: new ObjectId(transaction.transactionId),
                        userId: session.userId
                    }
                    const transactionToRemove = await budget.findOne(transactionFilter)

                    if (!transactionToRemove) {
                        sendJson(response, 404, {
                            message: 'Transaction not found!'
                        })
                        return
                    }

                    let objectiveFilter
                    if (transactionToRemove.type === 'objective') {
                        objectiveFilter = {
                            _id: transactionToRemove.objectiveId,
                            userId: session.userId
                        }
                        const objectiveUpdate = await objectives.updateOne(
                            objectiveFilter,
                            {$inc: {currentValue: -transactionToRemove.value}}
                        )

                        if (objectiveUpdate.matchedCount === 0) {
                            sendJson(response, 409, {
                                message: 'The objective for this transaction was not found.'
                            })
                            return
                        }
                    }

                    const result = await budget.deleteOne(transactionFilter)
                    if (result.deletedCount === 0) {
                        if (objectiveFilter) {
                            await objectives.updateOne(
                                objectiveFilter,
                                {$inc: {currentValue: transactionToRemove.value}}
                            )
                        }

                        sendJson(response, 404, {
                            message: 'Transaction not found!'
                        })
                        return
                    }

                    sendJson(response, 200, {
                        message: 'Transaction removed successfully!'
                    })

                    return
                }

                // LOGIN
                if (request.url === '/login' && request.method === 'POST') {

                    const user = await readRequestBody(request)

                    const username = user.username.trim()
                    const password = user.password

                    const existingUser = await users.findOne({
                        username: username,
                        password: password
                    })

                    if (!existingUser) {
                        sendJson(response, 401, {
                            message: 'Incorrect username or password!'
                        })
                        return
                    }

                    // Generate a unique session token
                    const sessionToken = crypto.randomBytes(32).toString('hex')

                    // Store the session
                    sessions.set(sessionToken, {
                        userId: existingUser._id,
                        username: existingUser.username
                    })

                    console.log('Active sessions:', sessions.size)

                    console.log(
                        'Logged-in users:',
                        Array.from(sessions.values()).map(function (session) {
                            return session.username
                        })
                    )

                    sendJson(response, 200, {
                        message: 'Login successful!',
                        token: sessionToken,
                        username: existingUser.username
                    })

                    return
                }

                // CHECK SESSION
                if (request.url === '/session' && request.method === 'POST') {

                    const data = await readRequestBody(request)

                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Not logged in!'
                        })
                        return
                    }

                    sendJson(response, 200, {
                        message: 'Session is active!',
                        username: session.username
                    })

                    return
                }

                // LOGOUT
                if (request.url === '/logout' && request.method === 'POST') {

                    const data = await readRequestBody(request)

                    const session = sessions.get(data.token)

                    if (!session) {
                        sendJson(response, 401, {
                            message: 'Session not found!'
                        })
                        return
                    }

                    // Delete the session
                    sessions.delete(data.token)

                    console.log('Active sessions:', sessions.size)

                    console.log(
                        'Logged-in users:',
                        Array.from(sessions.values()).map(function (session) {
                            return session.username
                        })
                    )

                    sendJson(response, 200, {
                        message: 'Logout successful!'
                    })

                    return
                }

                // ROUTE NOT FOUND
                sendJson(response, 404, {
                    message: 'Route not found!'
                })

            } catch (error) {
                console.error('Server error:', error)

                sendJson(response, 400, {
                    message: 'Something went wrong!'
                })
            }
        }
    )

    server.listen(3000, '0.0.0.0', function () {
        console.log('Server running on port 3000')
    })
}

startServer()
