# Формати помилок API

Усі помилки повертаються в уніфікованому JSON форматі із відповідним HTTP статус-кодом:

```json
{
  "errCode": "BAD_REQUEST",
  "errText": "missing or invalid 'amount' parameter"
}
```

## Зведена таблиця помилок (Інтерактивний FAQ)

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 BAD_REQUEST</span> Некоректні параметри або невалідний JSON</summary>

Виникає, якщо передано некоректну структуру запиту, відсутнє поле `amount` або вказано від'ємну суму.

```json
{
  "errCode": "BAD_REQUEST",
  "errText": "missing or invalid 'amount' parameter"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">403 FORBIDDEN</span> Недійсний або відсутній заголовок X-Token</summary>

Виникає, коли заголовок `X-Token` відсутній у запиті або вказаного токена не існує в базі даних проєктів.

```json
{
  "errCode": "FORBIDDEN",
  "errText": "invalid or missing X-Token"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">404 NOT_FOUND</span> Рахунок або мерчант не знайдені</summary>

Виникає під час спроби отримати статус чи скасувати інвойс, якого немає в системі.

```json
{
  "errCode": "NOT_FOUND",
  "errText": "invoice not found"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 CANCEL_NOT_AVAILABLE</span> Неможливо скасувати рахунок</summary>

Виникає при виклику `/v1/paymock/merchant/invoice/cancel` для неоплаченого інвойсу. Скасувати можна тільки успішно оплачені рахунки.

```json
{
  "errCode": "CANCEL_NOT_AVAILABLE",
  "errText": "invoice cannot be cancelled in current status"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 WRONG_CANCEL_AMOUNT</span> Сума скасування перевищує оплачену</summary>

Виникає, коли сума повернення перевищує залишок коштів на рахунку.

```json
{
  "errCode": "WRONG_CANCEL_AMOUNT",
  "errText": "cancel amount exceeds paid amount"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">405 METHOD_NOT_ALLOWED</span> Непідтримуваний HTTP метод</summary>

Виникає, коли для ендпоінта викликано інший HTTP метод (наприклад, `GET` замість `POST`).

```json
{
  "errCode": "METHOD_NOT_ALLOWED",
  "errText": "method not allowed"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">429 TMR</span> Занадто багато запитів (Rate Limit)</summary>

Виникає при перевищенні ліміту частоти звернень до API.

```json
{
  "errCode": "TMR",
  "errText": "too many requests"
}
```
</details>

    <details>
    <summary><span class="text-rose-400 font-mono font-semibold mr-2">500 INTERNAL_ERROR</span> Внутрішня помилка сервера</summary>

    Виникає при неочікуваних помилках виконання.

    ```json
    {
      "errCode": "INTERNAL_ERROR",
      "errText": "unexpected error occurred"
    }
    ```
    </details>
