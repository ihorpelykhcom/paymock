# Списання Hold (Finalize / Capture)

Використовується для **двостадійних платежів** (`paymentType: "hold"`), коли кошти були попередньо заморожені на картці клієнта і тепер потрібно завершити списання — на повну або меншу суму.

## Ендпоінт

```http
POST /v1/paymock/merchant/invoice/finalize HTTP/1.1
Host: services.api.ihorcore.com
X-Token: pmk_live_your_token
Content-Type: application/json
```

## Параметри тіла запиту

| Поле | Тип | Обов'язково | Опис |
| :--- | :--- | :---: | :--- |
| `invoiceId` | `string` | Так | Ідентифікатор рахунку у статусі `hold` |
| `amount` | `integer` | Ні | Сума списання у мінімальних одиницях (копійках/центах). Якщо не передано або `0` — списується вся заморожена сума |

## Приклад запиту (cURL)

```bash
curl -X POST "{{BASE_URL}}/v1/paymock/merchant/invoice/finalize" \
  -H "Content-Type: application/json" \
  -H "X-Token: pmk_live_your_token" \
  -d '{
    "invoiceId": "inv_48f76e21ab",
    "amount": 35000
  }'
```

## Приклад відповіді (`200 OK`)

```json
{
  "id": "inv_48f76e21ab",
  "status": "success",
  "amount": 42000,
  "finalAmount": 35000,
  "ccy": 980,
  "paymentType": "hold"
}
```

> Після успішного `finalize` статус рахунку переходить у `success`, `finalAmount` оновлюється на фактично списану суму, і на `webhookUrl` автоматично надсилається підписаний вебхук `invoice.status_changed`.
