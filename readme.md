# Budget Manager App

Budget Manager is an desktop application for planning gaming purchases and personal spending. It includes account registration and login, a Steam game wishlist, budget and purchase transactions, and savings objectives.

![Budget Manager App preview](app-preview.png)

## Use the app

The user makes creates an account then switches to the login page to log in. After logging in, the user can:
- Search for games on the Steam and add them to their wishlist with a search bar.
- Add budget transactions and view the current balance.
- Add savings objectives and track progress toward them.
- Log out of the application.

### How to Run it

1. Install Node.js and pnpm.
2. Open a terminal in the project folder.
3. Install the client dependencies:

   ```powershell
   cd Client
   pnpm install
   ```

4. Start the app:

   ```powershell
   pnpm start
   ```

## Run MongoDB and the Node server locally

### 1. Start MongoDB

Install MongoDB Community Server and ensure `mongod.exe`.

then after is installed , open **Terminal**: inside the project folder `Server` and run:

```powershell
mongod --dbpath C:\Users\XX\mongo-data --port 27017
```

### 2. Start the Node.js server

Open antoher **Terminal** inside the project folder `Server` and run:

```powershell
pnpm install node
node server.js
```

When MongoDB is available, the server will connect and run.

### 3. Use the server localy
 
The  app normally uses the live server automatically. To use the local server instead:

1. Replace `http://10.17.0.219:3000` with `http://127.0.0.1:3000` in `Client/script.js`.
2. Replace `http://10.17.0.219:3000` with `http://127.0.0.1:3000` in `Client/index.html`.
3. Restart the  app with `pnpm start` from the `Client` folder.


### API

All API bodies are JSON. Routes that require authentication expect a session token in the JSON body as `token`.

## Student contributions

| Student | Work Done |
|---|---|
| **Joel Ferreira 2021213718** | Implemented and maintained the MongoDB connection and database setup, Node.js server functionality, budget transactions, savings objectives, wishlist persistence, and server/API integration. |
| **Diogo Filipe Martins da Silva 2023207093** | Developed the App interface and registration/login switch, implemented the Steam game search/API integration and wishlist UI, created the application styling and dialogs, and integrated client features with the Node.js API. |