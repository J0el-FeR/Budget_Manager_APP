const http = require('http');
const { databaseConnection } = require('./database');

async function startServer() {

    // Connect to MongoDB
    const database = await databaseConnection();

    const server = http.createServer(
        async function (request, response) {

            if (request.url === '/users' && request.method === 'GET') {

                const users = await database
                    .collection('users')
                    .find({})
                    .toArray();

                response.writeHead(200, {
                    'Content-Type': 'application/json'
                });

                response.end(JSON.stringify(users));

            } else {
                response.writeHead(404);
                response.end('Not found');
            }
        }
    );

    // Start HTTP server
    server.listen(3000, '0.0.0.0', function () {
        console.log('Server running on port 3000');
    });
}

startServer();