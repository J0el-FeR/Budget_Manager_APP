document.getElementById('botao').addEventListener('click', async () => {
  const appid = document.getElementById('appid').value.trim()
  const erro = document.getElementById('erro')
  erro.textContent = ''

  try {
    const jogo = await window.steam.buscarJogo(appid)
    if (!jogo) {
      erro.textContent = 'Jogo não encontrado ou indisponível.'
      return
    }
    document.getElementById('nome').textContent = jogo.nome
    document.getElementById('capa').src = jogo.capa
    document.getElementById('preco').textContent = jogo.preco
  } catch (e) {
    erro.textContent = 'Erro: ' + e.message
  }
})