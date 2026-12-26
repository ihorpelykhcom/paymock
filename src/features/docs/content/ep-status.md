# Статус рахунку (Invoice Status)

Повертає актуальний стан рахунку, деталі транзакції та інформацію про оплачену картку.

### Запит

```http
GET /v1/paymock/merchant/invoice/status?invoiceId=pm_inv_48f76e21ab HTTP/1.1
Host: {{HOST}}
X-Token: pmk_live_xxxxxxxxxxxx
```

### Життєвий цикл статусів

- `created` — рахунок створено, очікується дія користувача (дійсний 15 хвилин за замовчуванням).
- `processing` — платіж у процесі авторизації.
- `hold` — кошти успішно заблоковано (для холду).
- `success` — рахунок успішно оплачено.
- `failure` — оплата відхилена.
- `reversed` — кошти повернуто покупцю.
- `expired` — термін дії рахунку закінчився (через 15 хвилин / 900 с за замовчуванням) або його було анульовано.

### Відповідь (200 OK)

```json
{
  "invoiceId": "pm_inv_48f76e21ab",
  "status": "success",
  "amount": 4200,
  "ccy": 980,
  "finalAmount": 4200,
  "createdDate": "2026-10-10T12:00:00Z",
  "modifiedDate": "2026-10-10T12:01:15Z",
  "reference": "ORDER-10023",
  "destination": "Оплата замовлення №10023",
  "paymentInfo": {
    "maskedPan": "4441 11** **** 1234",
    "approvalCode": "782194",
    "rrn": "981273918237",
    "paymentMethod": "pan",
    "paymentSystem": "Visa",
    "country": "Ukraine",
    "fee": 0
  }
}
```

## Можливі помилки ендпоінта

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 BAD_REQUEST</span> Відсутній параметр invoiceId</summary>

Виникає, коли в рядку запиту відсутній обов'язковий query-параметр `invoiceId`.

```json
{
  "errCode": "BAD_REQUEST",
  "errText": "missing 'invoiceId' parameter"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">404 NOT_FOUND</span> Рахунок не знайдено</summary>

Виникає, якщо рахунок із вказаним `invoiceId` не існує або належить іншому проєкту/мерчанту.

```json
{
  "errCode": "NOT_FOUND",
  "errText": "invoice not found"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">403 FORBIDDEN</span> Недійсний X-Token</summary>

```json
{
  "errCode": "FORBIDDEN",
  "errText": "invalid or missing X-Token"
}
```
</details>
