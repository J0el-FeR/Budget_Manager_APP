const mongodb = require('mongodb')
const client = new mongodb.MongoClient('mongodb://localhost:27017')

let database

async function databaseConnection() {
    try {
        await client.connect()
        console.log('Connected successfully to MongoDB')

        database = client.db('BudgetManagerAppDatabase')

        const collectionNames = [
            'users',
            'wishlist',
            'budget',
            'objectives'
        ]
        const existingCollections = await database.listCollections().toArray()
        const existingCollectionNames = existingCollections.map(
            function (collection) {
                return collection.name
            }
        )

        for (const collectionName of collectionNames) {
            if (!existingCollectionNames.includes(collectionName)) {
                await database.createCollection(collectionName)
                console.log(collectionName + ' collection was created!')
            } else {
                console.log(collectionName + ' collection already exists!')
            }

            await database.collection(collectionName).deleteMany({})
        }

        return database

    } catch (error) {
        console.error('Error trying to connect to MongoDB:', error)
        throw error
    }
}

module.exports = {databaseConnection}



