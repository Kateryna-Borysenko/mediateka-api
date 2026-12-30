# Архітектура

## Отримання списку медіаоб'єктів

Як API обробляє `GET /media`. Номери рядків застарівають, коли код змінюється: якщо рядок не збігається, шукай назву у файлі за посиланням.

```mermaid
sequenceDiagram
    autonumber
    participant Client as HTTP client
    participant Routes as API routes
    participant MW as Auth and validation middleware
    participant Controller as Media controller
    participant Service as Media service
    participant Prisma
    participant DB as SQLite database

    Client->>Routes: GET /media з необов'язковими type, status, sort, order, page, perPage
    Routes->>MW: authenticate, потім validate

    opt Є cookie сесії
        MW->>Prisma: session.findUnique за хешем токена
        Prisma->>DB: Прочитати сесію та її користувача
        DB-->>Prisma: Дані сесії або нічого
        Prisma-->>MW: Сесія з користувачем або null
        opt Термін дії сесії минув
            MW->>Prisma: session.deleteMany за id сесії
            Prisma->>DB: Видалити сесію
            DB-->>Prisma: Готово
            Prisma-->>MW: Кількість видалених
        end
    end

    break Немає дійсної сесії
        MW-->>Client: 401 Unauthorized
    end
    MW->>MW: Зберегти користувача в res.locals.user
    MW->>MW: Розібрати query за listMediaQuerySchema
    break Query некоректний
        MW-->>Client: 400 з message та errors
    end
    MW->>MW: Зберегти розібраний query в res.locals.query

    MW->>Controller: list(req, res)
    Controller->>Controller: Прочитати користувача та розібраний query
    Controller->>Service: list(user.id, type, status, sort, order, page, perPage)

    par Сторінка об'єктів
        Service->>Prisma: mediaItem.findMany
        Prisma->>DB: Прочитати одну сторінку об'єктів користувача
        DB-->>Prisma: Рядки
        Prisma-->>Service: items
    and Загальна кількість
        Service->>Prisma: mediaItem.count
        Prisma->>DB: Порахувати відповідні об'єкти користувача
        DB-->>Prisma: Число
        Prisma-->>Service: totalItems
    end

    Service->>Service: Обчислити totalPages
    Service-->>Controller: items, page, perPage, totalItems, totalPages
    Controller-->>Client: 200 зі сторінкою у форматі JSON
```

### Кроки

Номери збігаються зі стрілками на діаграмі.

| Крок  | Що відбувається                                                                                                                                                                                                                                                                                                                                                                       | Джерело                                                                                                                                                                                                                  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | Клієнт запитує список. `type`, `status`, `sort`, `order`, `page` і `perPage` необов'язкові. Застосунок передає запити `/media` роутеру медіа.                                                                                                                                                                                                                                         | [src/app.ts:31](../src/app.ts#L31)                                                                                                                                                                                       |
| 2     | Роутер виконує `authenticate` для кожного маршруту медіа. Для `GET /` він потім виконує `validate` і контролер.                                                                                                                                                                                                                                                                       | [src/media/media.router.ts:14](../src/media/media.router.ts#L14), [16](../src/media/media.router.ts#L16)                                                                                                                 |
| 3     | `authenticate` читає cookie `session`. Якщо вона є, токен хешується за допомогою SHA-256, і сесія шукається за цим хешем. Без cookie пошуку немає, і виконання переходить до кроку 11.                                                                                                                                                                                                | [src/middleware/authenticate.ts:40-41](../src/middleware/authenticate.ts#L40-L41), [src/auth/auth.service.ts:80-87](../src/auth/auth.service.ts#L80-L87), [src/helpers/hash-token.ts:3](../src/helpers/hash-token.ts#L3) |
| 4-6   | Prisma читає сесію та її користувача з бази даних. Якщо сесії з таким хешем немає, повертається `null`.                                                                                                                                                                                                                                                                               | [src/auth/auth.service.ts:80-90](../src/auth/auth.service.ts#L80-L90), [prisma/schema.prisma:33](../prisma/schema.prisma#L33)                                                                                            |
| 7-10  | Якщо термін дії сесії минув, вона видаляється і вважається відсутньою.                                                                                                                                                                                                                                                                                                                | [src/auth/auth.service.ts:91-94](../src/auth/auth.service.ts#L91-L94)                                                                                                                                                    |
| 11    | Якщо дійсної сесії немає, `authenticate` кидає помилку 401, і обробка запиту завершується.                                                                                                                                                                                                                                                                                            | [src/middleware/authenticate.ts:42-44](../src/middleware/authenticate.ts#L42-L44)                                                                                                                                        |
| 12    | Інакше користувач (`id` та `email`) зберігається в `res.locals.user`.                                                                                                                                                                                                                                                                                                                 | [src/middleware/authenticate.ts:45-46](../src/middleware/authenticate.ts#L45-L46)                                                                                                                                        |
| 13    | `validate` розбирає query. `type` має бути одним відомим типом, `status` — відомим статусом, `sort` може бути лише `rating`, `order` — `asc` або `desc` і потребує `sort`, `page` — не менше 1 (типово 1), а `perPage` — від 1 до 100 (типово 20). Невідомі параметри відкидаються.                                                                                                   | [src/middleware/validate.ts:15-16](../src/middleware/validate.ts#L15-L16), [src/media/media.schema.ts:31-50](../src/media/media.schema.ts#L31-L50)                                                                       |
| 14    | Якщо query некоректний, `parse` кидає `ZodError`. Клієнт отримує відповідь 400 з `message` та `errors` за полями, і обробка запиту завершується.                                                                                                                                                                                                                                      | [src/middleware/error-handler.ts:52-55](../src/middleware/error-handler.ts#L52-L55)                                                                                                                                      |
| 15    | Розібраний query зберігається в `res.locals.query`. У `req.query` залишаються необроблені рядки.                                                                                                                                                                                                                                                                                      | [src/middleware/validate.ts:16](../src/middleware/validate.ts#L16)                                                                                                                                                       |
| 16    | `validate` викликає `next()`, і Express запускає контролер `list`.                                                                                                                                                                                                                                                                                                                    | [src/middleware/validate.ts:21](../src/middleware/validate.ts#L21), [src/media/media.router.ts:16](../src/media/media.router.ts#L16)                                                                                     |
| 17    | Контролер отримує користувача через `getAuthUser` і бере розібраний query з `res.locals`.                                                                                                                                                                                                                                                                                             | [src/media/media.controller.ts:18-19](../src/media/media.controller.ts#L18-L19)                                                                                                                                          |
| 18    | Контролер викликає сервіс з `id` користувача та значеннями query.                                                                                                                                                                                                                                                                                                                     | [src/media/media.controller.ts:20-29](../src/media/media.controller.ts#L20-L29)                                                                                                                                          |
| 19-22 | Сервіс запитує одну сторінку об'єктів. Він фільтрує за `userId` і, якщо задано, за `type` і `status`. Найновіші об'єкти йдуть першими, а за однакової дати порядок визначає `id`. Із `sort=rating` перед цим порядком іде оцінка: `desc`, якщо `order` не вказує інше, а об'єкти без оцінки йдуть останніми. Повертаються лише поля з `mediaSelect`, тому `userId` у відповіді немає. | [src/media/media.service.ts:45-56](../src/media/media.service.ts#L45-L56), [36-39](../src/media/media.service.ts#L36-L39), [13-22](../src/media/media.service.ts#L13-L22)                                                |
| 23-26 | Сервіс рахує всі об'єкти, що відповідають тому самому фільтру. `Promise.all` запускає цей запит разом із запитом сторінки. Спільної транзакції вони не мають.                                                                                                                                                                                                                         | [src/media/media.service.ts:46](../src/media/media.service.ts#L46), [57](../src/media/media.service.ts#L57)                                                                                                              |
| 27    | Сервіс обчислює `totalPages`: `totalItems / perPage` з округленням угору. Для порожнього списку це 0.                                                                                                                                                                                                                                                                                 | [src/media/media.service.ts:64](../src/media/media.service.ts#L64)                                                                                                                                                       |
| 28    | Сервіс повертає об'єкти та дані пагінації.                                                                                                                                                                                                                                                                                                                                            | [src/media/media.service.ts:59-65](../src/media/media.service.ts#L59-L65)                                                                                                                                                |
| 29    | Контролер надсилає результат як JSON із типовим статусом 200.                                                                                                                                                                                                                                                                                                                         | [src/media/media.controller.ts:20-29](../src/media/media.controller.ts#L20-L29)                                                                                                                                          |

### Не показано на діаграмі

Ці частини є в коді, але їх пропущено, щоб діаграма лишалася читабельною:

- **Auth service.** `authenticate` не викликає Prisma самостійно. Кроки 3-10 проходять через `findUserBySessionToken` ([src/auth/auth.service.ts:77](../src/auth/auth.service.ts#L77)).
- **Error handler.** Middleware кидає помилки, а відповіді 401 і 400 надсилає `errorHandler` ([src/middleware/error-handler.ts:41](../src/middleware/error-handler.ts#L41)). Неочікувані помилки на будь-якому кроці, наприклад збій бази даних, стають відповіддю 500 ([рядки 69-70](../src/middleware/error-handler.ts#L69-L70)).
- **App-level middleware.** Логування запитів, розбір тіла JSON і розбір cookie виконуються до роутера ([src/app.ts:13-28](../src/app.ts#L13-L28)).
- **Database adapter.** Prisma підключається до SQLite через `PrismaBetterSqlite3` ([src/db/prisma.ts:5-7](../src/db/prisma.ts#L5-L7)).

### Немає в коді

Усі учасники діаграми є в коді. Цих частин немає:

- **Repository layer.** Сервіс викликає Prisma напряму ([src/media/media.service.ts:47](../src/media/media.service.ts#L47)).
- **Cache.** Кожен коректний запит читає список із бази даних.
- **Інші фільтри, пошук і варіанти сортування.** Схема query має лише `type`, `status`, `sort`, `order`, `page` і `perPage` ([src/media/media.schema.ts:31-50](../src/media/media.schema.ts#L31-L50)). Сортувати можна лише за оцінкою.
