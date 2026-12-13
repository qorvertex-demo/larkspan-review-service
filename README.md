> **Part of the [QorVertex live demo](https://qorvertex.com).** A small sample application that shows one part of Larkspan Outfitters, a fictional retailer whose repositories span two generations of technology, coupled through shared databases, message queues and API contracts. It is intentionally minimal and not production code.

# review-service

> **Larkspan Outfitters is a fictional company.** This repository is sample code
> written for the QorVertex demo; the business, its people and its data are invented.

Product reviews, in Node.js (Express 5, plain JavaScript) on MongoDB.

| | |
|---|---|
| exposes | `GET /api/products/{sku}/reviews`, `POST /api/products/{sku}/reviews`, `GET /healthz` |
| database | MongoDB collections `reviews` and `product_snapshots` (Mongoose) |
| consumes | Kafka `product.updated` (group `review-service`) from catalog-service |

When catalog-service withdraws a product, its reviews are hidden (not deleted)
and it takes no new ones; they reappear if it returns. One review per customer
per product: posting again replaces it.

## Configuration

`PORT` (3000), `MONGO_URL`, `KAFKA_BROKERS` (comma-separated).

## Test

```bash
npm install
npm test
```

## License

MIT
