# Payment and settlement status spec

## Purpose

Distinguish documents fully paid with payments from documents whose balance is
cleared partly through a purchase return or sales credit.

The current API reports `PAID` whenever the outstanding balance is zero,
unless every item was returned or credited. That can label a document as paid
when some of its value was settled by a return or credit instead.

## Scope

- Apply the same status semantics independently in the purchasing and sales
  modules.
- Add an additive `SETTLED` value to each module's `PaymentProgress` enum.
- Display the new value in purchase-order and invoice lists, detail pages,
  filters where payment statuses are currently filterable, and exports.
- Preserve the existing amount calculations, payment records, return/credit
  processing, API field names, and ledger postings.

No schema migration or new third-party dependency is needed.

## Status rules

Use the following precedence:

1. A purchase order with no billed amount remains `UNPAID`.
2. If every item was returned or credited, report `RETURNED` or `CREDITED`.
3. If the outstanding balance is zero and a nonzero return/credit contributed
   to clearing it, report `SETTLED`.
4. If the outstanding balance is zero without a return/credit, report `PAID`.
5. Otherwise, report `UNPAID` when no payment was recorded, or `PARTIAL` when
   at least one payment was recorded.

Returns and credits do not count as payments. A partially returned document
with no payment and a remaining balance is still `UNPAID`. A fully returned
document retains its existing `RETURNED`/`CREDITED` status even if payments
were previously recorded.

## Acceptance criteria

- A partially returned purchase order with no payment remains `UNPAID`.
- A partially credited invoice with no payment remains `UNPAID`.
- A document fully settled by payments alone remains `PAID`.
- A document whose zero balance results from both payments and returns/credits
  is `SETTLED`.
- Fully returned/credited documents remain `RETURNED`/`CREDITED`.
- Frontend lists, details, payment-status filters, and exports show the new
  status consistently wherever those surfaces already expose payment status.
- Existing outstanding amounts and balanced ledger behavior are unchanged.

## Verification

- Extend the purchase-return integration coverage for a payment-plus-return
  settlement.
- Extend the sales credit-note integration coverage for a payment-plus-credit
  settlement.
- Run the relevant Maven integration tests, then the complete Maven test suite.
- Run frontend TypeScript checks, lint, and production build.

## Compatibility and risk

The enum value is additive, but API clients that exhaustively handle the
existing enum may need to recognize `SETTLED`. The existing DTO fields and
financial calculations remain unchanged. The main regression risk is status
precedence between fully returned/credited, mixed settlement, and payment-only
settlement.
