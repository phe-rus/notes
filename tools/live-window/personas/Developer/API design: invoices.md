# API design: invoices

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /invoices | list, paged |
| POST | /invoices | create draft |
| POST | /invoices/:id/send | email it |
| DELETE | /invoices/:id | void, never delete |
Open questions
- Idempotency key on POST?
- Money as integer minor units, currency per invoice #design
