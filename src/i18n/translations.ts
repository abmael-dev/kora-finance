import type { CategoryIconName, CurrencyCode, LanguageCode } from '../types/finance'

export interface Translations {
  htmlLang: string
  speechLang: string
  app: {
    subtitle: string
    pageTitle: string
    activateLightTheme: string
    activateDarkTheme: string
  }
  nav: {
    mainNavigation: string
    month: string
    history: string
    newExpense: string
    newShort: string
    categories: string
    settings: string
  }
  month: {
    previousMonth: string
    nextMonth: string
    startPlanning: (monthName: string) => string
    allSettledPrefix: string
    remainingPrefix: string
    expenseSingular: string
    expensePlural: string
    remainingIn: (monthName: string) => string
    totalPlannedMonth: string
    percentPaid: (pct: number) => string
    paid: string
    pending: string
    paidOfTotal: (paidCount: number, totalCount: number) => string
    overdueCount: (count: number) => string
    noOverdue: string
    monthClosedTitle: string
    monthClosedDesc: (count: number, monthName: string) => string
    nextMonthBtn: string
    filterAll: (count: number) => string
    filterPending: (count: number) => string
    filterPaid: (count: number) => string
    filterOverdue: (count: number) => string
    allCategories: string
    emptyMonthTitle: (monthName: string) => string
    emptyMonthDesc: string
    addFirstExpense: string
    emptyFilterTitle: string
    emptyFilterDesc: string
    clearFilters: string
  }
  expenseItem: {
    markAsPending: (name: string) => string
    markAsPaid: (name: string) => string
    fixed: string
    statusPaid: string
    statusOverdue: string
    statusPending: string
    actionsFor: (name: string) => string
    edit: string
    duplicate: string
    cancelRecurrence: string
    delete: string
    notes: string
    dueDate: string
    daysOverdue: (days: number) => string
    type: string
    typeFixed: string
    typeVariable: string
    untilMonth: (monthShort: string) => string
    paidOn: string
  }
  expenseForm: {
    editTitle: string
    newTitle: string
    subtitle: string
    closeForm: string
    nameLabel: string
    namePlaceholder: string
    stopVoice: string
    fillByVoice: string
    stopRecording: string
    voicePrompt: string
    voiceUnsupported: string
    voiceSecureContext: string
    voiceDenied: string
    voiceNoSpeech: string
    voiceCaptureError: string
    voiceStartError: string
    voiceFilledTitle: string
    amountLabel: (currency: CurrencyCode) => string
    dueDateLabel: string
    typeLabel: string
    variable: string
    fixedMonthly: string
    fixedHint: string
    fixedPeriodLabel: string
    periodIndefinite: string
    periodFixedTerm: string
    fixedEndDateLabel: string
    fixedPeriodUntilHint: (endMonthLabel: string) => string
    errEndDateInvalid: string
    categoryLabel: string
    notesLabel: string
    optional: string
    notesPlaceholder: string
    cancel: string
    saveChanges: string
    addExpense: string
    errNameRequired: string
    errNameMax: (max: number) => string
    errAmountMin: string
    errAmountMax: (symbol: string, maxFormatted: string) => string
    errDueDateRequired: string
  }
  monthPicker: {
    title: string
    close: string
    prevYear: string
    nextYear: string
    backToCurrentMonth: string
  }
  history: {
    title: string
    emptySubtitle: string
    emptyTitle: string
    emptyDesc: string
    subtitle: string
    openExport: string
    exportBtn: string
    monthlyAvg: string
    dailyAvg: string
    lastMonths: (months: number) => string
    lastDays: (days: number) => string
    selectedMonth: string
    selectedDay: string
    selectedMonthMeta: (monthName: string, progress: number) => string
    monthlyEvolution: string
    planned: string
    paid: string
    monthsLabel: (months: number) => string
    daysLabel: (days: number) => string
    prevPeriod: string
    nextPeriod: string
    backToCurrentPeriod: string
    swipeHint: string
    whereMoneyWent: (monthName: string) => string
    comparisonByMonth: string
    comparisonByDay: string
    currentBadge: string
    todayBadge: string
    paidSummary: (paidCount: number, totalCount: number, progress: number) => string
  }
  exportModal: {
    title: string
    subtitle: string
    close: string
    statementTitle: (monthLabel: string) => string
    statementDesc: string
    evolutionTitle: (rangeLabel: string) => string
    evolutionDesc: string
    monthsOption: (months: number) => string
    daysOption: (days: number) => string
    reportTitle: (monthLabel: string) => string
    reportReady: string
    monthEnded: string
    hasExpenses: string
  }
  categories: {
    title: string
    subtitle: (monthName: string) => string
    newBtn: string
    defaultDesc: string
    inMonth: string
    editAria: (name: string) => string
    deleteAria: (name: string) => string
    editModalTitle: string
    newModalTitle: string
    close: string
    previewName: string
    previewDesc: string
    nameLabel: string
    namePlaceholder: string
    descLabel: string
    optional: string
    descPlaceholder: string
    colorLabel: string
    colorAria: (swatch: string) => string
    iconLabel: string
    cancel: string
    save: string
    createCategory: string
    iconLabels: Record<CategoryIconName, string>
  }
  settings: {
    title: string
    subtitle: string
    themeTitle: string
    themeDesc: string
    light: string
    lightDesc: string
    dark: string
    darkDesc: string
    languageTitle: string
    languageDesc: string
    currencyTitle: string
    currencyDesc: string
    currencyExample: (sample: string) => string
    currencyNames: Record<CurrencyCode, string>
    footer: string
  }
  toasts: {
    closeNotification: string
    actionBlocked: string
    operationFailed: string
    expenseAdded: string
    savedInMonth: (monthLabel: string) => string
    repeatsNextMonths: string
    repeatsUntil: (monthLabel: string) => string
    expenseUpdated: string
    movedToMonth: (monthLabel: string) => string
    markedPaid: string
    markedPending: string
    undo: string
    expenseDeleted: string
    expenseDuplicated: string
    recurrenceCancelled: string
    recurrenceCancelledDesc: string
    categoryCreated: string
    categoryUpdated: string
    categoryDeleted: string
    dataCleared: string
    dataClearedDesc: string
    pdfExported: string
    statementExported: string
    evolutionExported: string
    backupExported: string
  }
  exports: {
    pdfOnlyLastMonths: string
    pdfNoExpenses: string
    pdfMonthNotEnded: string
    pdfUnavailable: string
    pdfSubtitle: string
    pdfClosedBadge: string
    pdfSummaryLine: (total: string, count: number, date: string) => string
    pdfColDate: string
    pdfColDescription: string
    pdfColCategory: string
    pdfColType: string
    pdfColValue: string
    pdfTypeFixed: string
    pdfTypeVariable: string
    pdfTotalLabel: (monthUpper: string) => string
    pdfFooter: (page: number, totalPages: number) => string
    csvHeaders: [string, string, string, string, string]
    csvStatusPaid: string
    csvStatusOverdue: string
    csvStatusPending: string
    csvFallbackCategory: string
    xlsxSheetName: string
    xlsxChartTitle: (rangeLabel: string) => string
    xlsxHeaders: [string, string, string, string, string]
    xlsxTotal: string
    xlsxMonthsLabel: (months: number) => string
    xlsxDaysLabel: (days: number) => string
  }
}

const pt: Translations = {
  htmlLang: 'pt-BR',
  speechLang: 'pt-BR',
  app: {
    subtitle: 'Controle financeiro',
    pageTitle: 'Kora — Controle financeiro',
    activateLightTheme: 'Ativar tema claro',
    activateDarkTheme: 'Ativar tema escuro',
  },
  nav: {
    mainNavigation: 'Navegação principal',
    month: 'Mês',
    history: 'Histórico',
    newExpense: 'Novo gasto',
    newShort: 'Novo',
    categories: 'Categorias',
    settings: 'Ajustes',
  },
  month: {
    previousMonth: 'Mês anterior',
    nextMonth: 'Próximo mês',
    startPlanning: (m) => `Comece a planejar ${m}`,
    allSettledPrefix: 'Tudo quitado em',
    remainingPrefix: 'Faltam',
    expenseSingular: 'gasto',
    expensePlural: 'gastos',
    remainingIn: (m) => `em ${m}`,
    totalPlannedMonth: 'Total previsto no mês',
    percentPaid: (pct) => `${pct}% pago`,
    paid: 'Pago',
    pending: 'Pendente',
    paidOfTotal: (paid, total) => `${paid} de ${total} ${total === 1 ? 'pago' : 'pagos'}`,
    overdueCount: (count) => `${count} ${count === 1 ? 'atrasado' : 'atrasados'}`,
    noOverdue: 'Sem atrasos',
    monthClosedTitle: 'Mês 100% fechado!',
    monthClosedDesc: (count, m) => `Todos os ${count} gastos de ${m} foram pagos.`,
    nextMonthBtn: 'Próximo mês',
    filterAll: (c) => `Todos (${c})`,
    filterPending: (c) => `Pendentes (${c})`,
    filterPaid: (c) => `Pagos (${c})`,
    filterOverdue: (c) => `Atrasados (${c})`,
    allCategories: 'Todas categorias',
    emptyMonthTitle: (m) => `Nenhum gasto em ${m}`,
    emptyMonthDesc:
      'Adicione seus gastos fixos e variáveis para acompanhar tudo como uma lista de tarefas.',
    addFirstExpense: 'Adicionar primeiro gasto',
    emptyFilterTitle: 'Nenhum gasto encontrado com esse filtro',
    emptyFilterDesc: 'Experimente limpar os filtros para ver todos os itens do mês.',
    clearFilters: 'Limpar filtros',
  },
  expenseItem: {
    markAsPending: (name) => `Marcar ${name} como pendente`,
    markAsPaid: (name) => `Marcar ${name} como pago`,
    fixed: 'Fixo',
    statusPaid: 'Pago',
    statusOverdue: 'Vencido',
    statusPending: 'Pendente',
    actionsFor: (name) => `Ações para ${name}`,
    edit: 'Editar',
    duplicate: 'Duplicar',
    cancelRecurrence: 'Cancelar recorrência',
    delete: 'Excluir',
    notes: 'Observação',
    dueDate: 'Vencimento',
    daysOverdue: (d) => `${d}d atrasado`,
    type: 'Tipo',
    typeFixed: 'Fixo mensal',
    typeVariable: 'Variável',
    untilMonth: (m) => `até ${m}`,
    paidOn: 'Pago em',
  },
  expenseForm: {
    editTitle: 'Editar gasto',
    newTitle: 'Novo gasto',
    subtitle: 'Anote e acompanhe como uma tarefa do seu mês.',
    closeForm: 'Fechar formulário',
    nameLabel: 'Nome do gasto',
    namePlaceholder: 'Ex.: Aluguel, Mercado...',
    stopVoice: 'Parar gravação de áudio',
    fillByVoice: 'Preencher gasto por áudio',
    stopRecording: 'Parar gravação',
    voicePrompt: 'Ouvindo... fale ex.: "Aluguel 1500 reais dia 5 fixo"',
    voiceUnsupported: 'Reconhecimento de voz não é suportado neste navegador.',
    voiceSecureContext: 'O microfone exige HTTPS ou localhost neste navegador.',
    voiceDenied: 'Permissão do microfone negada no navegador.',
    voiceNoSpeech: 'Nenhuma fala detectada. Tente novamente.',
    voiceCaptureError: 'Não foi possível capturar o áudio. Tente novamente.',
    voiceStartError: 'Não foi possível iniciar o microfone.',
    voiceFilledTitle: 'Campos preenchidos por áudio',
    amountLabel: (c) => `Valor (${c})`,
    dueDateLabel: 'Vencimento',
    typeLabel: 'Tipo de gasto',
    variable: 'Variável',
    fixedMonthly: 'Fixo mensal',
    fixedHint: 'Gastos fixos aparecem automaticamente como pendentes nos meses seguintes.',
    fixedPeriodLabel: 'Período do gasto fixo',
    periodIndefinite: 'Sem fim',
    periodFixedTerm: 'Por período',
    fixedEndDateLabel: 'Repetir até a data',
    fixedPeriodUntilHint: (endLabel) => `Repete automaticamente até ${endLabel}.`,
    errEndDateInvalid: 'A data final deve ser igual ou posterior ao vencimento.',
    categoryLabel: 'Categoria',
    notesLabel: 'Observação',
    optional: '(opcional)',
    notesPlaceholder: 'Ex.: Boleto no e-mail, débito automático, parcela 2/6...',
    cancel: 'Cancelar',
    saveChanges: 'Salvar alterações',
    addExpense: 'Adicionar gasto',
    errNameRequired: 'Digite o nome do gasto.',
    errNameMax: (max) => `O nome pode ter no máximo ${max} caracteres.`,
    errAmountMin: 'Informe um valor maior que zero.',
    errAmountMax: (sym, max) => `O valor máximo permitido é ${sym} ${max}.`,
    errDueDateRequired: 'Selecione a data de vencimento.',
  },
  monthPicker: {
    title: 'Selecionar mês',
    close: 'Fechar seletor de mês',
    prevYear: 'Ano anterior',
    nextYear: 'Próximo ano',
    backToCurrentMonth: 'Voltar para o mês atual',
  },
  history: {
    title: 'Histórico',
    emptySubtitle: 'Compare a evolução dos seus gastos mês a mês.',
    emptyTitle: 'Ainda não há histórico para comparar',
    emptyDesc: 'Adicione gastos nos seus meses para acompanhar sua evolução.',
    subtitle: 'Evolução mensal e comparativo de pagamentos.',
    openExport: 'Abrir tela de exportação',
    exportBtn: 'Exportar',
    monthlyAvg: 'Média mensal',
    dailyAvg: 'Média diária',
    lastMonths: (m) => `Últimos ${m} meses`,
    lastDays: (d) => `Últimos ${d} dias`,
    selectedMonth: 'Mês selecionado',
    selectedDay: 'Dia selecionado',
    selectedMonthMeta: (m, pct) => `${m} · ${pct}% pago`,
    monthlyEvolution: 'Evolução mensal',
    planned: 'Previsto',
    paid: 'Pago',
    monthsLabel: (m) => `${m} meses`,
    daysLabel: (d) => `${d} dias`,
    prevPeriod: 'Período anterior na evolução',
    nextPeriod: 'Próximo período na evolução',
    backToCurrentPeriod: 'Hoje',
    swipeHint: 'Arraste o gráfico para os lados para navegar',
    whereMoneyWent: (m) => `Onde foi seu dinheiro em ${m}`,
    comparisonByMonth: 'Comparativo por mês',
    comparisonByDay: 'Comparativo por dia',
    currentBadge: 'Atual',
    todayBadge: 'Hoje',
    paidSummary: (paid, total, pct) => `${paid} de ${total} pagos (${pct}%)`,
  },
  exportModal: {
    title: 'Exportar',
    subtitle: 'Escolha o extrato em CSV, a evolução em Excel ou o relatório em PDF.',
    close: 'Fechar tela de exportação',
    statementTitle: (m) => `Extrato (${m})`,
    statementDesc: 'CSV limpo · vencimento, título, categoria, status e valor',
    evolutionTitle: (label) => `Evolução (${label})`,
    evolutionDesc: 'Excel com tabela formatada e gráfico nativo',
    monthsOption: (m) => `${m} meses`,
    daysOption: (d) => `${d} dias`,
    reportTitle: (m) => `Relatório (${m})`,
    reportReady: 'Pronto para baixar em PDF',
    monthEnded: 'Mês encerrado',
    hasExpenses: 'Com gastos registrados',
  },
  categories: {
    title: 'Categorias',
    subtitle: (m) => `Personalize cores e ícones · resumo de ${m}.`,
    newBtn: 'Nova',
    defaultDesc: 'Gastos agrupados nesta categoria',
    inMonth: 'no mês',
    editAria: (n) => `Editar categoria ${n}`,
    deleteAria: (n) => `Excluir categoria ${n}`,
    editModalTitle: 'Editar categoria',
    newModalTitle: 'Nova categoria',
    close: 'Fechar',
    previewName: 'Nome da categoria',
    previewDesc: 'Descrição opcional',
    nameLabel: 'Nome',
    namePlaceholder: 'Ex.: Pets, Investimentos, Viagens...',
    descLabel: 'Descrição',
    optional: '(opcional)',
    descPlaceholder: 'Ex.: Ração, veterinário e banho',
    colorLabel: 'Cor',
    colorAria: (s) => `Cor ${s}`,
    iconLabel: 'Ícone',
    cancel: 'Cancelar',
    save: 'Salvar',
    createCategory: 'Criar categoria',
    iconLabels: {
      home: 'Casa',
      utensils: 'Comida',
      zap: 'Contas',
      tv: 'Assinaturas',
      'heart-pulse': 'Saúde',
      car: 'Transporte',
      ticket: 'Lazer',
      'graduation-cap': 'Educação',
      'shopping-bag': 'Compras',
      'credit-card': 'Cartão',
      smartphone: 'Tech',
      dumbbell: 'Treino',
      plane: 'Viagem',
      'piggy-bank': 'Reserva',
      tag: 'Outros',
    },
  },
  settings: {
    title: 'Configurações',
    subtitle: 'Aparência, idioma e moeda do aplicativo.',
    themeTitle: 'Tema',
    themeDesc: 'Alterne entre o modo claro minimalista e o modo escuro obsidian.',
    light: 'Claro',
    lightDesc: 'Branco & grafite',
    dark: 'Escuro',
    darkDesc: 'Obsidian & volt',
    languageTitle: 'Idioma',
    languageDesc: 'Escolha o idioma de exibição da plataforma.',
    currencyTitle: 'Moeda',
    currencyDesc: 'Formato de exibição dos valores em todo o aplicativo.',
    currencyExample: (sample) => `Exemplo: ${sample}`,
    currencyNames: {
      BRL: 'Real Brasileiro',
      USD: 'Dólar Americano',
      EUR: 'Euro',
    },
    footer: 'Kora — Controle financeiro · 100% local no seu dispositivo',
  },
  toasts: {
    closeNotification: 'Fechar notificação',
    actionBlocked: 'Ação bloqueada',
    operationFailed: 'Não foi possível concluir a operação.',
    expenseAdded: 'Gasto adicionado',
    savedInMonth: (m) => ` · salvo em ${m}`,
    repeatsNextMonths: ' · repete nos próximos meses',
    repeatsUntil: (m) => ` · repete até ${m}`,
    expenseUpdated: 'Gasto atualizado',
    movedToMonth: (m) => ` · movido para ${m}`,
    markedPaid: 'Gasto marcado como pago!',
    markedPending: 'Gasto voltou para pendente',
    undo: 'Desfazer',
    expenseDeleted: 'Gasto excluído',
    expenseDuplicated: 'Gasto duplicado',
    recurrenceCancelled: 'Recorrência cancelada',
    recurrenceCancelledDesc: ' · não repetirá nos próximos meses',
    categoryCreated: 'Categoria criada',
    categoryUpdated: 'Categoria atualizada',
    categoryDeleted: 'Categoria removida',
    dataCleared: 'Dados limpos',
    dataClearedDesc: 'Todos os gastos foram removidos. Comece do zero!',
    pdfExported: 'PDF exportado',
    statementExported: 'Extrato exportado',
    evolutionExported: 'Evolução mensal exportada',
    backupExported: 'Backup exportado',
  },
  exports: {
    pdfOnlyLastMonths: 'O PDF está disponível apenas para o mês atual e os 2 meses anteriores.',
    pdfNoExpenses: 'Nenhum gasto registrado neste mês.',
    pdfMonthNotEnded: 'Disponível assim que este mês encerrar.',
    pdfUnavailable: 'PDF disponível apenas após o fim do mês.',
    pdfSubtitle: 'Extrato Mensal Fechado',
    pdfClosedBadge: 'MES ENCERRADO',
    pdfSummaryLine: (total, count, date) =>
      `Total do mes: ${total}   |   ${count} ${count === 1 ? 'lancamento' : 'lancamentos'}   |   Emitido em ${date}`,
    pdfColDate: 'DATA',
    pdfColDescription: 'DESCRICAO',
    pdfColCategory: 'CATEGORIA',
    pdfColType: 'TIPO',
    pdfColValue: 'VALOR',
    pdfTypeFixed: 'Fixo',
    pdfTypeVariable: 'Variavel',
    pdfTotalLabel: (m) => `TOTAL DO MES (${m})`,
    pdfFooter: (page, total) =>
      `Kora - Controle financeiro (100% local)   |   Pagina ${page} de ${total}`,
    csvHeaders: ['vencimento', 'titulo', 'categoria', 'status', 'valor'],
    csvStatusPaid: 'Pago',
    csvStatusOverdue: 'Vencido',
    csvStatusPending: 'Pendente',
    csvFallbackCategory: 'Outros',
    xlsxSheetName: 'Evolucao',
    xlsxChartTitle: (r) => (r ? `Evolução Mensal (${r}) — Kora` : 'Evolução Mensal — Kora'),
    xlsxHeaders: ['Mês', 'Previsto', 'Pago', 'Pendente', 'Progresso'],
    xlsxTotal: 'Total',
    xlsxMonthsLabel: (m) => `${m} meses`,
    xlsxDaysLabel: (d) => `${d} dias`,
  },
}

const en: Translations = {
  htmlLang: 'en-US',
  speechLang: 'en-US',
  app: {
    subtitle: 'Personal finance',
    pageTitle: 'Kora — Personal finance',
    activateLightTheme: 'Switch to light theme',
    activateDarkTheme: 'Switch to dark theme',
  },
  nav: {
    mainNavigation: 'Main navigation',
    month: 'Month',
    history: 'History',
    newExpense: 'New expense',
    newShort: 'New',
    categories: 'Categories',
    settings: 'Settings',
  },
  month: {
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    startPlanning: (m) => `Start planning ${m}`,
    allSettledPrefix: 'All settled in',
    remainingPrefix: '',
    expenseSingular: 'expense left',
    expensePlural: 'expenses left',
    remainingIn: (m) => `in ${m}`,
    totalPlannedMonth: 'Total planned for the month',
    percentPaid: (pct) => `${pct}% paid`,
    paid: 'Paid',
    pending: 'Pending',
    paidOfTotal: (paid, total) => `${paid} of ${total} paid`,
    overdueCount: (count) => `${count} overdue`,
    noOverdue: 'No overdue bills',
    monthClosedTitle: 'Month 100% settled!',
    monthClosedDesc: (count, m) => `All ${count} expenses for ${m} have been paid.`,
    nextMonthBtn: 'Next month',
    filterAll: (c) => `All (${c})`,
    filterPending: (c) => `Pending (${c})`,
    filterPaid: (c) => `Paid (${c})`,
    filterOverdue: (c) => `Overdue (${c})`,
    allCategories: 'All categories',
    emptyMonthTitle: (m) => `No expenses in ${m}`,
    emptyMonthDesc:
      'Add your fixed and variable expenses to track everything like a checklist.',
    addFirstExpense: 'Add first expense',
    emptyFilterTitle: 'No expenses match this filter',
    emptyFilterDesc: 'Try clearing the filters to see all items for this month.',
    clearFilters: 'Clear filters',
  },
  expenseItem: {
    markAsPending: (name) => `Mark ${name} as pending`,
    markAsPaid: (name) => `Mark ${name} as paid`,
    fixed: 'Fixed',
    statusPaid: 'Paid',
    statusOverdue: 'Overdue',
    statusPending: 'Pending',
    actionsFor: (name) => `Actions for ${name}`,
    edit: 'Edit',
    duplicate: 'Duplicate',
    cancelRecurrence: 'Cancel recurrence',
    delete: 'Delete',
    notes: 'Notes',
    dueDate: 'Due date',
    daysOverdue: (d) => `${d}d overdue`,
    type: 'Type',
    typeFixed: 'Monthly fixed',
    typeVariable: 'Variable',
    untilMonth: (m) => `until ${m}`,
    paidOn: 'Paid on',
  },
  expenseForm: {
    editTitle: 'Edit expense',
    newTitle: 'New expense',
    subtitle: 'Track it like a task for your month.',
    closeForm: 'Close form',
    nameLabel: 'Expense name',
    namePlaceholder: 'e.g. Rent, Groceries...',
    stopVoice: 'Stop voice recording',
    fillByVoice: 'Fill expense by voice',
    stopRecording: 'Stop recording',
    voicePrompt: 'Listening... say e.g. "Rent 1500 day 5 fixed"',
    voiceUnsupported: 'Voice recognition is not supported in this browser.',
    voiceSecureContext: 'Microphone requires HTTPS or localhost in this browser.',
    voiceDenied: 'Microphone permission denied in the browser.',
    voiceNoSpeech: 'No speech detected. Please try again.',
    voiceCaptureError: 'Could not capture audio. Please try again.',
    voiceStartError: 'Could not start the microphone.',
    voiceFilledTitle: 'Fields filled by voice',
    amountLabel: (c) => `Amount (${c})`,
    dueDateLabel: 'Due date',
    typeLabel: 'Expense type',
    variable: 'Variable',
    fixedMonthly: 'Monthly fixed',
    fixedHint: 'Fixed expenses automatically appear as pending in following months.',
    fixedPeriodLabel: 'Fixed expense period',
    periodIndefinite: 'Indefinite',
    periodFixedTerm: 'Fixed term',
    fixedEndDateLabel: 'Repeat until date',
    fixedPeriodUntilHint: (endLabel) => `Repeats automatically until ${endLabel}.`,
    errEndDateInvalid: 'End date must be on or after the due date.',
    categoryLabel: 'Category',
    notesLabel: 'Notes',
    optional: '(optional)',
    notesPlaceholder: 'e.g. Auto-debit, invoice by email, installment 2/6...',
    cancel: 'Cancel',
    saveChanges: 'Save changes',
    addExpense: 'Add expense',
    errNameRequired: 'Enter the expense name.',
    errNameMax: (max) => `Name can be at most ${max} characters.`,
    errAmountMin: 'Enter an amount greater than zero.',
    errAmountMax: (sym, max) => `Maximum allowed amount is ${sym} ${max}.`,
    errDueDateRequired: 'Select a due date.',
  },
  monthPicker: {
    title: 'Select month',
    close: 'Close month picker',
    prevYear: 'Previous year',
    nextYear: 'Next year',
    backToCurrentMonth: 'Back to current month',
  },
  history: {
    title: 'History',
    emptySubtitle: 'Compare your spending evolution month by month.',
    emptyTitle: 'No history to compare yet',
    emptyDesc: 'Add expenses across months to track your evolution.',
    subtitle: 'Monthly evolution and payment comparison.',
    openExport: 'Open export dialog',
    exportBtn: 'Export',
    monthlyAvg: 'Monthly average',
    dailyAvg: 'Daily average',
    lastMonths: (m) => `Last ${m} months`,
    lastDays: (d) => `Last ${d} days`,
    selectedMonth: 'Selected month',
    selectedDay: 'Selected day',
    selectedMonthMeta: (m, pct) => `${m} · ${pct}% paid`,
    monthlyEvolution: 'Monthly evolution',
    planned: 'Planned',
    paid: 'Paid',
    monthsLabel: (m) => `${m} months`,
    daysLabel: (d) => `${d} days`,
    prevPeriod: 'Previous period in evolution',
    nextPeriod: 'Next period in evolution',
    backToCurrentPeriod: 'Today',
    swipeHint: 'Swipe the chart left or right to browse',
    whereMoneyWent: (m) => `Where your money went in ${m}`,
    comparisonByMonth: 'Month-by-month comparison',
    comparisonByDay: 'Day-by-day comparison',
    currentBadge: 'Current',
    todayBadge: 'Today',
    paidSummary: (paid, total, pct) => `${paid} of ${total} paid (${pct}%)`,
  },
  exportModal: {
    title: 'Export',
    subtitle: 'Choose the CSV statement, Excel evolution, or PDF report.',
    close: 'Close export dialog',
    statementTitle: (m) => `Statement (${m})`,
    statementDesc: 'Clean CSV · due date, title, category, status, and amount',
    evolutionTitle: (label) => `Evolution (${label})`,
    evolutionDesc: 'Excel with formatted table and native chart',
    monthsOption: (m) => `${m} months`,
    daysOption: (d) => `${d} days`,
    reportTitle: (m) => `Report (${m})`,
    reportReady: 'Ready to download as PDF',
    monthEnded: 'Month ended',
    hasExpenses: 'Has recorded expenses',
  },
  categories: {
    title: 'Categories',
    subtitle: (m) => `Customize colors and icons · ${m} summary.`,
    newBtn: 'New',
    defaultDesc: 'Expenses grouped in this category',
    inMonth: 'this month',
    editAria: (n) => `Edit category ${n}`,
    deleteAria: (n) => `Delete category ${n}`,
    editModalTitle: 'Edit category',
    newModalTitle: 'New category',
    close: 'Close',
    previewName: 'Category name',
    previewDesc: 'Optional description',
    nameLabel: 'Name',
    namePlaceholder: 'e.g. Pets, Investments, Travel...',
    descLabel: 'Description',
    optional: '(optional)',
    descPlaceholder: 'e.g. Pet food, vet, grooming',
    colorLabel: 'Color',
    colorAria: (s) => `Color ${s}`,
    iconLabel: 'Icon',
    cancel: 'Cancel',
    save: 'Save',
    createCategory: 'Create category',
    iconLabels: {
      home: 'Home',
      utensils: 'Food',
      zap: 'Bills',
      tv: 'Subscriptions',
      'heart-pulse': 'Health',
      car: 'Transport',
      ticket: 'Leisure',
      'graduation-cap': 'Education',
      'shopping-bag': 'Shopping',
      'credit-card': 'Card',
      smartphone: 'Tech',
      dumbbell: 'Fitness',
      plane: 'Travel',
      'piggy-bank': 'Savings',
      tag: 'Other',
    },
  },
  settings: {
    title: 'Settings',
    subtitle: 'Appearance, language, and currency.',
    themeTitle: 'Theme',
    themeDesc: 'Switch between minimalist light mode and obsidian dark mode.',
    light: 'Light',
    lightDesc: 'White & graphite',
    dark: 'Dark',
    darkDesc: 'Obsidian & volt',
    languageTitle: 'Language',
    languageDesc: 'Choose the display language for the platform.',
    currencyTitle: 'Currency',
    currencyDesc: 'Display format for amounts across the app.',
    currencyExample: (sample) => `Example: ${sample}`,
    currencyNames: {
      BRL: 'Brazilian Real',
      USD: 'US Dollar',
      EUR: 'Euro',
    },
    footer: 'Kora — Personal finance · 100% local on your device',
  },
  toasts: {
    closeNotification: 'Close notification',
    actionBlocked: 'Action blocked',
    operationFailed: 'Could not complete the operation.',
    expenseAdded: 'Expense added',
    savedInMonth: (m) => ` · saved in ${m}`,
    repeatsNextMonths: ' · repeats in following months',
    repeatsUntil: (m) => ` · repeats until ${m}`,
    expenseUpdated: 'Expense updated',
    movedToMonth: (m) => ` · moved to ${m}`,
    markedPaid: 'Expense marked as paid!',
    markedPending: 'Expense set back to pending',
    undo: 'Undo',
    expenseDeleted: 'Expense deleted',
    expenseDuplicated: 'Expense duplicated',
    recurrenceCancelled: 'Recurrence cancelled',
    recurrenceCancelledDesc: ' · will not repeat in following months',
    categoryCreated: 'Category created',
    categoryUpdated: 'Category updated',
    categoryDeleted: 'Category deleted',
    dataCleared: 'Data cleared',
    dataClearedDesc: 'All expenses were removed. Start fresh!',
    pdfExported: 'PDF exported',
    statementExported: 'Statement exported',
    evolutionExported: 'Monthly evolution exported',
    backupExported: 'Backup exported',
  },
  exports: {
    pdfOnlyLastMonths: 'PDF is only available for the current month and the 2 previous months.',
    pdfNoExpenses: 'No expenses recorded for this month.',
    pdfMonthNotEnded: 'Available as soon as this month ends.',
    pdfUnavailable: 'PDF is available only after the month ends.',
    pdfSubtitle: 'Closed Monthly Statement',
    pdfClosedBadge: 'CLOSED MONTH',
    pdfSummaryLine: (total, count, date) =>
      `Month total: ${total}   |   ${count} ${count === 1 ? 'entry' : 'entries'}   |   Issued on ${date}`,
    pdfColDate: 'DATE',
    pdfColDescription: 'DESCRIPTION',
    pdfColCategory: 'CATEGORY',
    pdfColType: 'TYPE',
    pdfColValue: 'AMOUNT',
    pdfTypeFixed: 'Fixed',
    pdfTypeVariable: 'Variable',
    pdfTotalLabel: (m) => `MONTH TOTAL (${m})`,
    pdfFooter: (page, total) =>
      `Kora - Personal finance (100% local)   |   Page ${page} of ${total}`,
    csvHeaders: ['due_date', 'title', 'category', 'status', 'amount'],
    csvStatusPaid: 'Paid',
    csvStatusOverdue: 'Overdue',
    csvStatusPending: 'Pending',
    csvFallbackCategory: 'Other',
    xlsxSheetName: 'Evolution',
    xlsxChartTitle: (r) => (r ? `Monthly Evolution (${r}) — Kora` : 'Monthly Evolution — Kora'),
    xlsxHeaders: ['Month', 'Planned', 'Paid', 'Pending', 'Progress'],
    xlsxTotal: 'Total',
    xlsxMonthsLabel: (m) => `${m} months`,
    xlsxDaysLabel: (d) => `${d} days`,
  },
}

const es: Translations = {
  htmlLang: 'es-ES',
  speechLang: 'es-ES',
  app: {
    subtitle: 'Control financiero',
    pageTitle: 'Kora — Control financiero',
    activateLightTheme: 'Activar tema claro',
    activateDarkTheme: 'Activar tema oscuro',
  },
  nav: {
    mainNavigation: 'Navegación principal',
    month: 'Mes',
    history: 'Historial',
    newExpense: 'Nuevo gasto',
    newShort: 'Nuevo',
    categories: 'Categorías',
    settings: 'Ajustes',
  },
  month: {
    previousMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    startPlanning: (m) => `Empieza a planificar ${m}`,
    allSettledPrefix: 'Todo pagado en',
    remainingPrefix: 'Faltan',
    expenseSingular: 'gasto',
    expensePlural: 'gastos',
    remainingIn: (m) => `en ${m}`,
    totalPlannedMonth: 'Total previsto del mes',
    percentPaid: (pct) => `${pct}% pagado`,
    paid: 'Pagado',
    pending: 'Pendiente',
    paidOfTotal: (paid, total) => `${paid} de ${total} ${total === 1 ? 'pagado' : 'pagados'}`,
    overdueCount: (count) => `${count} ${count === 1 ? 'atrasado' : 'atrasados'}`,
    noOverdue: 'Sin atrasos',
    monthClosedTitle: '¡Mes 100% cerrado!',
    monthClosedDesc: (count, m) => `Todos los ${count} gastos de ${m} fueron pagados.`,
    nextMonthBtn: 'Mes siguiente',
    filterAll: (c) => `Todos (${c})`,
    filterPending: (c) => `Pendientes (${c})`,
    filterPaid: (c) => `Pagados (${c})`,
    filterOverdue: (c) => `Atrasados (${c})`,
    allCategories: 'Todas las categorías',
    emptyMonthTitle: (m) => `Sin gastos en ${m}`,
    emptyMonthDesc:
      'Agrega tus gastos fijos y variables para seguir todo como una lista de tareas.',
    addFirstExpense: 'Agregar primer gasto',
    emptyFilterTitle: 'No se encontraron gastos con este filtro',
    emptyFilterDesc: 'Prueba limpiar los filtros para ver todos los elementos del mes.',
    clearFilters: 'Limpiar filtros',
  },
  expenseItem: {
    markAsPending: (name) => `Marcar ${name} como pendiente`,
    markAsPaid: (name) => `Marcar ${name} como pagado`,
    fixed: 'Fijo',
    statusPaid: 'Pagado',
    statusOverdue: 'Vencido',
    statusPending: 'Pendiente',
    actionsFor: (name) => `Acciones para ${name}`,
    edit: 'Editar',
    duplicate: 'Duplicar',
    cancelRecurrence: 'Cancelar recurrencia',
    delete: 'Eliminar',
    notes: 'Observación',
    dueDate: 'Vencimiento',
    daysOverdue: (d) => `${d}d atrasado`,
    type: 'Tipo',
    typeFixed: 'Fijo mensual',
    typeVariable: 'Variable',
    untilMonth: (m) => `hasta ${m}`,
    paidOn: 'Pagado el',
  },
  expenseForm: {
    editTitle: 'Editar gasto',
    newTitle: 'Nuevo gasto',
    subtitle: 'Anótalo y síguelo como una tarea de tu mes.',
    closeForm: 'Cerrar formulario',
    nameLabel: 'Nombre del gasto',
    namePlaceholder: 'Ej.: Alquiler, Supermercado...',
    stopVoice: 'Detener grabación de audio',
    fillByVoice: 'Completar gasto por audio',
    stopRecording: 'Detener grabación',
    voicePrompt: 'Escuchando... di ej.: "Alquiler 1500 día 5 fijo"',
    voiceUnsupported: 'El reconocimiento de voz no es compatible con este navegador.',
    voiceSecureContext: 'El micrófono requiere HTTPS o localhost en este navegador.',
    voiceDenied: 'Permiso del micrófono denegado en el navegador.',
    voiceNoSpeech: 'No se detectó voz. Inténtalo de nuevo.',
    voiceCaptureError: 'No se pudo capturar el audio. Inténtalo de nuevo.',
    voiceStartError: 'No se pudo iniciar el micrófono.',
    voiceFilledTitle: 'Campos completados por audio',
    amountLabel: (c) => `Monto (${c})`,
    dueDateLabel: 'Vencimiento',
    typeLabel: 'Tipo de gasto',
    variable: 'Variable',
    fixedMonthly: 'Fijo mensual',
    fixedHint: 'Los gastos fijos aparecen automáticamente como pendientes en los meses siguientes.',
    fixedPeriodLabel: 'Período del gasto fijo',
    periodIndefinite: 'Sin fin',
    periodFixedTerm: 'Con plazo',
    fixedEndDateLabel: 'Repetir hasta la fecha',
    fixedPeriodUntilHint: (endLabel) => `Se repite automáticamente hasta ${endLabel}.`,
    errEndDateInvalid: 'La fecha final debe ser igual o posterior al vencimiento.',
    categoryLabel: 'Categoría',
    notesLabel: 'Observación',
    optional: '(opcional)',
    notesPlaceholder: 'Ej.: Factura por correo, débito automático, cuota 2/6...',
    cancel: 'Cancelar',
    saveChanges: 'Guardar cambios',
    addExpense: 'Agregar gasto',
    errNameRequired: 'Ingresa el nombre del gasto.',
    errNameMax: (max) => `El nombre puede tener como máximo ${max} caracteres.`,
    errAmountMin: 'Ingresa un monto mayor que cero.',
    errAmountMax: (sym, max) => `El monto máximo permitido es ${sym} ${max}.`,
    errDueDateRequired: 'Selecciona la fecha de vencimiento.',
  },
  monthPicker: {
    title: 'Seleccionar mes',
    close: 'Cerrar selector de mes',
    prevYear: 'Año anterior',
    nextYear: 'Año siguiente',
    backToCurrentMonth: 'Volver al mes actual',
  },
  history: {
    title: 'Historial',
    emptySubtitle: 'Compara la evolución de tus gastos mes a mes.',
    emptyTitle: 'Aún no hay historial para comparar',
    emptyDesc: 'Agrega gastos en tus meses para seguir tu evolución.',
    subtitle: 'Evolución mensual y comparativo de pagos.',
    openExport: 'Abrir pantalla de exportación',
    exportBtn: 'Exportar',
    monthlyAvg: 'Promedio mensual',
    dailyAvg: 'Promedio diario',
    lastMonths: (m) => `Últimos ${m} meses`,
    lastDays: (d) => `Últimos ${d} días`,
    selectedMonth: 'Mes seleccionado',
    selectedDay: 'Día seleccionado',
    selectedMonthMeta: (m, pct) => `${m} · ${pct}% pagado`,
    monthlyEvolution: 'Evolución mensual',
    planned: 'Previsto',
    paid: 'Pagado',
    monthsLabel: (m) => `${m} meses`,
    daysLabel: (d) => `${d} días`,
    prevPeriod: 'Período anterior en la evolución',
    nextPeriod: 'Período siguiente en la evolución',
    backToCurrentPeriod: 'Hoy',
    swipeHint: 'Desliza el gráfico hacia los lados para navegar',
    whereMoneyWent: (m) => `Adónde fue tu dinero en ${m}`,
    comparisonByMonth: 'Comparativo por mes',
    comparisonByDay: 'Comparativo por día',
    currentBadge: 'Actual',
    todayBadge: 'Hoy',
    paidSummary: (paid, total, pct) => `${paid} de ${total} pagados (${pct}%)`,
  },
  exportModal: {
    title: 'Exportar',
    subtitle: 'Elige el extracto en CSV, la evolución en Excel o el informe en PDF.',
    close: 'Cerrar pantalla de exportación',
    statementTitle: (m) => `Extracto (${m})`,
    statementDesc: 'CSV limpio · vencimiento, título, categoría, estado y monto',
    evolutionTitle: (label) => `Evolución (${label})`,
    evolutionDesc: 'Excel con tabla formateada y gráfico nativo',
    monthsOption: (m) => `${m} meses`,
    daysOption: (d) => `${d} días`,
    reportTitle: (m) => `Informe (${m})`,
    reportReady: 'Listo para descargar en PDF',
    monthEnded: 'Mes cerrado',
    hasExpenses: 'Con gastos registrados',
  },
  categories: {
    title: 'Categorías',
    subtitle: (m) => `Personaliza colores e íconos · resumen de ${m}.`,
    newBtn: 'Nueva',
    defaultDesc: 'Gastos agrupados en esta categoría',
    inMonth: 'en el mes',
    editAria: (n) => `Editar categoría ${n}`,
    deleteAria: (n) => `Eliminar categoría ${n}`,
    editModalTitle: 'Editar categoría',
    newModalTitle: 'Nueva categoría',
    close: 'Cerrar',
    previewName: 'Nombre de la categoría',
    previewDesc: 'Descripción opcional',
    nameLabel: 'Nombre',
    namePlaceholder: 'Ej.: Mascotas, Inversiones, Viajes...',
    descLabel: 'Descripción',
    optional: '(opcional)',
    descPlaceholder: 'Ej.: Comida, veterinario y baño',
    colorLabel: 'Color',
    colorAria: (s) => `Color ${s}`,
    iconLabel: 'Ícono',
    cancel: 'Cancelar',
    save: 'Guardar',
    createCategory: 'Crear categoría',
    iconLabels: {
      home: 'Casa',
      utensils: 'Comida',
      zap: 'Cuentas',
      tv: 'Suscripciones',
      'heart-pulse': 'Salud',
      car: 'Transporte',
      ticket: 'Ocio',
      'graduation-cap': 'Educación',
      'shopping-bag': 'Compras',
      'credit-card': 'Tarjeta',
      smartphone: 'Tecnología',
      dumbbell: 'Entreno',
      plane: 'Viaje',
      'piggy-bank': 'Ahorro',
      tag: 'Otros',
    },
  },
  settings: {
    title: 'Configuración',
    subtitle: 'Apariencia, idioma y moneda de la aplicación.',
    themeTitle: 'Tema',
    themeDesc: 'Alterna entre el modo claro minimalista y el modo oscuro obsidian.',
    light: 'Claro',
    lightDesc: 'Blanco y grafito',
    dark: 'Oscuro',
    darkDesc: 'Obsidian y volt',
    languageTitle: 'Idioma',
    languageDesc: 'Elige el idioma de visualización de la plataforma.',
    currencyTitle: 'Moneda',
    currencyDesc: 'Formato de visualización de los valores en toda la aplicación.',
    currencyExample: (sample) => `Ejemplo: ${sample}`,
    currencyNames: {
      BRL: 'Real Brasileño',
      USD: 'Dólar Estadounidense',
      EUR: 'Euro',
    },
    footer: 'Kora — Control financiero · 100% local en tu dispositivo',
  },
  toasts: {
    closeNotification: 'Cerrar notificación',
    actionBlocked: 'Acción bloqueada',
    operationFailed: 'No se pudo completar la operación.',
    expenseAdded: 'Gasto agregado',
    savedInMonth: (m) => ` · guardado en ${m}`,
    repeatsNextMonths: ' · se repite en los próximos meses',
    repeatsUntil: (m) => ` · se repite hasta ${m}`,
    expenseUpdated: 'Gasto actualizado',
    movedToMonth: (m) => ` · movido a ${m}`,
    markedPaid: '¡Gasto marcado como pagado!',
    markedPending: 'El gasto volvió a pendiente',
    undo: 'Deshacer',
    expenseDeleted: 'Gasto eliminado',
    expenseDuplicated: 'Gasto duplicado',
    recurrenceCancelled: 'Recurrencia cancelada',
    recurrenceCancelledDesc: ' · no se repetirá en los próximos meses',
    categoryCreated: 'Categoría creada',
    categoryUpdated: 'Categoría actualizada',
    categoryDeleted: 'Categoría eliminada',
    dataCleared: 'Datos borrados',
    dataClearedDesc: 'Se eliminaron todos los gastos. ¡Empieza de cero!',
    pdfExported: 'PDF exportado',
    statementExported: 'Extracto exportado',
    evolutionExported: 'Evolución mensual exportada',
    backupExported: 'Copia de seguridad exportada',
  },
  exports: {
    pdfOnlyLastMonths: 'El PDF solo está disponible para el mes actual y los 2 meses anteriores.',
    pdfNoExpenses: 'No hay gastos registrados en este mes.',
    pdfMonthNotEnded: 'Disponible en cuanto termine este mes.',
    pdfUnavailable: 'PDF disponible solo después de que termine el mes.',
    pdfSubtitle: 'Extracto Mensual Cerrado',
    pdfClosedBadge: 'MES CERRADO',
    pdfSummaryLine: (total, count, date) =>
      `Total del mes: ${total}   |   ${count} ${count === 1 ? 'movimiento' : 'movimientos'}   |   Emitido el ${date}`,
    pdfColDate: 'FECHA',
    pdfColDescription: 'DESCRIPCION',
    pdfColCategory: 'CATEGORIA',
    pdfColType: 'TIPO',
    pdfColValue: 'MONTO',
    pdfTypeFixed: 'Fijo',
    pdfTypeVariable: 'Variable',
    pdfTotalLabel: (m) => `TOTAL DEL MES (${m})`,
    pdfFooter: (page, total) =>
      `Kora - Control financiero (100% local)   |   Pagina ${page} de ${total}`,
    csvHeaders: ['vencimiento', 'titulo', 'categoria', 'estado', 'monto'],
    csvStatusPaid: 'Pagado',
    csvStatusOverdue: 'Vencido',
    csvStatusPending: 'Pendiente',
    csvFallbackCategory: 'Otros',
    xlsxSheetName: 'Evolucion',
    xlsxChartTitle: (r) => (r ? `Evolución Mensual (${r}) — Kora` : 'Evolución Mensual — Kora'),
    xlsxHeaders: ['Mes', 'Previsto', 'Pagado', 'Pendiente', 'Progreso'],
    xlsxTotal: 'Total',
    xlsxMonthsLabel: (m) => `${m} meses`,
    xlsxDaysLabel: (d) => `${d} días`,
  },
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = { pt, en, es }

export function getTranslations(language: LanguageCode = 'pt'): Translations {
  return TRANSLATIONS[language] ?? TRANSLATIONS.pt
}
