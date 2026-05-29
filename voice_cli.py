import os
import sys
import subprocess
import time

# Попытка импортировать библиотеку распознавания
try:
    import speech_recognition as sr
except ImportError:
    print("\n[Внимание] Библиотека 'speech_recognition' не установлена.")
    print("Установите ее командой: pip install SpeechRecognition")
    print("А также поддержку микрофона: pip install pyaudio")
    print("Если установка PyAudio завершается ошибкой, используйте: pip install pipwin && pipwin install pyaudio\n")
    sys.exit(1)

def speak(text):
    """
    Голосовое подтверждение от ассистента.
    Использует встроенный в Windows SpeechSynthesizer через PowerShell,
    чтобы не устанавливать тяжелые библиотеки (pyttsx3).
    """
    # Экранируем одинарные кавычки для PowerShell
    safe_text = text.replace("'", "`'")
    ps_command = f"Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).Speak('{safe_text}')"
    # Запускаем в фоновом режиме, чтобы скрипт не зависал во время говорения
    subprocess.Popen(["powershell", "-Command", ps_command], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

def execute_command(cmd, log_msg):
    """Безопасный запуск системной команды"""
    print(f"\n[Запуск] {log_msg} -> Выполняю: {cmd}")
    speak(f"Выполняю {log_msg}")
    try:
        # Запускаем команду в текущем шелле
        result = subprocess.run(cmd, shell=True, text=True, capture_output=True)
        if result.stdout:
            print(result.stdout)
        if result.stderr:
            print(f"[Ошибка выполнения]:\n{result.stderr}")
    except Exception as e:
        print(f"[Критическая ошибка запуска]: {e}")

def process_command(text):
    """Парсинг речи и сопоставление с консольными командами"""
    clean_text = text.lower().strip()
    print(f"[Голос] Распознано: \"{clean_text}\"")

    # 1. Запуск нашего веб-сервера
    if any(phrase in clean_text for phrase in ["запусти сервер", "запустить сервер", "запусти проект", "старт сервера", "запуск сервера"]):
        execute_command("npm start", "Запуск локального веб сервера")
        return

    # 2. Git Status
    if any(phrase in clean_text for phrase in ["статус гита", "гит статус", "проверь гит", "что с гитом"]):
        execute_command("git status", "Проверка статуса репозитория")
        return

    # 3. Открыть текущую папку в Проводнике Windows
    if any(phrase in clean_text for phrase in ["открой папку", "открыть папку", "открой проводник", "проводник"]):
        execute_command("explorer .", "Открытие папки в проводнике")
        return

    # 4. Список файлов в текущей папке
    if any(phrase in clean_text for phrase in ["покажи файлы", "список файлов", "что в папке", "покажи директорию"]):
        execute_command("dir", "Вывод списка файлов")
        return

    # 5. Создание папки (Динамическая команда: "создать папку [ИМЯ]")
    for prefix in ["создай папку", "создать папку", "добавь папку", "добавить папку"]:
        if clean_text.startswith(prefix):
            folder_name = clean_text.replace(prefix, "").strip()
            if folder_name:
                execute_command(f"mkdir \"{folder_name}\"", f"Создание директории {folder_name}")
                return

    # 6. Создание пустого файла (Динамическая команда: "создать файл [ИМЯ]")
    for prefix in ["создай файл", "создать файл", "добавь файл", "добавить файл"]:
        if clean_text.startswith(prefix):
            file_name = clean_text.replace(prefix, "").strip()
            if file_name:
                # В Windows создание пустого файла делается через type nul > filename
                execute_command(f"type nul > \"{file_name}\"", f"Создание файла {file_name}")
                return

    # 7. Выход из программы
    if any(phrase in clean_text for phrase in ["выход", "закройся", "стоп", "выключись", "выключить"]):
        print("\n[Выход] Голосовой терминал завершает работу. До встречи!")
        speak("Завершаю работу голосового терминала. До свидания.")
        time.sleep(1)
        sys.exit(0)

    # 8. Простые интерактивные фразы
    if any(phrase in clean_text for phrase in ["привет", "здравствуй"]):
        speak("Привет! Я готов слушать команды для вашего терминала.")
        print("[Ассистент] Привет! Я готов слушать ваши команды.")
        return

    print("[Ассистент] Команда не распознана. Попробуйте еще раз.")
    speak("Команда не распознана")

def main():
    recognizer = sr.Recognizer()
    microphone = sr.Microphone()

    # Небольшая настройка для фильтрации фонового шума
    print("\n========================================================")
    print("      VOXCLI: Голосовое управление терминалом")
    print("========================================================")
    print("  Настраиваю микрофон... Пожалуйста, помолчите 1 секунду.")
    
    with microphone as source:
        recognizer.adjust_for_ambient_noise(source, duration=1)
    
    print("  Настройка завершена! Я готов выполнять ваши команды.")
    print("  Скажите 'привет' или сразу произнесите команду.")
    print("  (Для выхода скажите 'выход' или нажмите Ctrl+C)")
    print("========================================================\n")
    speak("Голосовой терминал готов к работе")

    while True:
        try:
            print("[Ожидание речи] Говорите...")
            with microphone as source:
                # Ограничиваем время ожидания фразы 5 секундами и саму фразу 5 секундами
                audio = recognizer.listen(source, timeout=10, phrase_time_limit=5)
            
            print("[Анализ] Распознаю аудио...")
            # Используем бесплатное облачное распознавание от Google (ru-RU)
            text = recognizer.recognize_google(audio, language="ru-RU")
            process_command(text)
            
        except sr.WaitTimeoutError:
            # Превышено время ожидания речи (просто продолжаем цикл)
            continue
        except sr.UnknownValueError:
            # Речь не распознана (шум на фоне)
            continue
        except sr.RequestError as e:
            print(f"[Ошибка сети] Не удалось отправить запрос к сервису распознавания: {e}")
            speak("Ошибка подключения к сети")
            time.sleep(2)
        except (KeyboardInterrupt, SystemExit):
            print("\n[Выход] Работа программы завершена.")
            break
        except Exception as e:
            print(f"[Внутренняя ошибка]: {e}")
            time.sleep(1)

if __name__ == "__main__":
    main()
