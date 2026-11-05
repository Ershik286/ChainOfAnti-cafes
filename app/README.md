# Система управления игротекой антикафе

Учебный проект: ASP.NET Core 8 Web API + PostgreSQL + фронтенд на чистом HTML/CSS/JS
(+ Electron-обёртка для запуска как desktop-приложения).

## Возможности по ролям

| Роль | Возможности |
|------|-------------|
| Посетитель | Онлайн-каталог с поиском и фильтрами, правила игр, бронирование игры или стола, список и отмена своих броней, публичное расписание мероприятий |
| Администратор филиала | Инвентарь своего филиала, выдача и возврат игр, отметка состояния копии, отправка в ремонт и возврат в строй, активные брони филиала |
| Игромастер | Создание и удаление своих мероприятий, расписание филиала, список игр собственной экспертизы |
| Менеджер сети | Сводная статистика по филиалам, общий каталог, скрытие/включение игр, перемещение копий между филиалами, заявки на закупку и их подтверждение |

При переходе между панелью и каталогом используется единое меню `frontend/js/nav.js`,
поэтому пункты «Расписание» и возврат в панель сохраняются на всех страницах.

## Быстрый запуск

### 1. Backend и сайт

```powershell
cd app
dotnet run --project api/AntiCafe.csproj
```

После запуска:

- сайт: <http://localhost:5000/> (откроется страница входа);
- Swagger: <http://localhost:5000/swagger>.

API слушает `http://localhost:5000`. Строка подключения к PostgreSQL находится
в `api/appsettings.json` (`ConnectionStrings:DefaultConnection`).

При первом запуске база `AntiCafe` создаётся автоматически (`EnsureCreated`) и
наполняется демо-данными. Если база уже существует, `DbInitializer` идемпотентно
добавляет новые таблицы и колонки (`Bookings`, `InventoryRequests`, поля каталога),
поэтому миграции не требуются.

### 2. Electron-обёртка (необязательно)

```powershell
npm start
```

Electron открывает тот же фронтенд локально. Важно: backend всё равно должен быть
запущен, иначе страницы покажут сообщение об ошибке подключения.

## Демо-аккаунты

Пароль у всех аккаунтов — `1234`.

| Роль | Имя пользователя | Страница |
|------|------------------|----------|
| Посетитель | `Гость` | `visitors.html` |
| Администратор | `Администратор` | `admin.html` |
| Игромастер | `Игромастер Алекс` | `gamemaster.html` |
| Игромастер | `Игромастер Мария` | `gamemaster.html` |
| Менеджер | `Менеджер Сети` | `manager.html` |

## Страницы

| Файл | Назначение |
|------|------------|
| `frontend/html/index.html` | Вход и выбор демо-роли |
| `frontend/html/visitors.html` | Каталог, правила, бронирование, «Мои брони» |
| `frontend/html/schedule.html` | Публичное расписание мероприятий |
| `frontend/html/admin.html` | Панель администратора филиала |
| `frontend/html/gamemaster.html` | Панель игромастера и экспертиза |
| `frontend/html/manager.html` | Панель менеджера сети |

## Основные маршруты API

| Метод | Маршрут | Назначение |
|-------|---------|------------|
| POST | `/api/auth/login` | Вход (JSON `{ "username": "...", "password": "..." }`) |
| GET | `/api/games` | Публичный каталог игр |
| GET | `/api/games?includeHidden=true&branchId=1` | Полный каталог для персонала |
| GET | `/api/games/{id}` | Игра по ID |
| GET | `/api/visitors/branches` | Список филиалов |
| GET | `/api/visitors/catalog?branchId=1` | Каталог посетителя |
| GET | `/api/visitors/schedule?branchId=1` | Расписание мероприятий |
| GET | `/api/visitors/bookings?userId=1` | Брони гостя |
| POST | `/api/visitors/bookings?userId=1&type=Game&gameId=1&branchId=1&startTime=...&endTime=...` | Создать бронь игры |
| POST | `/api/visitors/bookings?userId=1&type=Table&branchId=1&startTime=...&endTime=...&tableInfo=Стол №5` | Создать бронь стола |
| DELETE | `/api/visitors/bookings/{id}?userId=1` | Отменить бронь |
| GET | `/api/admin/inventory?branchId=1` | Инвентарь филиала |
| GET | `/api/admin/loans?branchId=1` | Игры на руках |
| POST | `/api/admin/checkout?gameId=1&tableInfo=Стол №5&branchId=1` | Выдать игру |
| POST | `/api/admin/return?gameId=1&isDamaged=false&condition=Good&branchId=1` | Принять игру |
| POST | `/api/admin/condition?gameId=1&condition=Worn` | Изменить состояние копии |
| POST | `/api/admin/maintenance?gameId=1&inMaintenance=true` | Отправить в ремонт / вернуть |
| GET | `/api/admin/bookings?branchId=1` | Активные брони филиала |
| POST | `/api/admin/bookings/{id}/complete` | Завершить бронь |
| POST | `/api/gamemaster/create-event?...` | Создать мероприятие |
| GET | `/api/gamemaster/events?branchId=1` | Расписание |
| DELETE | `/api/gamemaster/events/{id}?creatorId=3` | Удалить своё мероприятие |
| GET | `/api/gamemaster/expertise?masterId=3` | Экспертиза игромастера |
| POST | `/api/gamemaster/expertise?masterId=3&gameId=1` | Добавить игру в экспертизу |
| DELETE | `/api/gamemaster/expertise?masterId=3&gameId=1` | Убрать игру из экспертизы |
| GET | `/api/manager/stats` | Статистика сети и филиалов |
| GET | `/api/manager/branches` | Сводка по филиалам |
| POST | `/api/manager/toggle-availability?gameId=1&isAvailable=false` | Скрыть/включить игру |
| GET | `/api/manager/requests` | Заявки на закупку и перемещение |
| POST | `/api/manager/purchases?title=Wingspan&branchId=2&quantity=2&amount=9000` | Создать закупку |
| POST | `/api/manager/purchases/{id}/complete` | Подтвердить закупку и создать копии |
| POST | `/api/manager/requests/{id}/cancel` | Отменить заявку |
| POST | `/api/manager/transfer?gameId=1&toBranchId=2` | Переместить копию |

## Бизнес-правила

- Бронь игры проверяет пересечение по времени и запрещает прошлое время.
- Игра в ремонте недоступна для брони; скрытая из каталога игра недоступна всем.
- Администратор филиала может выдавать и принимать только копии своего филиала.
- Игромастер создаёт мероприятия только в своём филиале.
- Экспертиза игромастера ведётся по названию игры: копии одного названия из
  разных филиалов не дублируются и не привязываются к конкретной точке.
- Закупка сначала создаётся как заявка `Planned`; при подтверждении создаются
  физические копии в выбранном филиале.
- Перемещение доступной копии выполняется сразу и фиксируется в истории заявок
  со статусом `Completed`; выданную гостю игру перемещать нельзя.

## Структура

```
app/
├── api/                     ASP.NET Core Web API
│   ├── Controllers/         REST-контроллеры
│   ├── Data/                DbContext, справочник филиалов, инициализация и сиды
│   ├── Models/              сущности, DTO и мапперы
│   └── Program.cs           конфигурация приложения
├── frontend/
│   ├── html/                страницы ролей и расписание
│   ├── css/                 стили
│   └── js/                  сетевой слой, общая навигация и логика страниц
├── main.js                  Electron
└── package.json
```
