const mongodb = require('mongodb')
const client = new mongodb.MongoClient('mongodb://localhost:27017')

let database

async function databaseConnection() {
    try {
        await client.connect()
        console.log('Connected successfully to MongoDB')

        database = client.db('BudgetManagerAppDatabase')
        await database.collection('pictures').deleteMany({})

        const collections = await database.listCollections(
            {name: 'users'}
        ).toArray()

        if (collections.length === 0) {
            await database.createCollection('users')
            console.log('User Collection was created!')
        } else {
            console.log('User Collection already exists!')
        }

        return database

    } catch (error) {
        console.error('Error trying to connect to MongoDB:', error)
        throw error
    }
}

module.exports = {databaseConnection}



