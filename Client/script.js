
const registerForm = document.getElementById('register')
const checkMessage = document.getElementById('checkMessage')

const loginForm = document.getElementById('login')
const loginMessage = document.getElementById('loginMessage')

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
            },
            body: JSON.stringify({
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
    }
    catch (error) {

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
                username: username,
                password: password
            })
        })

        const data = await response.json()

        loginMessage.textContent = data.message

        if (response.ok) {
            loginForm.reset()
        }

    } catch (error) {

        console.error('Error:', error)
        loginMessage.textContent = 'It didnt connect to the server'

    }
})


