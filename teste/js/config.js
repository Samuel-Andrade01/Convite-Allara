// =============================================================
//  DADOS DA FESTA — CÓPIA DA PÁGINA DE TESTE (/teste/)
//  urlPlanilha fica vazio de propósito: aqui nada é gravado na planilha.
//  Campo vazio ("") aparece no site como "Em breve".
// =============================================================
window.FESTA = {
  nome: "Allara",
  chamada: "Meu 1º aninho",

  data: "2027-01-23",     // formato ano-mês-dia
  horario: "13:00",
  duracaoHoras: 4,        // usado no botão "Salvar na agenda"
  local: "Clube 3M do Brasil",
  endereco: "SP-330 - Jardim Minezotta (Nova Veneza), Sumaré - SP, 13183-091",
  // link do local no Google Maps (se ficar vazio, o site busca pelo endereço)
  mapa: "https://www.google.com/maps/place/clube+3m+do+brasil+campinas/data=!4m2!3m1!1s0x94c8bef9cc783d93:0xf6e1209143d2c4c1",
  confirmarAte: "2027-01-10",  // último dia para confirmar

  // Sugestão de presentes (botão "Sugestão de presentes").
  // Cada item tem título, detalhe e imagem. Lista vazia = o botão some.
  presentes: [
    { titulo: "Brinquedos educativos", detalhe: "Para 1 ano", imagem: "../img/presente-brinquedos.svg", tituloEn: "Educational toys", detalheEn: "For 1-year-olds" },
    { titulo: "Roupas", detalhe: "Tamanho 1 ou GG", imagem: "../img/presente-roupas.svg", tituloEn: "Clothes", detalheEn: "Size 1 or GG (XL)" }
  ],

  maxPessoas: 10,                     // máximo de pessoas por confirmação
  permitirCriancaSemDocumento: true,  // criança pode ser confirmada sem CPF

  // Cole aqui o endereço do "App da Web" da planilha (termina em /exec).
  // Enquanto estiver vazio, o site fica em MODO DE TESTE e não salva nada.
  urlPlanilha: ""
};
