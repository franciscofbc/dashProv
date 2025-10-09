document.addEventListener('DOMContentLoaded', () => {
  let loadedData = [];
  let charts = {};
  const LOCAL_STORAGE_KEY_DATA = 'dashboardProventosData';
  const LOCAL_STORAGE_KEY_THEME = 'dashboardTheme';

  const themeToggle = document.getElementById('theme-toggle');
  const sunIcon = document.getElementById('theme-icon-sun');
  const moonIcon = document.getElementById('theme-icon-moon');
  const applyTheme = (theme) => {
    if (theme === 'dark') {
      document.body.classList.add('dark-mode');
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
    } else {
      document.body.classList.remove('dark-mode');
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
    }
  };
  const savedTheme = localStorage.getItem(LOCAL_STORAGE_KEY_THEME) || 'light';
  applyTheme(savedTheme);
  themeToggle.addEventListener('click', () => {
    const newTheme = document.body.classList.contains('dark-mode')
      ? 'light'
      : 'dark';
    localStorage.setItem(LOCAL_STORAGE_KEY_THEME, newTheme);
    applyTheme(newTheme);
    if (loadedData.length > 0) updateDashboard();
  });

  const csvFileInput = document.getElementById('csvFileInput');
  csvFileInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) {
      alert('Nenhum arquivo selecionado.');
      return;
    }
    const reader = new FileReader();
    reader.onload = function (e) {
      const text = e.target.result;
      try {
        loadedData = parseCSV(text);
        if (loadedData.length === 0) {
          throw new Error(
            'Nenhum dado válido encontrado. Verifique o formato.'
          );
        }
        localStorage.setItem(
          LOCAL_STORAGE_KEY_DATA,
          JSON.stringify(loadedData)
        );
        initializeDashboard();
      } catch (error) {
        alert('Erro ao processar o arquivo CSV.\n' + error.message);
      }
    };
    reader.readAsText(file);
  });

  // Encontra o input de arquivo e o span do nome do arquivo
  const inputArquivo = document.getElementById('csvFileInput');
  const spanNomeArquivo = document.getElementById('nome-arquivo');

  // Adiciona um "ouvinte" que percebe quando um arquivo é selecionado
  inputArquivo.addEventListener('change', function (event) {
    // Pega o nome do primeiro arquivo selecionado
    const nomeDoArquivo = event.target.files[0]
      ? event.target.files[0].name
      : 'Nenhum arquivo selecionado';

    // Atualiza o texto do span
    spanNomeArquivo.textContent = nomeDoArquivo;
  });

  const clearDataBtn = document.getElementById('clearDataBtn');
  clearDataBtn.addEventListener('click', () => {
    if (
      confirm(
        'Isso irá apagar os dados salvos e você precisará carregar o arquivo CSV novamente. Deseja continuar?'
      )
    ) {
      localStorage.removeItem(LOCAL_STORAGE_KEY_DATA);
      location.reload();
    }
  });

  function parseCSV(text) {
    const lines = text.trim().split(/\r\n|\n/);
    const headersLine = lines.shift();
    const headers = headersLine.split(',').map((h) => h.trim());
    const requiredHeaders = ['ticker', 'tipo', 'data', 'valor'];
    if (JSON.stringify(headers) !== JSON.stringify(requiredHeaders)) {
      throw new Error(
        `O cabeçalho do arquivo é inválido. Esperado: "${requiredHeaders.join(
          ','
        )}", Recebido: "${headers.join(',')}"`
      );
    }
    const data = [];
    for (const line of lines) {
      if (line.trim() === '') continue;
      const firstComma = line.indexOf(',');
      const secondComma = line.indexOf(',', firstComma + 1);
      const thirdComma = line.indexOf(',', secondComma + 1);
      if (firstComma === -1 || secondComma === -1 || thirdComma === -1) {
        console.warn(`Ignorando linha mal formada: ${line}`);
        continue;
      }
      const ticker = line.substring(0, firstComma).trim();
      const tipo = line.substring(firstComma + 1, secondComma).trim();
      const originalDate = line.substring(secondComma + 1, thirdComma).trim();
      const valorString = line.substring(thirdComma + 1).trim();
      if (!originalDate.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
        console.warn(
          `Ignorando linha com data inválida (${originalDate}): ${line}`
        );
        continue;
      }
      const dateParts = originalDate.split('/');
      const formattedDate = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;
      const valorNumerico = parseFloat(
        valorString.replace(/"/g, '').replace(/\./g, '').replace(',', '.')
      );
      if (isNaN(valorNumerico)) {
        console.warn(
          `Ignorando linha com valor inválido (${valorString}): ${line}`
        );
        continue;
      }
      data.push({ ticker, tipo, data: formattedDate, valor: valorNumerico });
    }
    return data;
  }

  function initializeDashboard() {
    if (!loadedData || loadedData.length === 0) {
      localStorage.removeItem(LOCAL_STORAGE_KEY_DATA);
      document.getElementById('uploadArea').classList.remove('hidden');
      document.getElementById('dashboardContent').classList.add('hidden');
      return;
    }
    document.getElementById('uploadArea').classList.add('hidden');
    document.getElementById('dashboardContent').classList.remove('hidden');
    document.getElementById('clearDataBtn').classList.remove('hidden');

    const uniqueTickers = [...new Set(loadedData.map((d) => d.ticker))].sort();
    const tickerSelect = document.getElementById('ticker');
    while (tickerSelect.options.length > 1) {
      tickerSelect.remove(1);
    }
    uniqueTickers.forEach((ticker) => {
      const option = document.createElement('option');
      option.value = ticker;
      option.textContent = ticker;
      tickerSelect.appendChild(option);
    });

    const uniqueTypes = [...new Set(loadedData.map((d) => d.tipo))].sort();
    const assetTypeSelect = document.getElementById('assetType');
    while (assetTypeSelect.options.length > 1) {
      assetTypeSelect.remove(1);
    }
    uniqueTypes.forEach((type) => {
      const option = document.createElement('option');
      option.value = type;
      option.textContent = type;
      assetTypeSelect.appendChild(option);
    });

    const yearFilter = document.getElementById('yearFilter');
    yearFilter.innerHTML = '';
    const years = [
      ...new Set(loadedData.map((d) => d.data.substring(0, 4))),
    ].sort((a, b) => b - a);
    const allYearsOption = document.createElement('option');
    allYearsOption.value = 'Todos';
    allYearsOption.textContent = 'Todos os Anos';
    yearFilter.appendChild(allYearsOption);
    years.forEach((year) => {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = year;
      yearFilter.appendChild(option);
    });
    setFullDateRange();

    document.getElementById('startDate').addEventListener('change', () => {
      document.getElementById('yearFilter').value = 'Todos';
      updateDashboard();
    });
    document.getElementById('endDate').addEventListener('change', () => {
      document.getElementById('yearFilter').value = 'Todos';
      updateDashboard();
    });
    document
      .getElementById('yearFilter')
      .addEventListener('change', handleYearFilterChange);
    document
      .getElementById('assetType')
      .addEventListener('change', updateDashboard);
    document
      .getElementById('ticker')
      .addEventListener('change', updateDashboard);
    document
      .getElementById('clearFiltersBtn')
      .addEventListener('click', resetAllFilters);

    updateDashboard();
  }

  function resetAllFilters() {
    document.getElementById('assetType').value = 'Todos';
    document.getElementById('ticker').value = 'Todos';
    document.getElementById('yearFilter').value = 'Todos';
    setFullDateRange();
    updateDashboard();
  }
  function setFullDateRange() {
    const dates = loadedData.map((d) => new Date(d.data + 'T00:00:00'));
    const minDate = new Date(Math.min(...dates)).toISOString().split('T')[0];
    const maxDate = new Date(Math.max(...dates)).toISOString().split('T')[0];
    document.getElementById('startDate').value = minDate;
    document.getElementById('endDate').value = maxDate;
  }
  function handleYearFilterChange(event) {
    const selectedYear = event.target.value;
    if (selectedYear === 'Todos') {
      setFullDateRange();
    } else {
      document.getElementById('startDate').value = `${selectedYear}-01-01`;
      document.getElementById('endDate').value = `${selectedYear}-12-31`;
    }
    updateDashboard();
  }
  function getFilteredData() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    const assetType = document.getElementById('assetType').value;
    const ticker = document.getElementById('ticker').value;
    const startDateTime = new Date(startDate + 'T00:00:00');
    const endDateTime = new Date(endDate + 'T00:00:00');
    return loadedData.filter((d) => {
      const date = new Date(d.data + 'T00:00:00');
      const typeMatch = assetType === 'Todos' || d.tipo === assetType;
      const tickerMatch = ticker === 'Todos' || d.ticker === ticker;
      return (
        date >= startDateTime && date <= endDateTime && typeMatch && tickerMatch
      );
    });
  }
  function updateDashboard() {
    const isDarkMode = document.body.classList.contains('dark-mode');
    Chart.defaults.font.family = "'Chubbo', sans-serif";
    Chart.defaults.color = isDarkMode ? '#adb5bd' : '#6c757d';
    Chart.defaults.borderColor = isDarkMode
      ? 'rgba(255, 255, 255, 0.1)'
      : 'rgba(0, 0, 0, 0.1)';

    const filteredData = getFilteredData();
    updateKPIs(filteredData);
    updateEvolucaoChart(filteredData);
    updateComposicaoCharts(filteredData);
    updateSazonalidadeChart(filteredData);
    updateAnualChart(filteredData);
    updateAtivoIndividualChart(filteredData);
    updateDataTable(filteredData);
  }
  const formatCurrency = (value) =>
    value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  function updateKPIs(data) {
    const totalRecebido = data.reduce((sum, item) => sum + item.valor, 0);
    document.getElementById('totalRecebido').textContent =
      formatCurrency(totalRecebido);
    const monthlySums = {};
    data.forEach((item) => {
      const monthYear = item.data.substring(0, 7);
      monthlySums[monthYear] = (monthlySums[monthYear] || 0) + item.valor;
    });
    const numMonths = Object.keys(monthlySums).length;
    const mediaMensal = numMonths > 0 ? totalRecebido / numMonths : 0;
    document.getElementById('mediaMensal').textContent =
      formatCurrency(mediaMensal);
    if (data.length > 0) {
      const lastMonthYear = Object.keys(monthlySums).sort().pop();
      const ultimoMesValor = monthlySums[lastMonthYear] || 0;
      document.getElementById('ultimoMes').textContent =
        formatCurrency(ultimoMesValor);
    } else {
      document.getElementById('ultimoMes').textContent = formatCurrency(0);
    }
    const maiorMesValor =
      numMonths > 0 ? Math.max(...Object.values(monthlySums)) : 0;
    document.getElementById('maiorMes').textContent =
      formatCurrency(maiorMesValor);
    const totalAtivos = new Set(data.map((d) => d.ticker)).size;
    document.getElementById('totalAtivos').textContent = totalAtivos;
  }
  function updateDataTable(data) {
    const tableBody = document.getElementById('dataTableBody');
    tableBody.innerHTML = '';
    const sortedData = data.sort((a, b) => new Date(b.data) - new Date(a.data));
    sortedData.forEach((item) => {
      const row = tableBody.insertRow();
      const dateParts = item.data.split('-');
      const displayDate = `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`;
      row.insertCell(0).textContent = displayDate;
      row.insertCell(1).textContent = item.ticker;
      row.insertCell(2).textContent = item.tipo;
      row.insertCell(3).textContent = formatCurrency(item.valor);
    });
  }
  function renderChart(canvasId, config) {
    if (charts[canvasId]) {
      charts[canvasId].destroy();
    }
    charts[canvasId] = new Chart(document.getElementById(canvasId), config);
  }
  function updateEvolucaoChart(data) {
    const uniqueTypes = [...new Set(data.map((item) => item.tipo))].sort();
    const colorPalette = [
      'rgba(54, 162, 235, 0.7)',
      'rgba(255, 99, 132, 0.7)',
      'rgba(75, 192, 192, 0.7)',
      'rgba(255, 206, 86, 0.7)',
      'rgba(153, 102, 255, 0.7)',
    ];
    const typeColorMap = {};
    uniqueTypes.forEach((type, index) => {
      typeColorMap[type] = colorPalette[index % colorPalette.length];
    });

    const monthlyData = {};
    data.forEach((item) => {
      const monthYear = item.data.substring(0, 7);
      if (!monthlyData[monthYear]) {
        monthlyData[monthYear] = {};
      }
      monthlyData[monthYear][item.tipo] =
        (monthlyData[monthYear][item.tipo] || 0) + item.valor;
    });

    const sortedLabels = Object.keys(monthlyData).sort();

    const monthNames = [
      'Jan',
      'Fev',
      'Mar',
      'Abr',
      'Mai',
      'Jun',
      'Jul',
      'Ago',
      'Set',
      'Out',
      'Nov',
      'Dez',
    ];
    const formattedLabels = sortedLabels.map((label) => {
      const [year, month] = label.split('-');
      return `${monthNames[parseInt(month) - 1]}/${year.substring(2)}`;
    });

    const datasets = uniqueTypes.map((type) => {
      const chartData = sortedLabels.map(
        (label) => monthlyData[label][type] || 0
      );
      return {
        label: type,
        data: chartData,
        backgroundColor: typeColorMap[type],
      };
    });

    renderChart('evolucaoChart', {
      type: 'bar',
      data: {
        labels: formattedLabels,
        datasets: datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { tooltip: { mode: 'index', intersect: false } },
        scales: {
          x: { stacked: true },
          y: { stacked: true, beginAtZero: true },
        },
      },
    });
  }
  function updateComposicaoCharts(data) {
    const byType = data.reduce((acc, item) => {
      acc[item.tipo] = (acc[item.tipo] || 0) + item.valor;
      return acc;
    }, {});
    renderChart('composicaoTipoChart', {
      type: 'doughnut',
      data: {
        labels: Object.keys(byType),
        datasets: [
          {
            data: Object.values(byType),
            backgroundColor: [
              'rgba(54, 162, 235, 0.7)',
              'rgba(255, 99, 132, 0.7)',
              'rgba(75, 192, 192, 0.7)',
              'rgba(255, 206, 86, 0.7)',
            ],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: true } },
      },
    });
    const byTicker = data.reduce((acc, item) => {
      acc[item.ticker] = (acc[item.ticker] || 0) + item.valor;
      return acc;
    }, {});
    const sortedTickers = Object.entries(byTicker)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 15);
    renderChart('composicaoAtivoChart', {
      type: 'bar',
      data: {
        labels: sortedTickers.map((item) => item[0]),
        datasets: [
          {
            label: 'Total Recebido',
            data: sortedTickers.map((item) => item[1]),
            backgroundColor: 'rgba(75, 192, 192, 0.7)',
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
      },
    });
  }
  function updateSazonalidadeChart(data) {
    const monthlyTotals = Array(12).fill(0);
    data.forEach((item) => {
      const monthIndex = parseInt(item.data.substring(5, 7), 10) - 1;
      monthlyTotals[monthIndex] += item.valor;
    });
    const monthLabels = [
      'Jan',
      'Fev',
      'Mar',
      'Abr',
      'Mai',
      'Jun',
      'Jul',
      'Ago',
      'Set',
      'Out',
      'Nov',
      'Dez',
    ];
    renderChart('sazonalidadeChart', {
      type: 'bar',
      data: {
        labels: monthLabels,
        datasets: [
          {
            label: 'Total Recebido no Mês',
            data: monthlyTotals,
            backgroundColor: 'rgba(153, 102, 255, 0.7)',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
      },
    });
  }
  function updateAnualChart(data) {
    const yearlyTotals = data.reduce((acc, item) => {
      const year = item.data.substring(0, 4);
      acc[year] = (acc[year] || 0) + item.valor;
      return acc;
    }, {});
    const labels = Object.keys(yearlyTotals).sort();
    const chartData = labels.map((year) => yearlyTotals[year]);
    renderChart('anualChart', {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Total Recebido no Ano',
            data: chartData,
            backgroundColor: 'rgba(46, 204, 113, 0.7)',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }
  function updateAtivoIndividualChart(filteredData) {
    const ticker = document.getElementById('ticker').value;
    const container = document.getElementById('ativoIndividualContainer');
    document.getElementById(
      'ativoIndividualTitle'
    ).innerText = `Evolução dos Proventos de ${ticker}`;

    if (ticker === 'Todos') {
      container.classList.add('hidden');
      return;
    }
    container.classList.remove('hidden');

    const assetData = filteredData
      .filter((d) => d.ticker === ticker)
      .sort((a, b) => new Date(a.data) - new Date(b.data));

    renderChart('ativoIndividualChart', {
      type: 'line',
      data: {
        // ALTERAÇÃO FEITA AQUI:
        labels: assetData.map((d) => {
          const parts = d.data.split('-'); // Ex: '2025-12-01' vira ['2025', '12', '01']
          return `${parts[2]}/${parts[1]}/${parts[0]}`; // Retorna '01/12/2025'
        }),
        datasets: [
          {
            label: 'Valor do Provento',
            data: assetData.map((d) => d.valor),
            borderColor: 'rgba(255, 159, 64, 1)',
            backgroundColor: 'rgba(255, 159, 64, 0.2)',
            fill: true,
            tension: 0.1,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        // Adicionado para garantir que o eixo Y comece em zero
        scales: {
          y: {
            beginAtZero: true,
          },
        },
      },
    });
  }

  try {
    const savedData = localStorage.getItem(LOCAL_STORAGE_KEY_DATA);
    if (savedData) {
      loadedData = JSON.parse(savedData);
      initializeDashboard();
    }
  } catch (e) {
    console.error('Erro ao carregar ou processar dados do localStorage', e);
    localStorage.removeItem(LOCAL_STORAGE_KEY_DATA);
  }
});
