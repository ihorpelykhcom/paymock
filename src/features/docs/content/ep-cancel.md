# Скасування та повернення коштів (Invoice Cancel)

Дозволяє скасувати успішний платіж або здійснити часткове чи повне повернення коштів.

### Запит

```http
POST /v1/paymock/merchant/invoice/cancel HTTP/1.1
Host: {{HOST}}
X-Token: pmk_live_xxxxxxxxxxxx
Content-Type: application/json

{
  "invoiceId": "pm_inv_48f76e21ab",
  "extRef": "REF-REFUND-001",
  "amount": 4200
}
```

### Відповідь (200 OK)

```json
{
  "status": "success",
  "createdDate": "2026-10-10T12:05:00Z",
  "modifiedDate": "2026-10-10T12:05:01Z"
}
```

Після повернення статус рахунку змінюється на `reversed`, а на вказаний `webHookUrl` надсилається сповіщення.

## Можливі помилки ендпоінта

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 CANCEL_NOT_AVAILABLE</span> Рахунок не можна скасувати</summary>

Виникає, коли рахунок ще не був оплачений (перебуває в статусі `created` або `failure`) чи вже був скасований раніше. Скасування дозволено лише для статусів `success` або `hold`.

```json
{
  "errCode": "CANCEL_NOT_AVAILABLE",
  "errText": "invoice cannot be cancelled in status: created"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 WRONG_CANCEL_AMOUNT</span> Сума повернення перевищує залишок</summary>

Виникає, коли передана сума `amount` більша за фактично оплачену суму рахунку.

```json
{
  "errCode": "WRONG_CANCEL_AMOUNT",
  "errText": "cancel amount exceeds paid amount"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">404 NOT_FOUND</span> Рахунок не знайдено</summary>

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
