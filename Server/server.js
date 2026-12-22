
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
    const budget = database.collection('budget')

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

                    const result = await budget.deleteOne({
                        _id: new ObjectId(transaction.transactionId),
                        userId: session.userId
                    })

                    if (result.deletedCount === 0) {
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
