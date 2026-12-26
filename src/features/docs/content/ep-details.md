# Дані мерчанта

Отримує інформацію про поточного мерчанта (проєкт), прив'язаного до вказаного токена.

### Запит

```http
GET /v1/paymock/merchant/details HTTP/1.1
Host: {{HOST}}
X-Token: pmk_live_xxxxxxxxxxxx
```

### Відповідь (200 OK)

```json
{
  "merchantId": "pm_proj_98c17b",
  "merchantName": "Мій інтернет-магазин",
  "edrpou": "12345678"
}
```

## Можливі помилки ендпоінта

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">403 FORBIDDEN</span> Недійсний X-Token</summary>

Заголовок `X-Token` не переданий або проєкт з таким токеном не знайдено.

```json
{
  "errCode": "FORBIDDEN",
  "errText": "invalid or missing X-Token"
}
```
</details>

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">500 INTERNAL_ERROR</span> Внутрішня помилка сервера</summary>

Виникає у разі збою підключення до бази даних D1.

```json
{
  "errCode": "INTERNAL_ERROR",
  "errText": "unexpected error occurred"
}
```
</details>
