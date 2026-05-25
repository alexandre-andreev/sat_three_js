# Satellite Earth 3D

Интерактивная 3D-визуализация спутниковой группировки вокруг Земли. Приложение показывает орбиты LEO/MEO/GEO, параметры выбранного спутника, карту подспутниковой точки и текущую трассу витка.

Текущая опубликованная версия:

```text
https://gilded-summit-mga2.here.now/
```

Текущий here.now slug:

```text
gilded-summit-mga2
```

## Требования

- Git
- Node.js 20+ и npm
- Браузер с WebGL
- Для публикации на here.now:
  - аккаунт here.now и API key для постоянного сайта;
  - `curl`;
  - для bundled publish-скрипта here.now: `bash`, `jq`, `file`.

На Windows удобнее использовать Git Bash или WSL для publish-скрипта here.now. Локальная разработка и сборка нормально выполняются из PowerShell.

## Клонирование с GitHub

```bash
git clone <REPOSITORY_URL> sat_three_js
cd sat_three_js
```

Если репозиторий приватный, сначала нужно настроить доступ к GitHub: SSH key или HTTPS token.

## Установка зависимостей

```bash
npm install
```

## Локальный запуск

```bash
npm run dev
```

Vite покажет локальный адрес, обычно:

```text
http://127.0.0.1:5173/
```

Откройте этот адрес в браузере.

## Основные команды

```bash
npm run dev
```

Запускает dev-сервер.

```bash
npm run test
```

Запускает тесты Vitest.

```bash
npm run lint
```

Проверяет код ESLint.

```bash
npm run build
```

Собирает production-версию в папку `dist/`.

## Структура проекта

```text
src/
  App.tsx                         Главная логика UI и панелей
  components/
    Scene.tsx                     3D-сцена
    Earth.tsx                     Земля и текстуры
    Satellite.tsx                 Модели и поведение спутников
    SatelliteInfoPanel.tsx        Информация о выбранном спутнике
    GroundMapPanel.tsx            Карта подспутниковой точки
    ConstellationEditor.tsx       Редактор группировки
  data/
    satellites.ts                 Демо-спутники и параметры орбит
  utils/
    orbit.ts                      Орбитальная математика
    orbit.test.ts                 Тесты орбитальной логики
```

## Атрибуция ассетов

Текстуры Земли `src/assets/earth-day.jpg` и `src/assets/earth-night.jpg`
используют 8K Earth Day/Night Map от Solar System Scope, опубликованные под
лицензией CC BY 4.0: https://www.solarsystemscope.com/textures/

## Как вносить изменения

1. Создайте ветку:

```bash
git checkout -b feature/my-change
```

2. Внесите изменения в `src/`.

3. Проверьте проект:

```bash
npm run test
npm run lint
npm run build
```

4. Посмотрите приложение локально:

```bash
npm run dev
```

5. Сделайте commit:

```bash
git add .
git commit -m "Describe the change"
```

## Публикация на here.now

here.now публикует статические файлы из `dist/` на URL вида:

```text
https://<slug>.here.now/
```

Важное различие:

- без API key сайт будет анонимным и истечёт через 24 часа;
- с API key сайт постоянный и принадлежит аккаунту.

Официальная документация: [https://here.now/docs](https://here.now/docs)

### 1. Установить here.now skill/scripts

```bash
npx skills add heredotnow/skill --skill here-now -g
```

Если команда не сработала:

```bash
curl -fsSL https://here.now/install.sh | bash
```

После установки publish-скрипт обычно находится здесь:

```text
~/.agents/skills/here-now/scripts/publish.sh
```

### 2. Получить API key

Вариант через dashboard:

1. Откройте [https://here.now/dashboard](https://here.now/dashboard).
2. Войдите в аккаунт.
3. Скопируйте API key.

Вариант через agent-assisted auth описан в документации here.now: запросить email-код через `/api/auth/agent/request-code`, затем обменять код через `/api/auth/agent/verify-code`.

### 3. Сохранить API key

macOS/Linux/Git Bash/WSL:

```bash
mkdir -p ~/.herenow
printf "%s" "<API_KEY>" > ~/.herenow/credentials
chmod 600 ~/.herenow/credentials
```

PowerShell:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.herenow" | Out-Null
Set-Content -NoNewline "$env:USERPROFILE\.herenow\credentials" "<API_KEY>"
```

Не коммитьте `~/.herenow/credentials` и любые файлы с ключами.

### 4. Собрать проект

```bash
npm run build
```

После сборки в `dist/` должен быть файл:

```text
dist/index.html
```

### 5. Первая публикация

macOS/Linux/Git Bash/WSL:

```bash
~/.agents/skills/here-now/scripts/publish.sh dist --spa --client human
```

Скрипт выведет `siteUrl` и `slug`. Сохраните `slug`: он нужен для обновлений того же сайта.

### 6. Обновление существующего сайта

Для текущего проекта используйте slug:

```bash
~/.agents/skills/here-now/scripts/publish.sh dist --slug gilded-summit-mga2 --spa --client human
```

URL останется прежним:

```text
https://gilded-summit-mga2.here.now/
```

### 7. Добавить сайт в публичный профиль

Если сайт нужно показать в профиле here.now:

```bash
curl -sS -X POST https://here.now/api/v1/profile/sites \
  -H "Authorization: Bearer <API_KEY>" \
  -H "content-type: application/json" \
  -d '{"slug":"gilded-summit-mga2"}'
```

Профиль доступен по адресу:

```text
https://here.now/@alexandre-andreev
```

## Проверка публикации

```bash
curl -I https://gilded-summit-mga2.here.now/
```

Ожидаемый результат:

```text
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
```

Также проверьте в браузере:

- загружается 3D-сцена;
- спутники кликаются;
- при выборе спутника открывается инфопанель;
- GEO-спутник на карте висит над одной точкой;
- карта показывает текущую точку и трассу текущего витка.

## Частые проблемы

### `npm install` не проходит

Проверьте версию Node.js:

```bash
node --version
npm --version
```

Рекомендуется Node.js 20+.

### `npm run build` выдаёт warning про большой chunk

Это предупреждение Vite, не ошибка. Проект использует Three.js и 3D-модели, поэтому bundle крупный. Публикацию это не блокирует.

### `publish.sh` не запускается на Windows

Проверьте, что команда выполняется из Git Bash или WSL, а также доступны:

```bash
curl --version
jq --version
file --version
```

Если WSL не установлен, используйте Git Bash или публикуйте через API по документации here.now.

### Сайт истёк через 24 часа

Значит публикация была анонимной, без API key. Получите API key, сохраните его в `~/.herenow/credentials` и опубликуйте заново.

### Обновился не тот URL

При обновлении существующего сайта обязательно передавайте slug:

```bash
--slug gilded-summit-mga2
```

Если slug не указан, here.now создаст новый сайт с новым URL.
