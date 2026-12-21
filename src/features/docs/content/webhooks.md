# Webhooks та Callbacks

Щойно стан рахунку змінюється (покупець натиснув «Оплатити», відхилив платіж або здійснено повернення коштів), диспетчер Paymock автоматично надсилає HTTP POST-запит на `webHookUrl`.

## Формат Webhook Payload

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

## Вимоги до вашого сервера

- Сервер повинен відповісти HTTP статусом **`200 OK`**.
- У разі помилки або таймауту статус запиту логується в панелі керування Paymock у розділі **Webhooks Monitor**.

## Можливі помилки доставки вебхуків

<details>
<summary><span class="text-rose-400 font-mono font-semibold mr-2">500 Webhook Failure</span> Помилка бекенду вашого сайту</summary>

Якщо обробник на вашому сайті повернув код відмінний від 2xx (наприклад 404, 500, 502), запис про це збережеться в журналі зі статусом помилки.
</details>

<details>
<summary><span class="text-amber-400 font-mono font-semibold mr-2">TIMEOUT</span> Таймаут очікування відповіді (7 секунд)</summary>

Якщо бекенд вашого сайту не відповідає протягом 7 секунд, диспетчер зафіксує подію таймауту.
</details>
