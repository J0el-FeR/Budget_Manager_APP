const registerForm = document.getElementById('register')
const checkMessage = document.getElementById('checkMessage')

registerForm.addEventListener('submit', async function (event) {

    event.preventDefault()

    const username = document.getElementById('username').value
    const email = document.getElementById('email').value
    const password = document.getElementById('password').value

    try {
        const response = await fetch('http://localhost:3000/users', {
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

        message.textContent = data.message

        if (response.ok) {
            registerForm.reset();
        } else {
            checkMessage.textContent = 'Registration failed'
        }
    }
        catch (error) {

            console.error('Error:', error)
            checkMessage.textContent = 'It didnt connect to the server'

        }
})

