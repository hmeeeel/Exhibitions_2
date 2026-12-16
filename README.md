# Exhibitions

Веб-приложение для организации выставок (курсовой проект).

- **Клиент** - React 19 + React Router, сборка Vite, UI - Mantine
- **Сервер** - Express 5 + WebSocket (ws), JavaScript
- **База данных** - PostgreSQL 18, ORM - Drizzle (миграции + seed)
- **Монорепозиторий** - pnpm workspaces: `client/`, `server/`, `shared/`

## Быстрый старт

Требуется Node.js > 26, pnpm и Docker.

```bash
pnpm install            # зависимости
pnpm db:up              # PostgreSQL в Docker
cp server/.env.example server/.env   # заполнить секреты JWT и данные администратора
pnpm --filter server db:migrate      # миграции
pnpm --filter server db:seed         # демо-данные и администратор
pnpm dev                # сервер :3000 + клиент :5173
```

## Структура

```
client/    SPA-интерфейс (каталог, карта, заявки, админ-панель)
server/    REST API, WebSocket, загрузка файлов, почта
shared/    Общие константы, схемы и утилиты для клиента и сервера
docker/    Инициализация PostgreSQL (docker/postgres/init)
```

## Основные команды

| Команда | Описание |
|---|---|
| `pnpm dev` | Запуск сервера и клиента вместе |
| `pnpm --filter server db:migrate` | Применить миграции |
| `pnpm --filter server db:seed` | Наполнить базу демо-данными |
| `pnpm --filter server db:studio` | Drizzle Studio (просмотр БД) |
| `pnpm db:up` / `pnpm db:down` | Поднять / остановить PostgreSQL |
| `pnpm lint` / `pnpm check` | Линт и форматирование (Biome) |
| `pnpm test` | Тесты (Vitest) |

## Конфигурация

Пример переменных окружения - `server/.env.example` (секреты JWT, SMTP, подключение к БД). Логи пишутся в `server/logs/`, загруженные обложки - в `server/uploads/`.
