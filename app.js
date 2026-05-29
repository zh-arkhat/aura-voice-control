/**
 * VoxControl — Интерактивный голосовой интерфейс управления
 * Реализован с использованием Web Speech API (распознавание и синтез речи)
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Элементы
  const btnMic = document.getElementById('btn-mic');
  const visualizer = document.getElementById('visualizer');
  const transcriptResult = document.getElementById('transcript-result');
  const feedbackMessage = document.getElementById('feedback-message');
  const statusIndicator = document.getElementById('status-indicator');
  const statusText = document.getElementById('status-text');
  const tasksBoard = document.getElementById('tasks-board');
  const btnClearBoard = document.getElementById('btn-clear-board');
  
  // Кнопки переключения тем
  const btnThemeSpace = document.getElementById('btn-theme-space');
  const btnThemeDark = document.getElementById('btn-theme-dark');
  const btnThemeLight = document.getElementById('btn-theme-light');

  // Состояние распознавания
  let isListening = false;
  let recognition = null;
  let speechTimeout = null;

  // Инициализация Web Speech Recognition
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    showStatus('error', 'API не поддерживается браузером');
    transcriptResult.innerHTML = '<span class="error-text">Web Speech API не поддерживается вашим браузером. Пожалуйста, используйте Google Chrome, Microsoft Edge или Safari.</span>';
    btnMic.disabled = true;
    speakFeedback('Извините, ваш браузер не поддерживает распознавание речи.');
  } else {
    recognition = new SpeechRecognition();
    recognition.continuous = false; // Слушаем одну команду за раз
    recognition.interimResults = true; // Отображаем промежуточные результаты
    recognition.lang = 'ru-RU'; // Язык распознавания по умолчанию

    // Привязка событий распознавания
    recognition.onstart = handleSpeechStart;
    recognition.onresult = handleSpeechResult;
    recognition.onerror = handleSpeechError;
    recognition.onend = handleSpeechEnd;
  }

  // Привязка кликов к кнопкам
  btnMic.addEventListener('click', toggleListening);
  btnClearBoard.addEventListener('click', clearBoard);

  btnThemeSpace.addEventListener('click', () => setTheme('space'));
  btnThemeDark.addEventListener('click', () => setTheme('dark'));
  btnThemeLight.addEventListener('click', () => setTheme('light'));

  // ==========================================
  // ФУНКЦИИ ГОЛОСОВОГО УПРАВЛЕНИЯ
  // ==========================================

  function toggleListening() {
    if (!recognition) return;

    if (isListening) {
      recognition.stop();
    } else {
      try {
        recognition.start();
      } catch (err) {
        console.error('Ошибка запуска Speech Recognition:', err);
      }
    }
  }

  function handleSpeechStart() {
    isListening = true;
    btnMic.classList.add('listening');
    visualizer.classList.add('listening');
    showStatus('listening', 'Слушаю вас...');
    
    transcriptResult.classList.remove('transcript-final');
    transcriptResult.classList.add('transcript-placeholder');
    transcriptResult.innerText = 'Говорите...';
    
    updateFeedback('Распознавание запущено. Произнесите команду.', 'accent');
  }

  function handleSpeechResult(event) {
    let interimTranscript = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      if (event.results[i].isFinal) {
        finalTranscript += event.results[i][0].transcript;
      } else {
        interimTranscript += event.results[i][0].transcript;
      }
    }

    // Отображаем промежуточный или финальный текст
    if (finalTranscript) {
      transcriptResult.classList.remove('transcript-placeholder');
      transcriptResult.classList.add('transcript-final');
      transcriptResult.innerText = finalTranscript;
      
      // Обрабатываем распознанную команду
      processCommand(finalTranscript);
    } else {
      transcriptResult.innerText = interimTranscript;
    }
  }

  function handleSpeechError(event) {
    console.error('Speech recognition error:', event.error);
    
    if (event.error === 'no-speech') {
      updateFeedback('Речь не обнаружена. Попробуйте еще раз.', 'error');
      showStatus('idle', 'Ожидание команды');
    } else if (event.error === 'not-allowed') {
      updateFeedback('Доступ к микрофону заблокирован!', 'error');
      showStatus('error', 'Нет доступа к микрофону');
      speakFeedback('Пожалуйста, разрешите доступ к микрофону в настройках браузера.');
    } else {
      updateFeedback(`Ошибка: ${event.error}`, 'error');
      showStatus('error', 'Ошибка распознавания');
    }
  }

  function handleSpeechEnd() {
    isListening = false;
    btnMic.classList.remove('listening');
    visualizer.classList.remove('listening');
    
    if (statusIndicator.classList.contains('listening')) {
      showStatus('idle', 'Ожидание команды');
    }
  }

  // ==========================================
  // АНАЛИЗАТОР И ПАРСЕР КОМАНД 🤖
  // ==========================================

  function processCommand(text) {
    const cleanText = text.toLowerCase().trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "");
    console.log('[Command Engine] Обработка команды:', cleanText);

    // 1. Команды смены тем
    if (matchPhrase(cleanText, ['светлая тема', 'light mode', 'включи светлую тему', 'дневной режим'])) {
      setTheme('light');
      updateFeedback('Успешно: Активирована светлая тема!', 'success');
      speakFeedback('Активирована светлая тема.');
      return;
    }
    
    if (matchPhrase(cleanText, ['темная тема', 'dark mode', 'включи темную тему', 'ночной режим'])) {
      setTheme('dark');
      updateFeedback('Успешно: Активирована темная тема!', 'success');
      speakFeedback('Активирована тёмная тема.');
      return;
    }

    if (matchPhrase(cleanText, ['космическая тема', 'space mode', 'включи космическую тему', 'космос'])) {
      setTheme('space');
      updateFeedback('Успешно: Активирована космическая тема!', 'success');
      speakFeedback('Активирована космическая тема.');
      return;
    }

    // 2. Команды управления доской (Создание карточки)
    const taskMatch = cleanText.match(/^(?:создать задачу|добавить задачу|создать карточку|добавить карточку|добавь задачу|создай задачу|create task|add task)\s+(.+)$/i);
    if (taskMatch && taskMatch[1]) {
      const taskText = capitalizeFirstLetter(taskMatch[1]);
      addTaskCard(taskText);
      updateFeedback(`Успешно: Добавлена задача «${taskText}»`, 'success');
      speakFeedback(`Добавлена задача: ${taskText}`);
      return;
    }

    // 3. Команды очистки доски
    if (matchPhrase(cleanText, ['очистить доску', 'очистить', 'удалить задачи', 'удалить все задачи', 'clear board', 'delete tasks'])) {
      clearBoard();
      updateFeedback('Успешно: Доска задач полностью очищена!', 'success');
      speakFeedback('Доска задач успешно очищена.');
      return;
    }

    // 4. Интерактивное приветствие
    if (matchPhrase(cleanText, ['привет', 'здравствуй', 'здравствуйте', 'hello', 'hi', 'хеллоу'])) {
      updateFeedback('Привет! Я VoxControl. Чем могу помочь?', 'success');
      speakFeedback('Привет! Я голосовой помощник Вокс Контрол. Чем я могу помочь вам сегодня? Вы можете управлять темами или добавлять карточки задач.');
      return;
    }

    // 5. Озвучивание помощи
    if (matchPhrase(cleanText, ['помощь', 'инструкция', 'что ты умеешь', 'help', 'инфо'])) {
      const helpText = 'Я умею переключать темы: светлую, тёмную и космическую. Также я могу добавлять задачи на вашу интерактивную доску. Скажите, например, "создать задачу сделать зарядку", или скажите "очистить доску", чтобы сбросить всё.';
      updateFeedback('Помощь озвучена голосовым ассистентом', 'success');
      speakFeedback(helpText);
      return;
    }

    // 6. Поиск в сети
    const searchMatch = cleanText.match(/^(?:поиск|найти|загугли|гугл|search|find)\s+(.+)$/i);
    if (searchMatch && searchMatch[1]) {
      const searchQuery = searchMatch[1];
      updateFeedback(`Выполняется поиск: «${searchQuery}»`, 'success');
      speakFeedback(`Открываю поиск для ${searchQuery}`);
      setTimeout(() => {
        window.open(`https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`, '_blank');
      }, 1000);
      return;
    }

    // Если команда не распознана
    updateFeedback('Неизвестная команда. Попробуйте еще раз.', 'error');
    speakFeedback('Извините, я не знаю такой команды. Попробуйте сказать "помощь".');
  }

  // Вспомогательная функция сопоставления фраз
  function matchPhrase(text, phrases) {
    return phrases.some(phrase => text.includes(phrase));
  }

  // ==========================================
  // СИНТЕЗ РЕЧИ (SPEECH SYNTHESIS) 🎙️🔊
  // ==========================================

  function speakFeedback(text) {
    if (!window.speechSynthesis) return;

    // Останавливаем текущее вещание перед новым
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Ищем русский голос в системе
    const voices = window.speechSynthesis.getVoices();
    const russianVoice = voices.find(voice => voice.lang.startsWith('ru'));
    
    if (russianVoice) {
      utterance.voice = russianVoice;
    }

    utterance.rate = 1.0; // Скорость
    utterance.pitch = 1.0; // Высота тона
    utterance.volume = 1.0; // Громкость

    window.speechSynthesis.speak(utterance);
  }

  // Переподгрузка голосов для некоторых браузеров
  if (window.speechSynthesis && window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => {
      // Инициализируем голоса
    };
  }

  // ==========================================
  // ВЫВОД СОСТОЯНИЯ И ОБНОВЛЕНИЕ DOM
  // ==========================================

  function showStatus(type, text) {
    statusIndicator.className = `status-badge ${type}`;
    statusText.innerText = text;
  }

  function updateFeedback(text, type) {
    feedbackMessage.innerText = text;
    feedbackMessage.className = ''; // Сброс классов
    
    if (type === 'success') {
      feedbackMessage.style.color = 'var(--success-color)';
    } else if (type === 'error') {
      feedbackMessage.style.color = 'var(--error-color)';
    } else {
      feedbackMessage.style.color = 'var(--accent-color)';
    }
  }

  // Смена темы оформления
  function setTheme(themeName) {
    document.body.className = `theme-${themeName}`;
    
    // Сброс активного класса у кнопок тем
    btnThemeSpace.classList.remove('active');
    btnThemeDark.classList.remove('active');
    btnThemeLight.classList.remove('active');

    // Установка активного класса
    if (themeName === 'space') btnThemeSpace.classList.add('active');
    if (themeName === 'dark') btnThemeDark.classList.add('active');
    if (themeName === 'light') btnThemeLight.classList.add('active');
    
    console.log(`[Theme Engine] Тема переключена на: ${themeName}`);
  }

  // Создание карточки на доске
  function addTaskCard(title) {
    const card = document.createElement('div');
    card.className = 'task-card';
    
    // Время создания
    const now = new Date();
    const timeString = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

    card.innerHTML = `
      <div class="card-tag">Голосовая команда</div>
      <h3>${escapeHtml(title)}</h3>
      <p>Эта карточка добавлена с помощью вашего голоса в реальном времени.</p>
      <span class="card-time">Добавлено в ${timeString}</span>
    `;

    // Добавляем в начало доски задач
    tasksBoard.insertBefore(card, tasksBoard.firstChild);
    
    // Эффект легкой вибрации / анимация при успешном создании
    if (navigator.vibrate) {
      navigator.vibrate(50);
    }
  }

  // Очистка доски задач
  function clearBoard() {
    tasksBoard.innerHTML = `
      <div class="task-card welcome-card">
        <div class="card-tag">Обучение</div>
        <h3>Добро пожаловать в VoxControl!</h3>
        <p>Вы можете добавлять карточки голосом. Попробуйте сказать: <strong>«Создать задачу Купить кофе»</strong>.</p>
        <span class="card-time">Только что</span>
      </div>
    `;
  }

  // Утилита очистки HTML-тегов для защиты от XSS
  function escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  function capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
  }
});
