
const http = require('http');
const { databaseConnection } = require('./database');

// Function to send JSON responses
function sendJson(response, statusCode, data) {
    response.writeHead(statusCode, {
        'Content-Type': 'application/json'
    });

    response.end(JSON.stringify(data));
}

// Function to read the information sent by the client
function readRequestBody(request) {
    return new Promise(function (resolve, reject) {
        let body = '';

        request.on('data', function (chunk) {
            body += chunk;
        });

        request.on('end', function () {
            try {
                resolve(JSON.parse(body));
            } catch (error) {
                reject(error);
            }
        });

        request.on('error', reject);
    });
}

async function startServer() {
    const database = await databaseConnection();
    const users = database.collection('users');

    const server = http.createServer(
        async function (request, response) {

            try {
                // REGISTER
                if (request.url === '/users' && request.method === 'POST') {

                    const user = await readRequestBody(request);

                    const username = user.username.trim();
                    const email = user.email.trim().toLowerCase();
                    const password = user.password;

                    if (!username || !email || !password) {
                        sendJson(response, 400, {
                            message: 'Please fill in all fields!'
                        });
                        return;
                    }

                    const existingUser = await users.findOne({
                        $or: [
                            { username: username },
                            { email: email }
                        ]
                    });

                    if (existingUser) {
                        sendJson(response, 409, {
                            message: 'Username or email already exists!'
                        });
                        return;
                    }

                    await users.insertOne({
                        username: username,
                        email: email,
                        password: password
                    });

                    sendJson(response, 201, {
                        message: 'User registered successfully!'
                    });

                    return;
                }

                // LOGIN
                if (request.url === '/login' && request.method === 'POST') {

                    const user = await readRequestBody(request);

                    const username = user.username.trim();
                    const password = user.password;

                    const existingUser = await users.findOne({
                        username: username,
                        password: password
                    });

                    if (!existingUser) {
                        sendJson(response, 401, {
                            message: 'Incorrect username or password!'
                        });
                        return;
                    }

                    sendJson(response, 200, {
                        message: 'Login successful!'
                    });

                    return;
                }

                // ROUTE NOT FOUND
                sendJson(response, 404, {
                    message: 'Route not found!'
                });

            } catch (error) {
                console.error('Server error:', error);

                sendJson(response, 400, {
                    message: 'Something went wrong!'
                });
            }
        }
    );

    server.listen(3000, '0.0.0.0', function () {
        console.log('Server running on port 3000');
    });
}

startServer();
