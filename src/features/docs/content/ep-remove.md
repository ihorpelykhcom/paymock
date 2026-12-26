# Деактивація рахунку (Invoice Remove)

Анулює неоплачений рахунок, роблячи перехід за його платіжним посиланням неможливим.

### Запит

```http
POST /v1/paymock/merchant/invoice/remove HTTP/1.1
Host: {{HOST}}
X-Token: pmk_live_xxxxxxxxxxxx
Content-Type: application/json

{
  "invoiceId": "pm_inv_48f76e21ab"
}
```

### Відповідь (200 OK)

```json
{
  "status": "success",
  "createdDate": "2026-10-10T12:00:00Z",
  "modifiedDate": "2026-10-10T12:06:00Z"
}
```

Статус рахунку переводиться в `expired`.

## Можливі помилки ендпоінта

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">400 BAD_REQUEST</span> Рахунок вже оплачено</summary>

Деактивація неможлива для вже оплачених рахунків зі статусом `success`. Для них слід використовувати `/v1/paymock/merchant/invoice/cancel`.

```json
{
  "errCode": "BAD_REQUEST",
  "errText": "cannot remove invoice in current status"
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
