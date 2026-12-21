const registerForm = document.getElementById('register')
const checkMessage = document.getElementById('checkMessage')

const loginForm = document.getElementById('login')
const loginMessage = document.getElementById('loginMessage')

const userSession = document.getElementById('userSession')
const currentUser = document.getElementById('currentUser')
const logoutButton = document.getElementById('logout')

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

            // Display the logged-in user
            currentUser.textContent = data.username

            userSession.hidden = false
            registerForm.hidden = true
            loginForm.hidden = true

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

            currentUser.textContent = data.username

            userSession.hidden = false
            registerForm.hidden = true
            loginForm.hidden = true

        } else {

            localStorage.removeItem('sessionToken')

        }

    } catch (error) {

        console.error('Session error:', error)

    }
}

// LOGOUT
logoutButton.addEventListener('click', async function () {

    const sessionToken = localStorage.getItem('sessionToken')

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

        if (response.ok) {

            localStorage.removeItem('sessionToken')

            userSession.hidden = true
            registerForm.hidden = false
            loginForm.hidden = false

            loginMessage.textContent = data.message

        } else {

            loginMessage.textContent = data.message

        }

    } catch (error) {

        console.error('Logout error:', error)
        loginMessage.textContent = 'Could not connect to the server'

    }
})


// Run the session check when the application starts
checkSession()


