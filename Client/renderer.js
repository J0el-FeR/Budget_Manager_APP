const formatar = (valor, moeda) =>
  new Intl.NumberFormat('pt-PT', { style: 'currency', currency: moeda }).format(valor)

document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault()
  const erro = document.getElementById('erro')
  const lista = document.getElementById('resultados')
  erro.textContent = ''
  lista.replaceChildren()

  try {
    const termo = document.getElementById('termo').value
    const jogos = await window.steam.pesquisar(termo)

    if (jogos.length === 0) {
      erro.textContent = 'Nenhum jogo encontrado.'
      return
    }

    for (const jogo of jogos) {
      const li = document.createElement('li')

      const img = document.createElement('img')
      img.src = jogo.capa
      img.alt = ''

      const texto = document.createElement('span')
      const preco = jogo.preco === null ? 'Grátis / sem preço' : formatar(jogo.preco, jogo.moeda)
      texto.textContent = ` ${jogo.nome} (ID ${jogo.id}) - ${preco}`

      li.append(img, texto)
      lista.appendChild(li)
    }
  } catch (err) {
    erro.textContent = 'Erro: ' + err.message
  }
})