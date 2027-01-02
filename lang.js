"use strict";

// English is written in the screens themselves. This file holds the Portuguese for each text; {0}, {1} are filled in.
const LANGUAGES = { en: "English", pt: "Português" };
const language = LANGUAGES[localStorage.getItem("language")] ? localStorage.getItem("language") : "en";
const LOCALE = { en: "en-GB", pt: "pt-PT" }[language];

const PORTUGUESE = {
  // Sign in and home
  "First tap Share, then Add to Home Screen. Open SelfApp from its icon and sign in there.": "Primeiro toque em Partilhar e depois em Adicionar ao ecrã principal. Abra a SelfApp pelo ícone e inicie sessão aí.",
  "Email": "Email", "Password": "Palavra-passe", "Sign in": "Iniciar sessão", "Sign out": "Terminar sessão",
  "Email or password is wrong.": "O email ou a palavra-passe está errado.",
  "Could not sign in: {0}": "Não foi possível iniciar sessão: {0}",
  "Changes are still waiting. Go online first.": "Ainda há alterações por enviar. Ligue-se primeiro à internet.",
  "Language": "Idioma", "Design": "Aspeto", "Apps": "Aplicações",
  "Minimalist": "Minimalista", "The house": "A casa",
  "Good morning": "Bom dia", "Good afternoon": "Boa tarde", "Good evening": "Boa noite",
  "Back to Home": "Voltar ao início", "Back to names": "Voltar aos nomes", "Names": "Nomes",

  // Shared
  "Add": "Adicionar", "Edit": "Editar", "Done": "Feito", "Save": "Guardar", "Cancel": "Cancelar", "Close": "Fechar", "Undo": "Anular",
  "Delete": "Apagar", "Deleted": "Apagado", "Name": "Nome", "Date": "Data", "Day": "Dia",
  "Today": "Hoje", "Yesterday": "Ontem", "2 days ago": "Há 2 dias", "Another day": "Outro dia",
  "today": "hoje", "yesterday": "ontem", "{0} days ago": "há {0} dias", "on {0}": "a {0}",
  "Choose today or an earlier day.": "Escolha hoje ou um dia anterior.",
  "A change could not be saved": "Não foi possível guardar uma alteração",
  "Not synced ({0})": "Não sincronizado ({0})", "Offline": "Sem internet", "Updating": "A atualizar",
  "Up to date": "Atualizado", "Up to date at {0}": "Atualizado às {0}",
  ". 1 change waiting": ". 1 alteração por enviar", ". {0} changes waiting": ". {0} alterações por enviar",
  "Saved on this phone only. Sharing is not set up yet.": "Guardado só neste telemóvel. A partilha ainda não está configurada.",
  "Sharing is not set up yet.": "A partilha ainda não está configurada.",
  "Not set up yet: run goals-reading.sql in Supabase": "Ainda não configurado: execute goals-reading.sql no Supabase",

  // Groceries
  "Groceries": "Compras", "Add an item": "Adicionar um produto", "Add an item, like milk 2": "Por exemplo, leite 2",
  "to buy": "por comprar", "{0} to buy": "{0} por comprar", "Nothing to buy": "Nada para comprar",
  "Nothing to buy. Add an item above, or tap a usual item below.": "Nada para comprar. Adicione um produto acima ou toque num habitual abaixo.",
  "Nothing to buy. Add your first item above.": "Nada para comprar. Adicione o primeiro produto acima.",
  "In the basket": "No cesto", "Finish shop": "Terminar compras", "Shop finished": "Compras terminadas", "Usual items": "Habituais",
  "Forget {0}": "Esquecer {0}", "Add {0}": "Adicionar {0}", "{0} is already on the list": "{0} já está na lista",
  "Edit item": "Editar produto", "Quantity": "Quantidade", "2, 500 g, 1 bag": "2, 500 g, 1 saco", "Note": "Nota", "Brand, size, which shop": "Marca, tamanho, loja",
  "Remove from list": "Tirar da lista", "Removed from list": "Tirado da lista",

  // Year goals
  "Year goals": "Objetivos", "Weekly goals": "Objetivos semanais", "this week": "esta semana", "This week": "Esta semana",
  "Previous year": "Ano anterior", "Next year": "Ano seguinte", "Extra": "Extra", "Missed": "Falhado",
  "No goals yet. Add the first one below.": "Ainda não há objetivos. Adicione o primeiro abaixo.", "No goals yet": "Ainda sem objetivos",
  "Add a goal": "Adicionar objetivo", "New goal": "Novo objetivo", "Edit goal": "Editar objetivo", "Delete goal": "Apagar objetivo",
  "Goal": "Objetivo", "Every week": "Por semana", "Unit": "Unidade", "Starts on": "Começa a", "Run": "Corrida", "km": "km",
  "A new amount also changes the result of past weeks.": "Um novo valor também altera o resultado das semanas passadas.",
  "Not counted. This goal starts on {0}.": "Não conta. Este objetivo começa a {0}.",
  "Done, {0} {1} extra": "Feito, com {0} {1} extra", "Missed by {0} {1}": "Faltaram {0} {1}", "{0} {1} to go": "Faltam {0} {1}", "Still to come": "Ainda por chegar",
  "Edit {0}": "Editar {0}", "{0} {1} a week": "{0} {1} por semana", " of {0} {1}": " de {0} {1}",
  "{0} to {1}": "{0} a {1}", "This week, {0} to {1}": "Esta semana, {0} a {1}", "Back to this week": "Voltar a esta semana",
  "Add {0} to {1}": "Adicionar {0} a {1}", "Week {0}, from {1}": "Semana {0}, desde {1}",
  "{0}: {1} done, {2} of them with extra, {3} missed": "{0}: {1} feitas, {2} delas com extra, {3} falhadas",
  "{0} of {1} done this week": "{0} de {1} feitos esta semana",
  "1 goal, not started yet": "1 objetivo, ainda não começou", "{0} goals, not started yet": "{0} objetivos, ainda não começaram",
  "How many {0}?": "Quanto fez, em {0}?", "Enter a number above 0.": "Escreva um número acima de 0.", "Enter an amount above 0.": "Escreva um valor acima de 0.",
  "Delete \"{0}\" and everything logged for it?": "Apagar \"{0}\" e tudo o que foi registado?",

  // Reading
  "Reading": "Leitura", "In progress": "A ler", "in progress": "a ler", "Bought": "Comprado", "Wishlist": "Desejado", "Read": "Lido", "Status": "Estado",
  "Books to read": "Livros para ler", "{0} read, {1} on the wishlist": "{0} lidos, {1} desejados", "No books yet": "Ainda sem livros",
  "No books yet. Find one above to start the list.": "Ainda não há livros. Procure um acima para começar a lista.",
  "Title, author or ISBN": "Título, autor ou ISBN", "Find": "Procurar", "Use a photo": "Usar foto", "Photograph the front cover, or the barcode on the back.": "Fotografe a capa, ou o código de barras atrás.",
  "Add by hand": "Adicionar à mão", "Read in {0}": "Lidos em {0}", "Read, year unknown": "Lidos, ano desconhecido", "{0} of 5 stars": "{0} de 5 estrelas",
  "Searching": "A procurar", "Tap the right book": "Toque no livro certo", "Looking for this book": "À procura deste livro",
  "The barcode is fine, but the free catalogues do not know this edition. Photograph the front cover, or type the title.": "O código de barras está bom, mas os catálogos gratuitos não conhecem esta edição. Fotografe a capa ou escreva o título.",
  "No book found. Check the spelling, or add it by hand.": "Nenhum livro encontrado. Verifique a escrita ou adicione-o à mão.",
  "The book search is not reachable now. You can still add it by hand.": "A procura de livros não está disponível agora. Pode adicioná-lo à mão.",
  "Reading the photo": "A ler a foto", "This picture could not be opened. Try another one.": "Não foi possível abrir esta imagem. Tente outra.",
  "Reading the cover. The first time takes a little longer.": "A ler a capa. A primeira vez demora um pouco mais.", "Is it one of these?": "É um destes?",
  "This book was not recognised, so your photo is used as the cover. Type the title and author.": "Este livro não foi reconhecido, por isso a sua foto fica como capa. Escreva o título e o autor.",
  "Already on {0}'s list.": "Já está na lista de {0}.", "Edit book": "Editar livro", "Add book": "Adicionar livro", "Book removed": "Livro removido", "Remove book": "Remover livro",
  "Change photo": "Mudar foto", "Title": "Título", "Author": "Autor", "Finished on, if you know it": "Terminado a, se souber", "Rating": "Avaliação",
  "1 star": "1 estrela", "2 stars": "2 estrelas", "3 stars": "3 estrelas", "4 stars": "4 estrelas", "5 stars": "5 estrelas",
  "Opinion in one line": "Opinião numa linha", "What stayed with you?": "O que ficou consigo?",

  // Weight
  "Weight": "Peso", "Weight over time": "Peso ao longo do tempo", "Weight is not set up yet: run weight.sql in Supabase.": "O peso ainda não está configurado: execute weight.sql no Supabase.",
  "No weight yet. Add the first one below.": "Ainda não há pesos. Adicione o primeiro abaixo.", "No weight yet": "Ainda sem pesos",
  "Add weight": "Novo peso", "Change weight": "Alterar peso", "Weight deleted": "Peso apagado", "Period": "Período", "All weights": "Todos os pesos",
  "3 months": "3 meses", "1 year": "1 ano", "All": "Tudo", "Weight in kg": "Peso em kg", "Weight goal": "Objetivo de peso", "Goal in kg": "Objetivo em kg",
  "Remove goal": "Remover objetivo", "Set a goal": "Definir objetivo", "Goal {0}": "Meta {0}", "Port, goal": "Porto, objetivo",
  "Weight from {0} to {1}, from {2} to {3}": "Peso de {0} a {1}, de {2} para {3}",
  "Added {0}": "Registado {0}", "Last added {0}": "Último registo {0}", "Weighed {0}": "Pesado {0}", "At the goal": "No objetivo",
  "{0} above the goal": "{0} acima do objetivo", "{0} below the goal": "{0} abaixo do objetivo", "No change since {0}": "Sem alteração desde {0}",
  "{0} more than on {1}": "Mais {0} do que a {1}", "{0} less than on {1}": "Menos {0} do que a {1}",
  "Show fewer": "Mostrar menos", "Show all {0}": "Mostrar todos ({0})", "Replaces {0} on this day.": "Substitui {0} neste dia.",
  "Enter a weight in kg, like 78.4.": "Escreva um peso em kg, por exemplo 78,4.",

  // Medicines
  "Medicines": "Medicamentos", "Medicines is not set up yet: run medicines.sql in Supabase.": "Os medicamentos ainda não estão configurados: execute medicines.sql no Supabase.",
  "What is at home": "O que há em casa", "{0} at home": "{0} em casa", "to replace": "a substituir",
  "Add by name": "Adicionar", "Name or what it is for": "Nome ou para que serve",
  "No medicines yet. Add the first one above.": "Ainda não há medicamentos. Adicione o primeiro acima.", "No medicine matches this search.": "Nenhum medicamento corresponde a esta procura.",
  "Replace soon": "Substituir em breve", "At home": "Em casa", "Expired": "Fora de prazo",
  "Add medicine": "Novo medicamento", "Edit medicine": "Editar medicamento", "Remove medicine": "Remover medicamento", "Medicine removed": "Medicamento removido",
  "Used for": "Para que serve", "Pain, fever": "Dor, febre", "Expires (month and year)": "Validade (mês e ano)", "Names on the photo": "Nomes na foto",
  "Opened on": "Aberto a", "Months it lasts open": "Meses após abrir",
  "Fill in the last two only if the box says it does not last long after opening.": "Preencha os dois últimos só se a caixa disser que dura pouco depois de aberto.",
  "Enter the expiry date as month and year, like 02/2027.": "Escreva a validade com mês e ano, por exemplo 02/2027.",
  "Good for {0} months after opening": "Dura {0} meses depois de aberto", "Opened on {0}": "Aberto a {0}",
  "Reading the box. The first time takes a little longer.": "A ler a caixa. A primeira vez demora um pouco mais.",
  "Found the name and the expiry date. Check both before you save.": "Encontrei o nome e a validade. Confirme os dois antes de guardar.",
  "Found the name. Type the expiry date, or photograph the side where it is printed.": "Encontrei o nome. Escreva a validade ou fotografe o lado onde está impressa.",
  "Found the expiry date. Check it, and type the name or photograph the front.": "Encontrei a validade. Confirme-a e escreva o nome ou fotografe a frente.",
  "Nothing readable on this photo. Try closer and with more light, or type it.": "Não consegui ler esta foto. Tente mais perto e com mais luz, ou escreva.",
  "Medicine, the one at home expires {0}": "Medicamento, o de casa acaba o prazo em {0}", "another pack is good until {0}": "há outra embalagem até {0}",

  // Messages
  "Messages": "Mensagens", "Messages, {0} new": "Mensagens, {0} novas", "No messages. You get one here a month before a medicine expires.": "Sem mensagens. Recebe uma aqui um mês antes de um medicamento acabar o prazo.",
  "Expires on {0}.": "O prazo acaba a {0}.", "Expired on {0}. Do not use it, and take it back to a pharmacy.": "O prazo acabou a {0}. Não o use e entregue-o numa farmácia.",
  "It was added to Groceries.": "Foi adicionado às Compras.",
  "Turn on notifications": "Ativar notificações", "Send a test": "Enviar teste", "Turn off": "Desativar",
  "Notifications are on for this phone.": "As notificações estão ativas neste telemóvel.",
  "Get these messages on this phone, even when it is locked.": "Receba estas mensagens neste telemóvel, mesmo bloqueado.",
  "On an iPhone, open SelfApp from its icon on the Home Screen to turn on notifications.": "No iPhone, abra a SelfApp pelo ícone no ecrã principal para ativar as notificações.",
  "Notifications are blocked. Allow them in the iPhone's Settings, under Notifications, SelfApp.": "As notificações estão bloqueadas. Permita-as nas Definições do iPhone, em Notificações, SelfApp.",
  "That did not work. Check the internet connection and try again.": "Não funcionou. Verifique a ligação à internet e tente de novo.",
  "Test sent. It can take a few seconds.": "Teste enviado. Pode demorar alguns segundos.",
  "The test was not delivered. Turn notifications off and on again.": "O teste não foi entregue. Desative e volte a ativar as notificações.",

  // What medicines are used for. Saved in English, shown in the chosen language.
  "Diarrhoea": "Diarreia", "Diarrhoea, gut flora": "Diarreia, flora intestinal", "Heavy legs, haemorrhoids": "Pernas pesadas, hemorroidas",
  "Folic acid supplement": "Suplemento de ácido fólico", "Iodine supplement": "Suplemento de iodo", "Iron supplement": "Suplemento de ferro",
  "Nausea, vomiting": "Náuseas, vómitos", "Sore throat": "Dor de garganta", "Stomach protection, acid": "Proteção do estômago, acidez",
  "Stomach cramps": "Cólicas, espasmos", "Allergies": "Alergias", "Sleep": "Sono", "Inflammation, pain, fever": "Inflamação, dor, febre", "Blocked nose": "Nariz entupido",
};

function t(text, ...values) {
  return (language === "pt" ? PORTUGUESE[text] ?? text : text).replace(/\{(\d)\}/g, (_, index) => values[index]);
}

// The fixed texts in index.html.
function translatePage() {
  document.documentElement.lang = LOCALE;
  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode;
    if (node.data.trim()) node.data = node.data.replace(node.data.trim(), () => t(node.data.trim()));
  }
  for (const name of ["placeholder", "aria-label", "data-title"]) {
    for (const node of document.querySelectorAll(`[${name}]`)) node.setAttribute(name, t(node.getAttribute(name)));
  }
}
